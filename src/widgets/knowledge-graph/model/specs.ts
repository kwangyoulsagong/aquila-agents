import type { GraphNode, SessionStatus, SpecCommit } from '@/shared/api';

// Spec board: the specs of spec-driven work (an agent implements a spec, writes a report) as cards by status. A spec
// is a note in a status folder (`specs/in-progress/…`) or a note with an ID and a status (`id: FE-REQ-030`,
// `status: doing`). Notes with the same ID (report, checklist, retro) are bundled into its card instead of becoming
// cards, so thousands of agent-written notes fold into one card per piece of work. The sessions that edited or
// mentioned those notes, and the files those sessions changed, come from the app's part of the graph (T70).
// Flags say what needs a look, only from what is certain (a contradiction between the files, or between the files
// and the sessions); nothing guessed ever changes a status.

export type SpecColumn = 'todo' | 'doing' | 'done';
export const SPEC_COLUMNS: readonly SpecColumn[] = ['todo', 'doing', 'done'];

/** Most urgent first. */
export type SpecFlag =
  | 'waiting'
  | 'doneOpen'
  | 'noDiff'
  | 'changedAfterDone'
  | 'workPassed'
  | 'checkedNotDone'
  | 'mismatch'
  | 'idDup'
  | 'stale';
export const SPEC_FLAGS: readonly SpecFlag[] = [
  'waiting',
  'doneOpen',
  'noDiff',
  'changedAfterDone',
  'workPassed',
  'checkedNotDone',
  'mismatch',
  'idDup',
  'stale',
];
/** How loud a flag is: a contradiction to fix · something to finish · a reminder. */
export const FLAG_TONE: Record<SpecFlag, 'error' | 'waiting' | 'idle'> = {
  waiting: 'waiting',
  doneOpen: 'error',
  noDiff: 'error',
  changedAfterDone: 'waiting',
  workPassed: 'waiting',
  checkedNotDone: 'waiting',
  mismatch: 'waiting',
  idDup: 'waiting',
  stale: 'idle',
};

export interface SpecSession {
  /** Graph node id, `session:<agent>:<id>`. */
  id: string;
  agent: string;
  label: string;
  mtime: number;
  /** It changed the spec or one of its documents (else it only mentioned one). */
  edited: boolean;
  /** Files it changed that aren't notes. */
  files: number;
  /** Open in a tab now. */
  live?: { tabId: string; status: SessionStatus };
}

export interface SpecItem {
  /** The spec note's graph node id. */
  id: string;
  /** Stable across moves: `<sourceId>:<ID>` (or the path when it has none). */
  key: string;
  /** Body fingerprint (no frontmatter, no tick marks). */
  bodyKey?: string;
  /** Commits in its project whose message names its ID, newest first. */
  commits: SpecCommit[];
  path: string;
  sourceId: string;
  /** Inside its source, `/`-separated. */
  rel: string;
  /** Requirement ID (frontmatter `id:`, else the ID the file name starts with). */
  specId?: string;
  title: string;
  column: SpecColumn;
  /** Where the column comes from: the folder it sits in, or its `status:`. */
  via: 'folder' | 'status';
  /** Folder-based: the status folder, to move it to another status (`{ parent: 'specs', name: 'in-progress', rest: '' }`). */
  folder?: { parent: string; name: string; rest: string };
  /** Checkboxes of the spec and its documents (what the agent ticked). */
  tasks?: { done: number; total: number };
  /** Notes with the same ID: report, checklist, retro. */
  docs: GraphNode[];
  sessions: SpecSession[];
  /** Files changed by the sessions that edited it (labels, sorted). */
  files: string[];
  hasReport: boolean;
  lastActivity: number;
  flags: SpecFlag[];
}

export interface SpecBoardData {
  specs: SpecItem[];
  /** Flagged specs, most urgent first. */
  attention: SpecItem[];
  /** Status folder names seen per source + parent (`<sourceId>\0<parent>` → column → name), for moves. */
  folderNames: Map<string, Partial<Record<SpecColumn, string>>>;
}

