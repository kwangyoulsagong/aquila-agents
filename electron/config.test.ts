import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Config } from '../src/shared/api/types';
import {
  normalizeRemoteGroup,
  applyProjectEdit,
  pickLanguage,
  saveConfig,
  migrateLegacyDir,
  projectForPath,
  slugify,
  tildify,
} from './config';

const tmp: string[] = [];
const dir = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aquila-test-'));
  tmp.push(d);
  return d;
};
afterEach(() => tmp.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

describe('migrateLegacyDir', () => {
  it('copies the old config and state, skipping the hook settings', () => {
    const from = dir();
    const to = path.join(dir(), '.aquila');
    fs.writeFileSync(path.join(from, 'config.json'), '{"language":"en"}');
    fs.writeFileSync(path.join(from, 'state.json'), '{}');
    fs.writeFileSync(path.join(from, 'claude-hooks.json'), '{}');

    expect(migrateLegacyDir(from, to)).toBe(true);
    expect(fs.readFileSync(path.join(to, 'config.json'), 'utf8')).toBe('{"language":"en"}');
    expect(fs.existsSync(path.join(to, 'state.json'))).toBe(true);
    expect(fs.existsSync(path.join(to, 'claude-hooks.json'))).toBe(false);
    expect(fs.existsSync(path.join(from, 'config.json'))).toBe(true);
  });

  it('does nothing when the new config exists or there is no old one', () => {
    const from = dir();
    const to = dir();
    fs.writeFileSync(path.join(from, 'config.json'), '{"language":"en"}');
    fs.writeFileSync(path.join(to, 'config.json'), '{"language":"ko"}');
    expect(migrateLegacyDir(from, to)).toBe(false);
    expect(fs.readFileSync(path.join(to, 'config.json'), 'utf8')).toBe('{"language":"ko"}');
    expect(migrateLegacyDir(dir(), path.join(dir(), 'x'))).toBe(false);
  });
});

const base = (): Config => ({
  language: 'en',
  accounts: { shared: { claudeConfigDir: null }, personal: { claudeConfigDir: '~/.claude-personal' } },
  groups: [{ id: 'work' }, { id: 'personal' }],
  projects: [
    { id: 'a', name: 'A', group: 'work', account: 'shared', path: '~/a' },
    { id: 'b', name: 'B', group: 'personal', account: 'shared', path: '~/b' },
    { id: 'c', name: 'C', group: 'work', account: 'shared', path: '~/c' },
  ],
});
const ids = (c: Config, group?: string) =>
  c.projects.filter((p) => !group || p.group === group).map((p) => p.id);

describe('normalizeRemoteGroup', () => {
  const run = (c: Config, marker: string) => {
    const saved: Config[] = [];
    return { c: normalizeRemoteGroup(c, marker, (x) => (saved.push(x), x)), saved };
  };
  const tmpMarker = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aq-rg-')), '.remote-group');

  it('adds the Remote group to an old config once; a deleted empty one stays deleted', () => {
    const marker = tmpMarker();
    const old = { groups: [{ id: 'work' }, { id: 'personal' }], projects: [] } as unknown as Config;
    const first = run(old, marker);
    expect(first.c.groups.map((g) => g.id)).toEqual(['work', 'personal', 'remote']);
    expect(first.saved).toHaveLength(1);
    const again = run(old, marker);
    expect(again.c).toBe(old);
    expect(again.saved).toHaveLength(0);
  });

  it('moves remote projects into the Remote group and local ones out', () => {
    const c = {
      groups: [{ id: 'work' }, { id: 'remote' }],
      projects: [
        { id: 'r', name: 'R', group: 'work', account: 'shared', path: '~/a', remote: { alias: 'devbox' } },
        { id: 'l', name: 'L', group: 'remote', account: 'shared', path: '~/b' },
      ],
    } as unknown as Config;
    const { c: out } = run(c, tmpMarker());
    expect(out.projects.map((p) => [p.id, p.group])).toEqual([
      ['r', 'remote'],
      ['l', 'work'],
    ]);
  });
});

describe('applyProjectEdit', () => {
  it('adds a project at the end of its group with a unique id and a ~ path', () => {
    const c = applyProjectEdit(
      base(),
      { op: 'addProject', path: '/home/me/code/A', name: '', group: 'work', account: 'personal' },
      '/home/me',
    );
    const added = c.projects.find((p) => p.path === '~/code/A')!;
    expect(added).toMatchObject({ id: 'a-2', name: 'A', group: 'work', account: 'personal' });
    expect(ids(c)).toEqual(['a', 'b', 'c', 'a-2']);
  });

  it('adds a remote project with its host, keeping the remote path as typed', () => {
    const c = applyProjectEdit(
      base(),
      {
        op: 'addProject',
        path: '~/code/api',
        name: '',
        group: 'work',
        account: 'shared',
        remote: { alias: ' devbox ', claudeConfigDir: ' ' },
      },
      '/home/me',
    );
    expect(c.projects.at(-1)).toMatchObject({ name: 'api', path: '~/code/api', remote: { alias: 'devbox' } });
    expect(c.projects.at(-1)!.remote).toEqual({ alias: 'devbox' });
    // Invalid host or no path: nothing is added.
    const bad = { op: 'addProject', name: '', group: 'work', account: 'shared' } as const;
    expect(applyProjectEdit(base(), { ...bad, path: '/x', remote: { alias: '-oX' } }).projects).toHaveLength(
      3,
    );
    expect(
      applyProjectEdit(base(), { ...bad, path: ' ', remote: { alias: 'devbox' } }).projects,
    ).toHaveLength(3);
  });

  it('puts remote projects in the built-in Remote group automatically', () => {
    const edit = {
      op: 'addProject',
      path: '~/app',
      name: 'Dev',
      group: 'work',
      account: 'shared',
      remote: { alias: 'devbox' },
    } as const;
    const c = applyProjectEdit(base(), edit);
    expect(c.groups.map((g) => g.id)).toContain('remote');
    expect(c.projects.at(-1)).toMatchObject({ group: 'remote', remote: { alias: 'devbox' } });
    // Once only; a local project can't create it.
    expect(applyProjectEdit(c, edit).groups.filter((g) => g.id === 'remote')).toHaveLength(1);
    // A local project never lands there, and nothing moves across.
    const local = applyProjectEdit(c, { ...edit, group: 'remote', remote: undefined, path: '/srv/x' });
    const added = local.projects.find((p) => p.path === '/srv/x')!;
    expect(added.group).not.toBe('remote');
    const rid = c.projects.at(-1)!.id;
    expect(applyProjectEdit(c, { op: 'moveProject', id: rid, group: 'work', index: 0 })).toBe(c);
    const lid = added.id;
    expect(applyProjectEdit(local, { op: 'moveProject', id: lid, group: 'remote', index: 0 })).toBe(local);
  });

  it('updates a remote project host and path without tildifying', () => {
    const added = applyProjectEdit(
      base(),
      {
        op: 'addProject',
        path: '/srv/a',
        name: 'R',
        group: 'work',
        account: 'shared',
        remote: { alias: 'a' },
      },
      '/srv',
    );
    const id = added.projects.at(-1)!.id;
    const c = applyProjectEdit(
      added,
      { op: 'updateProject', id, path: '/srv/b', remote: { alias: 'b', claudeConfigDir: '~/.claude-w' } },
      '/srv',
    );
    expect(c.projects.at(-1)).toMatchObject({
      path: '/srv/b',
      remote: { alias: 'b', claudeConfigDir: '~/.claude-w' },
    });
  });

  it('falls back to a known group/account and keeps paths outside home as they are', () => {
    const c = applyProjectEdit(
      base(),
      { op: 'addProject', path: '/srv/x', name: ' 사이드 ', group: 'nope', account: 'nope' },
      '/home/me',
    );
    expect(c.projects.at(-1)).toMatchObject({
      id: 'project',
      name: '사이드',
      group: 'work',
      account: 'shared',
      path: '/srv/x',
    });
  });

  it('renames, regroups and switches account, ignoring blanks and unknown values', () => {
    let c = applyProjectEdit(base(), { op: 'updateProject', id: 'a', name: '  New  ', group: 'personal' });
    expect(c.projects[0]).toMatchObject({ name: 'New', group: 'personal' });
    c = applyProjectEdit(c, { op: 'updateProject', id: 'a', name: ' ', group: 'nope', account: 'nope' });
    expect(c.projects[0]).toMatchObject({ name: 'New', group: 'personal', account: 'shared' });
  });

  it('saves project settings and clears them with blanks', () => {
    let c = applyProjectEdit(
      base(),
      {
        op: 'updateProject',
        id: 'a',
        path: '/home/me/code/a2',
        defaultAgent: 'codex',
        defaultBranch: ' develop ',
        setupScript: 'npm ci\ncp .env.example .env\n\n',
        portBase: 3100,
        openIn: 'Cursor',
      },
      '/home/me',
    );
    expect(c.projects[0]).toMatchObject({
      path: '~/code/a2',
      defaultAgent: 'codex',
      defaultBranch: 'develop',
      setupScript: 'npm ci\ncp .env.example .env',
      portBase: 3100,
      openIn: 'Cursor',
    });
    // Invalid values are ignored; blank / null / 'claude' clear.
    c = applyProjectEdit(c, { op: 'updateProject', id: 'a', portBase: 80, defaultAgent: 'vim' as never });
    expect(c.projects[0]).toMatchObject({ portBase: 3100, defaultAgent: 'codex' });
    c = applyProjectEdit(c, {
      op: 'updateProject',
      id: 'a',
      defaultAgent: 'claude',
      defaultBranch: ' ',
      setupScript: '',
      portBase: null,
      openIn: '',
    });
    for (const key of ['defaultAgent', 'defaultBranch', 'setupScript', 'portBase', 'openIn'])
      expect(c.projects[0]).not.toHaveProperty(key);
  });

  it('finds the project of a folder, tilde or absolute', () => {
    const c = applyProjectEdit(base(), { op: 'updateProject', id: 'a', path: '/home/me/x' }, '/home/me');
    expect(projectForPath(c, '/home/me/x/', '/home/me')).toBe('a');
    expect(projectForPath(c, '~/x', '/home/me')).toBe('a');
    expect(projectForPath(c, '/home/me/x/sub', '/home/me')).toBeNull();
  });

  it('moves a project within and across groups', () => {
    let c = applyProjectEdit(base(), { op: 'moveProject', id: 'c', group: 'work', index: 0 });
    expect(ids(c, 'work')).toEqual(['c', 'a']);
    c = applyProjectEdit(c, { op: 'moveProject', id: 'a', group: 'personal', index: 0 });
    expect(ids(c, 'personal')).toEqual(['a', 'b']);
    c = applyProjectEdit(c, { op: 'moveProject', id: 'c', group: 'personal', index: 99 });
    expect(ids(c, 'personal')).toEqual(['a', 'b', 'c']);
    expect(ids(c, 'work')).toEqual([]);
    expect(applyProjectEdit(c, { op: 'moveProject', id: 'c', group: 'nope', index: 0 })).toBe(c);
  });

  it('removes a project', () => {
    expect(ids(applyProjectEdit(base(), { op: 'removeProject', id: 'b' }))).toEqual(['a', 'c']);
  });

  it('adds, renames, reorders and removes groups', () => {
    let c = applyProjectEdit(base(), { op: 'addGroup', label: 'Side Projects' });
    expect(c.groups.at(-1)).toEqual({ id: 'side-projects', label: 'Side Projects' });
    c = applyProjectEdit(c, { op: 'addGroup', label: 'Side projects' });
    expect(c.groups.at(-1)?.id).toBe('side-projects-2');
    expect(applyProjectEdit(c, { op: 'addGroup', label: '  ' })).toBe(c);

    c = applyProjectEdit(c, { op: 'renameGroup', id: 'work', label: 'Day job' });
    expect(c.groups[0]).toEqual({ id: 'work', label: 'Day job' });
    c = applyProjectEdit(c, { op: 'renameGroup', id: 'work', label: '' });
    expect(c.groups[0]).toEqual({ id: 'work' });

    c = applyProjectEdit(c, { op: 'moveGroup', id: 'side-projects', index: 0 });
    expect(c.groups.map((g) => g.id)).toEqual(['side-projects', 'work', 'personal', 'side-projects-2']);

    expect(applyProjectEdit(c, { op: 'removeGroup', id: 'work' })).toBe(c); // not empty
    c = applyProjectEdit(c, { op: 'removeGroup', id: 'side-projects' });
    expect(c.groups.map((g) => g.id)).toEqual(['work', 'personal', 'side-projects-2']);
  });
});

describe('figma setting', () => {
  it('turns on for a local project, off removes the key, a remote project never gets it', () => {
    let c = applyProjectEdit(base(), { op: 'updateProject', id: 'a', figma: true });
    expect(c.projects.find((p) => p.id === 'a')?.figma).toBe(true);
    c = applyProjectEdit(c, { op: 'updateProject', id: 'a', figma: false });
    expect(c.projects.find((p) => p.id === 'a')).not.toHaveProperty('figma');
    const remote = {
      ...base(),
      projects: base().projects.map((p) => (p.id === 'a' ? { ...p, remote: { alias: 'h' } } : p)),
    };
    c = applyProjectEdit(remote, { op: 'updateProject', id: 'a', figma: true });
    expect(c.projects.find((p) => p.id === 'a')).not.toHaveProperty('figma');
  });
});

describe('run commands setting', () => {
  it('keeps valid commands, an empty list removes the key, a remote project never gets them', () => {
    let c = applyProjectEdit(base(), {
      op: 'updateProject',
      id: 'a',
      runCommands: [
        { name: 'web', command: ' npm run dev ' },
        { name: 'x', command: '' },
      ],
    });
    expect(c.projects.find((p) => p.id === 'a')?.runCommands).toEqual([
      { name: 'web', command: 'npm run dev' },
    ]);
    c = applyProjectEdit(c, { op: 'updateProject', id: 'a', runCommands: [] });
    expect(c.projects.find((p) => p.id === 'a')).not.toHaveProperty('runCommands');
    const remote = {
      ...base(),
      projects: base().projects.map((p) => (p.id === 'a' ? { ...p, remote: { alias: 'h' } } : p)),
    };
    c = applyProjectEdit(remote, {
      op: 'updateProject',
      id: 'a',
      runCommands: [{ name: 'web', command: 'npm run dev' }],
    });
    expect(c.projects.find((p) => p.id === 'a')).not.toHaveProperty('runCommands');
  });
});

describe('helpers', () => {
  it('tildify / slugify', () => {
    expect(tildify('/home/me', '/home/me')).toBe('~');
    expect(tildify('/home/me/x', '/home/me')).toBe('~/x');
    expect(tildify('/home/meow', '/home/me')).toBe('/home/meow');
    expect(slugify('Road-To-PRO!', 'p')).toBe('road-to-pro');
    expect(slugify('한글', 'p')).toBe('p');
  });
});

describe('saveConfig', () => {
  const base: Config = { language: 'en', accounts: {}, groups: [{ id: 'work' }], projects: [] } as unknown as Config;

  it('writes a readable config', () => {
    const file = path.join(dir(), 'config.json');
    saveConfig(base, file);
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual(base);
  });

  it('never overwrites the file when the config came back with a read error', () => {
    const file = path.join(dir(), 'config.json');
    fs.writeFileSync(file, '{ "broken": ');
    const out = saveConfig({ ...base, language: 'ko', error: 'Unexpected end of JSON input' }, file);
    expect(fs.readFileSync(file, 'utf8')).toBe('{ "broken": ');
    expect(out.language).toBe('ko'); // still applies for this session
  });
});

describe('pickLanguage', () => {
  it('takes the first of Korean / English in the preferred list', () => {
    expect(pickLanguage(['ko-KR', 'en-US'])).toBe('ko');
    expect(pickLanguage(['en-GB', 'ko-KR'])).toBe('en');
    expect(pickLanguage(['ja-JP', 'ko-KR'])).toBe('ko');
    expect(pickLanguage(['ja-JP', 'fr-FR'])).toBe('en');
    expect(pickLanguage([])).toBe('en');
  });
});
