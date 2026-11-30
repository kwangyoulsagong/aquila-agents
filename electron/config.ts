// User config at ~/.aquila/config.json. Created with defaults on first run.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  PORT_BASE_MAX,
  PORT_BASE_MIN,
  REMOTE_GROUP,
  fitsGroup,
  type Config,
  type Group,
  type Language,
  type Project,
  type ProjectEdit,
  type ProjectSettings,
  type RemoteHost,
  type SessionKind,
} from '../src/shared/api/types';
import { validAlias } from './remote/ssh';
import { cleanRunCommands } from './runs';
import { translator } from '../src/shared/i18n/dictionary';

const HOME = os.homedir();
export const APP_DIR = path.join(HOME, '.aquila');
export const CONFIG_PATH = path.join(APP_DIR, 'config.json');
/** Where the app kept its files before it was renamed from Agentrix. */
const LEGACY_DIR = path.join(HOME, '.agentrix');

// Accounts: `shared` = plain `claude` (~/.claude), `personal` = `claude-personal` (~/.claude-personal).
// claudeConfigDir null = Claude default. Setting "~/.claude" explicitly would make Claude
// use a different keychain entry, so the shared account must stay null.
// Labels are omitted on purpose: the UI translates known ids (ko/en).
const DEFAULT_CONFIG: Config = {
  language: 'en', // replaced by the Mac's language on first run (systemLanguage below)
  accounts: {
    shared: { claudeConfigDir: null },
    personal: { claudeConfigDir: '~/.claude-personal' },
  },
  groups: [{ id: 'work' }, { id: 'personal' }, { id: REMOTE_GROUP }],
  // A fresh install starts empty: the first-run checklist and "+ Add project" add the user's own folders.
  projects: [],
};

/** UI language for a fresh install: set once at startup from the Mac's preferred languages (see main.ts). */
let systemLanguage: Language = 'en';

/** The first of Korean / English in the user's preferred-language list wins; anything else → English. */
export function pickLanguage(preferred: readonly string[]): Language {
  for (const l of preferred) {
    if (/^ko\b/i.test(l)) return 'ko';
    if (/^en\b/i.test(l)) return 'en';
  }
  return 'en';
}

export function useSystemLanguages(preferred: readonly string[]): void {
  systemLanguage = pickLanguage(preferred);
}

export const expand = (p: string): string => (p.startsWith('~') ? path.join(HOME, p.slice(1)) : p);

/**
 * One-time move after the rename: copy ~/.agentrix (config, saved state) into ~/.aquila if there's no config yet.
 * The old folder is left in place. The hook settings files are skipped: they're regenerated on start.
 */
export function migrateLegacyDir(from = LEGACY_DIR, to = APP_DIR): boolean {
  const target = path.join(to, 'config.json');
  if (fs.existsSync(target) || !fs.existsSync(path.join(from, 'config.json'))) return false;
  fs.cpSync(from, to, {
    recursive: true,
    force: false,
    filter: (src) => !/^claude-hooks.*\.json$/.test(path.basename(src)),
  });
  return true;
}

/** Written once the built-in Remote group was offered, so deleting the (empty) group sticks. */
export const REMOTE_GROUP_MARKER = path.join(APP_DIR, '.remote-group');

/**
 * Remote group on load (T39): older configs get it once (the sidebar then reads Work / Personal / Remote), remote
 * projects anywhere else move into it, local ones in it move out. A user who deletes the empty group keeps it deleted
 * until the next remote project.
 */