export interface SpecOptions {
  now: number;
  /** In progress with no activity for this long: "stale". */
  staleMs?: number;
  live?: ReadonlyMap<string, { tabId: string; status: SessionStatus }>;
  /** Commits naming IDs (spec board evidence) and the project a source belongs to, to match them. */
  commits?: readonly SpecCommit[];
  projectOf?: (sourceId: string) => string | undefined;
  /** Body fingerprints taken when each spec was first seen in Done (by `key`): a different one now = edited since. */
  doneKeys?: ReadonlyMap<string, string>;
}

export const STALE_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

/** Folder names that are a status on their own. */
const FOLDER: Record<SpecColumn, RegExp> = {
  todo: /^(to-?do|todo|backlog|할[ _-]?일)$/i,
  doing: /^(in[ _-]?progress|doing|wip|진행[ _-]?중)$/i,
  done: /^(done|completed?|완료)$/i,
};
/**
 * Everyday words (`meetings/review/`, `open/`): a status only next to another status folder under the same parent
 * (`specs/review` beside `specs/done`), else every note in such a folder would turn into a spec.
 */
const VAGUE_FOLDER: Record<SpecColumn, RegExp> = {
  todo: /^(planned|open|ready|대기)$/i,
  doing: /^(active|ongoing|review|진행)$/i,
  done: /^(closed|finished|shipped)$/i,
};
const STATUS: Record<SpecColumn, RegExp> = {
  todo: /^(to-?do|todo|backlog|planned|open|ready|not[ _-]?started|대기|할 ?일)$/i,
  doing: /^(in[ _-]?progress|doing|wip|active|ongoing|review|in[ _-]?review|진행|진행 ?중|검토)$/i,
  done: /^(done|completed?|closed|finished|shipped|merged|완료)$/i,
};
/** Not specs even inside a status folder. */
const SKIP = /^(readme|index|_?template.*)\.md$/i;
const REPORT = /(report|retro|retrospect|summary|회고|보고)/i;

const columnOf = (re: Record<SpecColumn, RegExp>, s: string | undefined): SpecColumn | null =>
  s ? (SPEC_COLUMNS.find((c) => re[c].test(s.trim())) ?? null) : null;

/** `note:<sourceId>:<rel>` → its parts. */
export function noteRel(id: string): { sourceId: string; rel: string } | null {
  const m = /^note:([^:]+):(.+)$/.exec(id);
  return m ? { sourceId: m[1]!, rel: m[2]! } : null;
}

type StatusFolder = { column: SpecColumn; parent: string; name: string; rest: string; vague?: boolean };

/** The deepest status folder on a note's path, if any (`vague`: an everyday word, see VAGUE_FOLDER). */
export function statusFolder(rel: string): StatusFolder | null {
  const dirs = rel.split('/').slice(0, -1);
  for (let i = dirs.length - 1; i >= 0; i--) {
    const strong = columnOf(FOLDER, dirs[i]);
    const column = strong ?? columnOf(VAGUE_FOLDER, dirs[i]);
    if (column)
      return {
        column,
        parent: dirs.slice(0, i).join('/'),
        name: dirs[i]!,
        rest: dirs.slice(i + 1).join('/'),
        ...(strong ? {} : { vague: true }),
      };
  }
  return null;
}

/** A report, retro or summary of a spec, by its file name or title. */
export function isReport(n: Pick<GraphNode, 'path' | 'label'>): boolean {
  return REPORT.test(baseName(n.path ?? n.label)) || REPORT.test(n.label);
}

const baseName = (rel: string) => rel.slice(rel.lastIndexOf('/') + 1);

/** The ID a file name starts with (`FE-REQ-030 Login.md` → `FE-REQ-030`), from the IDs the note mentions. */
function fileId(n: GraphNode, rel: string): string | undefined {
  const name = baseName(rel).toUpperCase();
  return n.refIds?.find((id) => {
    const u = id.toUpperCase();
    return name.startsWith(u) && !/[0-9]/.test(name.charAt(u.length));
  });
}

/** Where a spec card lands when moved to `column`: the same parent, the status folder named the way the source does. */
export function moveTarget(spec: SpecItem, column: SpecColumn, data: SpecBoardData): string | null {
  if (!spec.folder || spec.column === column) return null;
  const seen = data.folderNames.get(`${spec.sourceId}\0${spec.folder.parent}`) ?? {};
  const name = seen[column] ?? { todo: 'to-do', doing: 'in-progress', done: 'done' }[column];
  return [spec.folder.parent, name, spec.folder.rest].filter(Boolean).join('/');
}

export function buildSpecs(
  nodes: readonly GraphNode[],
  edges: readonly { source: string; target: string; reasons: { via: string }[] }[],
  opts: SpecOptions,
): SpecBoardData {
  const staleMs = opts.staleMs ?? STALE_DAYS * DAY;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const folderNames: SpecBoardData['folderNames'] = new Map();

  // 1. Specs and the notes that could be their documents.
  type Draft = Omit<
    SpecItem,
    'docs' | 'sessions' | 'files' | 'hasReport' | 'lastActivity' | 'flags' | 'tasks' | 'key' | 'bodyKey' | 'commits'
  > & {
    node: GraphNode;
    fmColumn: SpecColumn | null;
  };
  const drafts: Draft[] = [];
  const others: { node: GraphNode; sourceId: string; rel: string; id?: string }[] = [];
  // Status columns found under each parent: an everyday folder name counts only beside another status.
  const columnsUnder = new Map<string, Set<SpecColumn>>();
  const folderOf = new Map<string, StatusFolder>();
  for (const n of nodes) {
    if (n.kind !== 'note' || !n.path) continue;
    const r = noteRel(n.id);
    const f = r && !SKIP.test(baseName(r.rel)) ? statusFolder(r.rel) : null;
    if (!r || !f) continue;
    folderOf.set(n.id, f);
    const k = `${r.sourceId}\0${f.parent}`;
    columnsUnder.set(k, new Set([...(columnsUnder.get(k) ?? []), f.column]));
  }
  for (const n of nodes) {
    if (n.kind !== 'note' || !n.path) continue;
    const r = noteRel(n.id);
    if (!r) continue;
    const id = n.fmId?.trim() || fileId(n, r.rel);
    const found = folderOf.get(n.id);
    const folder =
      found && (!found.vague || (columnsUnder.get(`${r.sourceId}\0${found.parent}`)?.size ?? 0) > 1) ? found : null;
    const fmColumn = columnOf(STATUS, n.status);
    if (folder) {
      const key = `${r.sourceId}\0${folder.parent}`;
      folderNames.set(key, {
        ...folderNames.get(key),
        [folder.column]: folderNames.get(key)?.[folder.column] ?? folder.name,
      });
    }
    if (folder || (fmColumn && id)) {
      drafts.push({
        id: n.id,
        node: n,
        path: n.path,
        sourceId: r.sourceId,
        rel: r.rel,
        ...(id ? { specId: id } : {}),
        title: n.label,
        column: folder?.column ?? fmColumn!,
        via: folder ? 'folder' : 'status',
        ...(folder ? { folder: { parent: folder.parent, name: folder.name, rest: folder.rest } } : {}),
        fmColumn,
      });
    } else others.push({ node: n, ...r, ...(id ? { id } : {}) });
  }

  // 2. Same ID in one source. A report kept beside its spec (`specs/done/FE-1.md` + `specs/done/FE-1 report.md`) is
  // its document, not a second spec: when one note declares the ID in its frontmatter the others are documents, and
  // among the rest a report / retro / summary is one. Whatever is left with one ID is a real duplicate.
  const groups = new Map<string, Draft[]>();
  for (const d of drafts)
    if (d.specId) {
      const k = `${d.sourceId}\0${d.specId.toUpperCase()}`;
      groups.set(k, [...(groups.get(k) ?? []), d]);
    }
  const demoted = new Set<Draft>();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const declared = list.filter((d) => d.node.fmId && d.node.fmId.trim().toUpperCase() === d.specId!.toUpperCase());
    let kept = declared.length ? declared : list;
    for (const d of list) if (!kept.includes(d)) demoted.add(d);
    const plain = kept.filter((d) => !isReport(d.node));
    if (plain.length && plain.length < kept.length) {
      for (const d of kept) if (!plain.includes(d)) demoted.add(d);
      kept = plain;
    }
  }
  for (const d of demoted) {
    drafts.splice(drafts.indexOf(d), 1);
    others.push({ node: d.node, sourceId: d.sourceId, rel: d.rel, ...(d.specId ? { id: d.specId } : {}) });
  }
  const specIdCount = new Map<string, number>();
  for (const d of drafts)
    if (d.specId)
      specIdCount.set(
        `${d.sourceId}\0${d.specId.toUpperCase()}`,
        (specIdCount.get(`${d.sourceId}\0${d.specId.toUpperCase()}`) ?? 0) + 1,
      );
  const docsOf = new Map<string, GraphNode[]>();
  for (const o of others) {
    if (!o.id) continue;
    const key = `${o.sourceId}\0${o.id.toUpperCase()}`;
    if (!specIdCount.has(key)) continue;
    docsOf.set(key, [...(docsOf.get(key) ?? []), o.node]);
  }

  // 3. Sessions: `changed` session → note / file, `session` note → session (T70).
  const edited = new Map<string, Set<string>>(); // note → sessions that changed it
  const mentioned = new Map<string, Set<string>>(); // note → sessions it was sent to
  const filesBy = new Map<string, Set<string>>(); // session → file labels
  const add = (m: Map<string, Set<string>>, k: string, v: string) => {
    const s = m.get(k);
    if (s) s.add(v);
    else m.set(k, new Set([v]));
  };
  for (const e of edges) {
    for (const r of e.reasons) {
      if (r.via === 'changed') {
        const target = byId.get(e.target);
        if (target?.kind === 'note') add(edited, e.target, e.source);
        else if (target?.kind === 'file') add(filesBy, e.source, target.label);
      } else if (r.via === 'session' && byId.get(e.target)?.kind === 'session')
        add(mentioned, e.source, e.target);
    }
  }

  const commitsById = new Map<string, SpecCommit[]>();
  for (const c of opts.commits ?? []) for (const id of c.ids) commitsById.set(id, [...(commitsById.get(id) ?? []), c]);

  const specs: SpecItem[] = drafts.map((d) => {
    const key = d.specId ? `${d.sourceId}\0${d.specId.toUpperCase()}` : '';
    const docs = (key && docsOf.get(key)) || [];
    const notes = [d.node, ...docs];
    const sessionIds = new Map<string, boolean>();
    for (const n of notes) {
      for (const s of edited.get(n.id) ?? []) sessionIds.set(s, true);
      for (const s of mentioned.get(n.id) ?? []) if (!sessionIds.has(s)) sessionIds.set(s, false);
    }
    const sessions: SpecSession[] = [...sessionIds]
      .flatMap(([sid, didEdit]) => {
        const s = byId.get(sid);
        if (!s) return [];
        const live = opts.live?.get(sid);
        return [
          {
            id: sid,
            agent: sid.split(':')[1] ?? '',
            label: s.label,
            mtime: s.mtime ?? 0,
            edited: didEdit,
            files: filesBy.get(sid)?.size ?? 0,
            ...(live ? { live } : {}),
          },
        ];
      })
      .sort((a, b) => b.mtime - a.mtime);
    const files = [
      ...new Set(sessions.filter((s) => s.edited).flatMap((s) => [...(filesBy.get(s.id) ?? [])])),
    ].sort();
    let done = 0;
    let total = 0;
    for (const n of notes) {
      done += n.tasks?.done ?? 0;
      total += n.tasks?.total ?? 0;
    }
    const tasks = total ? { done, total } : undefined;
    const hasReport = docs.some(isReport);
    const lastActivity = Math.max(...notes.map((n) => n.mtime ?? 0), ...sessions.map((s) => s.mtime));

    const flags: SpecFlag[] = [];
    const allTicked = !!tasks && tasks.done === tasks.total;
    const active = sessions.some(
      (s) => s.live && (s.live.status === 'working' || s.live.status === 'waiting'),
    );
    const editors = sessions.filter((s) => s.edited);
    // A session on it waits for an answer: what needs you now comes first (agent tools lead with it too).
    if (sessions.some((s) => s.live?.status === 'waiting')) flags.push('waiting');
    if (d.column === 'done' && tasks && tasks.done < tasks.total) flags.push('doneOpen');
    const project = opts.projectOf?.(d.sourceId);
    const commits = d.specId
      ? (commitsById.get(d.specId.toUpperCase()) ?? []).filter((c) => !project || c.projectId === project)
      : [];
    if (allTicked && editors.length > 0 && files.length === 0 && commits.length === 0 && !active) flags.push('noDiff');
    // Stable across moves between status folders: the ID, else the path with the status folder left out.
    const specKey = `${d.sourceId}:${
      d.specId
        ? d.specId.toUpperCase()
        : d.folder
          ? [d.folder.parent, '*', d.folder.rest, baseName(d.rel)].filter(Boolean).join('/')
          : d.rel
    }`;
    const baseline = opts.doneKeys?.get(specKey);
    const bodyKey = d.node.bodyKey;
    if (d.column === 'done' && baseline && bodyKey && baseline !== bodyKey) flags.push('changedAfterDone');
    const workPassed = d.column !== 'done' && editors.length > 0 && !active && (hasReport || allTicked);
    if (workPassed) flags.push('workPassed');
    else if (d.column !== 'done' && allTicked && !active) flags.push('checkedNotDone');
    if (d.via === 'folder' && d.fmColumn && d.fmColumn !== d.column) flags.push('mismatch');
    if (key && (specIdCount.get(key) ?? 0) > 1) flags.push('idDup');
    if (d.column === 'doing' && !active && opts.now - lastActivity > staleMs && !workPassed)
      flags.push('stale');

    const rest: Omit<Draft, 'node' | 'fmColumn'> = {
      id: d.id,
      path: d.path,
      sourceId: d.sourceId,
      rel: d.rel,
      ...(d.specId ? { specId: d.specId } : {}),
      title: d.title,
      column: d.column,
      via: d.via,
      ...(d.folder ? { folder: d.folder } : {}),
    };
    return {
      ...rest,
      key: specKey,
      ...(bodyKey ? { bodyKey } : {}),
      commits,
      ...(tasks ? { tasks } : {}),
      docs,
      sessions,
      files,
      hasReport,
      lastActivity,
      flags,
    };
  });

  specs.sort((a, b) => b.lastActivity - a.lastActivity || a.title.localeCompare(b.title));
  const rank = (s: SpecItem) => Math.min(...s.flags.map((f) => SPEC_FLAGS.indexOf(f)));
  const attention = specs
    .filter((s) => s.flags.length)
    .sort((a, b) => rank(a) - rank(b) || b.lastActivity - a.lastActivity);
  return { specs, attention, folderNames };
}