export function normalizeRemoteGroup(
  c: Config,
  marker = REMOTE_GROUP_MARKER,
  save: (c: Config) => Config = saveConfig,
): Config {
  if (!Array.isArray(c.groups) || !Array.isArray(c.projects)) return c;
  let groups = c.groups;
  const offered = fs.existsSync(marker);
  if (!offered)
    try {
      fs.writeFileSync(marker, '');
    } catch {
      // can't remember it: offer it again next launch
    }
  const hasRemote = c.projects.some((p) => p.remote);
  if ((hasRemote || !offered) && !groups.some((g) => g.id === REMOTE_GROUP))
    groups = [...groups, { id: REMOTE_GROUP }];
  const misplaced = c.projects.some((p) => !fitsGroup(!!p.remote, p.group));
  if (groups === c.groups && !misplaced) return c;
  let local = groups.find((g) => g.id !== REMOTE_GROUP)?.id;
  if (!local && c.projects.some((p) => !p.remote)) {
    local = 'work';
    groups = [{ id: local }, ...groups];
  }
  const projects = c.projects.map((p) =>
    fitsGroup(!!p.remote, p.group) ? p : { ...p, group: p.remote ? REMOTE_GROUP : local! },
  );
  return save({ ...c, groups, projects });
}

export function loadConfig(): Config {
  migrateLegacyDir();
  if (!fs.existsSync(CONFIG_PATH)) {
    fs.mkdirSync(APP_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify({ ...DEFAULT_CONFIG, language: systemLanguage }, null, 2));
  }
  try {
    const c = normalizeRemoteGroup(JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as Config);
    return { ...c, language: c.language === 'en' ? 'en' : 'ko' };
  } catch (err) {
    const t = translator(systemLanguage);
    return {
      ...DEFAULT_CONFIG,
      language: systemLanguage,
      error: t('error.configRead', { message: (err as Error).message }),
    };
  }
}

/**
 * Write the config. A config that came back with a read `error` is the defaults standing in for an unreadable
 * file: never write it (that would replace the user's file with the defaults). The change still applies for this
 * session, and the error banner tells the user to fix the file. `editProjects` refuses outright instead.
 */
export function saveConfig(c: Config, file = CONFIG_PATH): Config {
  if (c.error) return c;
  fs.writeFileSync(file, JSON.stringify(c, null, 2));
  return c;
}

export function setLanguage(language: Language): Config {
  return saveConfig({ ...loadConfig(), language });
}

/** ⚙ Notify when done (T45); stored only when on. */
export function setNotifyDone(on: boolean): Config {
  const { notifyDone: _old, ...c } = loadConfig();
  void _old;
  return saveConfig(on ? { ...c, notifyDone: true } : c);
}

/** ⚙ Appearance; stored only when forced (absent = follow the OS). */
export function setTheme(mode: 'system' | 'light' | 'dark'): Config {
  const { theme: _old, ...c } = loadConfig();
  void _old;
  return saveConfig(mode === 'light' || mode === 'dark' ? { ...c, theme: mode } : c);
}

export function setProjectAccount(projectId: string, account: string): Config {
  const c = loadConfig();
  if (!c.accounts[account]) return c;
  return saveConfig({ ...c, projects: c.projects.map((p) => (p.id === projectId ? { ...p, account } : p)) });
}

// ── Project / group edits (sidebar UI) ────────────────────────────────────────

/** `~/…` for paths under home, so the config stays portable between machines. */
export function tildify(p: string, home = HOME): string {
  if (p === home) return '~';
  return p.startsWith(home + path.sep) ? '~' + p.slice(home.length) : p;
}