/** A column's cards; Done shows the last `recentMs` unless `all`. */
export function columnCards(
  data: SpecBoardData,
  column: SpecColumn,
  opts: { now: number; all?: boolean; recentMs?: number },
): { cards: SpecItem[]; total: number } {
  const all = data.specs.filter((s) => s.column === column);
  if (column !== 'done' || opts.all) return { cards: all, total: all.length };
  const since = opts.now - (opts.recentMs ?? 7 * DAY);
  return { cards: all.filter((s) => s.lastActivity >= since || s.flags.length > 0), total: all.length };
}

/** Lines of a note that are open checkboxes (the spec detail's "left to do"). */
export function openTasks(text: string, max = 20): string[] {
  const out: string[] = [];
  let fence = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s{0,3}(`{3,}|~{3,})/.test(line)) fence = !fence;
    if (fence) continue;
    const m = /^\s*(?:[-*+]|\d+[.)])\s+\[ \]\s+(.+)$/.exec(line);
    if (m) out.push(m[1]!.trim());
    if (out.length >= max) break;
  }
  return out;
}

/** A command that runs tests or the project's checks (npm test / run check, vitest, pytest, go test, cargo test…). */
const TEST_RE =
  /\b(?:(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:test|check|ci|vitest|jest)\b|npx\s+(?:vitest|jest|playwright\s+test)|vitest|jest|pytest|mocha|go\s+test|cargo\s+test|dotnet\s+test|swift\s+test|deno\s+test|rspec|phpunit|make\s+(?:test|check)|(?:mvn|gradle|\.\/gradlew)\b[^|;&]*\btest)\b/;

/** The test runs among a session's commands, newest first (at most `max`). */
export function testRuns<T extends { command: string; at?: number; state: string }>(commands: readonly T[], max = 3): T[] {
  return commands.filter((c) => TEST_RE.test(c.command)).reverse().slice(0, max);
}