/** ASCII slug for ids; `fallback` when nothing is left (e.g. a Korean name). */
export function slugify(s: string, fallback: string): string {
  const slug = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

function uniqueId(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const move = <T>(list: T[], from: number, to: number): T[] => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
};

/** Puts `project` into `group` at `index` among that group's projects; the flat order elsewhere is kept. */
function placeProject(projects: Project[], project: Project, group: string, index: number): Project[] {
  const rest = projects.filter((p) => p.id !== project.id);
  const members = rest.filter((p) => p.group === group);
  const moved = { ...project, group };
  if (members.length === 0) return [...rest, moved];
  const anchor =
    index < members.length ? rest.indexOf(members[Math.max(0, index)]) : rest.indexOf(members.at(-1)!) + 1;
  return [...rest.slice(0, anchor), moved, ...rest.slice(anchor)];
}

const KINDS: SessionKind[] = ['claude', 'codex', 'shell'];

/** An optional text setting: trimmed; blank removes the key. */
function setText<K extends 'defaultBranch' | 'setupScript' | 'openIn'>(
  p: Project,
  key: K,
  value: string,
): Project {
  const v = key === 'setupScript' ? value.replace(/\s+$/, '') : value.trim();
  return v.trim() ? { ...p, [key]: v } : dropKey(p, key);
}

function dropKey(p: Project, key: keyof Project): Project {
  const { [key]: _old, ...rest } = p;
  void _old;
  return rest as Project;
}

/** A valid remote host from a form (alias trimmed, blank config dir dropped), else null. */
export function cleanRemote(r: { alias: string; claudeConfigDir?: string } | undefined): RemoteHost | null {
  const alias = r?.alias.trim() ?? '';
  if (!validAlias(alias)) return null;
  const dir = r?.claudeConfigDir?.trim();
  return dir ? { alias, claudeConfigDir: dir } : { alias };
}

/** Settings dialog → project. Invalid values (unknown group/account, bad port, blank name) are ignored. */
export function applySettings(
  p: Project,
  s: ProjectSettings,
  ctx: { hasGroup: (id: string) => boolean; hasAccount: (id: string) => boolean; home: string },
): Project {
  let next: Project = { ...p };
  const name = s.name?.trim();
  if (name) next.name = name;
  if (s.group && ctx.hasGroup(s.group) && fitsGroup(!!p.remote, s.group)) next.group = s.group;
  if (s.account && ctx.hasAccount(s.account)) next.account = s.account;
  // A remote project's path is on the host: kept as typed (`~` there is the remote home).
  if (s.path?.trim()) next.path = p.remote ? s.path.trim() : tildify(s.path.trim(), ctx.home);
  if (p.remote && s.remote) {
    const remote = cleanRemote(s.remote);
    if (remote) next.remote = remote;
  }
  if (s.defaultAgent === null || s.defaultAgent === 'claude') next = dropKey(next, 'defaultAgent');
  else if (s.defaultAgent && KINDS.includes(s.defaultAgent)) next.defaultAgent = s.defaultAgent;
  if (s.portBase === null) next = dropKey(next, 'portBase');
  else if (
    typeof s.portBase === 'number' &&
    Number.isInteger(s.portBase) &&
    s.portBase >= PORT_BASE_MIN &&
    s.portBase <= PORT_BASE_MAX
  )
    next.portBase = s.portBase;
  if (s.defaultBranch !== undefined) next = setText(next, 'defaultBranch', s.defaultBranch);
  if (s.setupScript !== undefined) next = setText(next, 'setupScript', s.setupScript);
  if (s.openIn !== undefined) next = setText(next, 'openIn', s.openIn);
  // Figma MCP (T32): local projects only; off = key removed.
  if (s.figma === true && !p.remote) next.figma = true;
  else if (s.figma === false) next = dropKey(next, 'figma');
  // Run slot (T60): local projects only; none = the default (`npm run dev`).
  if (s.runCommands !== undefined && !p.remote) {
    const commands = cleanRunCommands(s.runCommands);
    next = commands.length ? { ...next, runCommands: commands } : dropKey(next, 'runCommands');
  }
  return next;
}

/** Id of the project whose folder is `dir` (`~/…` or absolute, trailing slash ignored), else null. */
export function projectForPath(c: Config, dir: string, home = HOME): string | null {
  const norm = (p: string) => {
    const abs = p.startsWith('~') ? path.join(home, p.slice(1)) : p;
    return path.resolve(abs).replace(/\/+$/, '') || '/';
  };
  const target = norm(dir);
  return c.projects.find((p) => !p.remote && norm(p.path) === target)?.id ?? null;
}

/** Opens the project folder with its "Open in" app (`open -a`), or in Finder when none is set. */
export function openProjectIn(c: Config, projectId: string): Promise<void> {
  const project = c.projects.find((p) => p.id === projectId);
  if (!project)
    return Promise.reject(new Error(translator(c.language)('error.projectNotFound', { id: projectId })));
  if (project.remote) return Promise.reject(new Error(translator(c.language)('remote.unsupported')));
  const dir = expand(project.path);
  const args = project.openIn ? ['-a', project.openIn, dir] : [dir];
  return new Promise((resolve, reject) =>
    execFile('open', args, (err, _out, stderr) =>
      err ? reject(new Error(String(stderr).trim() || err.message)) : resolve(),
    ),
  );
}

/** Applies one sidebar edit. Pure: unknown ids and invalid values leave the config unchanged. */
export function applyProjectEdit(c: Config, e: ProjectEdit, home = HOME): Config {
  const hasGroup = (id: string) => c.groups.some((g) => g.id === id);
  const hasAccount = (id: string) => Boolean(c.accounts[id]);
  switch (e.op) {
    case 'addProject': {
      const remote = e.remote ? cleanRemote(e.remote) : undefined;
      if (remote === null || (remote && !e.path.trim())) return c;
      const name = e.name.trim() || path.basename(e.path) || (remote ? remote.alias : e.path);
      let groups: Group[] = c.groups.length ? c.groups : [{ id: 'work' }];
      // Remote projects always go to the built-in Remote group (created if it was deleted).
      if (remote && !hasGroup(REMOTE_GROUP)) groups = [...groups, { id: REMOTE_GROUP }];
      const local = groups.filter((g) => g.id !== REMOTE_GROUP);
      const group = remote
        ? REMOTE_GROUP
        : local.some((g) => g.id === e.group)
          ? e.group
          : (local[0]?.id ??
            uniqueId(
              'work',
              groups.map((g) => g.id),
            ));
      if (!groups.some((g) => g.id === group)) groups = [{ id: group }, ...groups];
      const account = hasAccount(e.account) ? e.account : (Object.keys(c.accounts)[0] ?? 'shared');
      const id = uniqueId(
        slugify(name, 'project'),
        c.projects.map((p) => p.id),
      );
      const project: Project = remote
        ? { id, name, group, account, path: e.path.trim(), remote }
        : { id, name, group, account, path: tildify(e.path, home) };
      return { ...c, groups, projects: placeProject(c.projects, project, group, Infinity) };
    }
    case 'updateProject': {
      const { op: _op, id, ...settings } = e;
      void _op;
      return {
        ...c,
        projects: c.projects.map((p) =>
          p.id === id ? applySettings(p, settings, { hasGroup, hasAccount, home }) : p,
        ),
      };
    }
    case 'removeProject':
      return { ...c, projects: c.projects.filter((p) => p.id !== e.id) };
    case 'moveProject': {
      const project = c.projects.find((p) => p.id === e.id);
      if (!project || !hasGroup(e.group) || !fitsGroup(!!project.remote, e.group)) return c;
      return { ...c, projects: placeProject(c.projects, project, e.group, e.index) };
    }
    case 'addGroup': {
      const label = e.label.trim();
      if (!label) return c;
      const id = uniqueId(
        slugify(label, 'group'),
        c.groups.map((g) => g.id),
      );
      return { ...c, groups: [...c.groups, { id, label }] };
    }
    case 'renameGroup': {
      const label = e.label.trim();
      return {
        ...c,
        groups: c.groups.map((g) => {
          if (g.id !== e.id) return g;
          if (label) return { ...g, label };
          const { label: _dropped, ...rest } = g;
          void _dropped;
          return rest;
        }),
      };
    }
    case 'removeGroup':
      if (c.projects.some((p) => p.group === e.id)) return c;
      return { ...c, groups: c.groups.filter((g) => g.id !== e.id) };
    case 'moveGroup': {
      const from = c.groups.findIndex((g) => g.id === e.id);
      return from < 0 ? c : { ...c, groups: move(c.groups, from, e.index) };
    }
  }
}

export function editProjects(edit: ProjectEdit): Config {
  const c = loadConfig();
  // A config we couldn't read must not be overwritten with the defaults.
  if (c.error) throw new Error(c.error);
  return saveConfig(applyProjectEdit(c, edit));
}
