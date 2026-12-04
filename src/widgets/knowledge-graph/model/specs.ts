import type { GraphNode, SessionStatus, SpecCommit } from '@/shared/api';

// Spec board: the specs of spec-driven work (an agent implements a spec, writes a report) as cards by status. A spec
// is a note in a status folder (`specs/in-progress/…`) or a note with an ID and a status (`id: FE-REQ-030`,
// `status: doing`). Notes with the same ID (report, checklist, retro) are bundled into its card instead of becoming
// cards, so thousands of agent-written notes fold into one card per piece of work. The sessions that edited or
// mentioned those notes, and the files those sessions changed, come from the app's part of the graph (T70).
// Spec-driven development tools are read as they lay their work out, no setup (see `sddUnit`): a Spec Kit feature
// folder, a Kiro / OpenSpec / spec-workflow / Agent OS spec folder, a BMAD story, a Cursor plan — or any folder with a
// `tasks.md` beside a spec / requirements / proposal / plan / design — is one card holding all its files.
// Flags say what needs a look, only from what is certain (a contradiction between the files, or between the files
// and the sessions); nothing guessed ever changes a status.

export type SpecColumn = 'todo' | 'doing' | 'done';
export const SPEC_COLUMNS: readonly SpecColumn[] = ['todo', 'doing', 'done'];

/** Most urgent first. */
export type SpecFlag =
  | 'waiting'
  | 'questions'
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
  'questions',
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
  questions: 'waiting',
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
  /** Where the column comes from: the folder it sits in, its `status:`, or an SDD tool's layout (`tool`). */
  via: 'folder' | 'status' | 'unit';
  /** SDD tool whose layout made this card (`via: 'unit'`). */
  tool?: SddTool;
  /** Folder-based: the status folder, to move it to another status (`{ parent: 'specs', name: 'in-progress', rest: '' }`). */
  folder?: { parent: string; name: string; rest: string };
  /** Checkboxes of the spec and its documents (what the agent ticked). */
  tasks?: { done: number; total: number };
  /** The next open checkbox (the tasks file's first, else the first one in its files): what to hand an agent. */
  nextTask?: string;
  /** `[NEEDS CLARIFICATION]` markers left in its files: questions to answer before building it. */
  questions?: number;
  /** A figma.com link in the spec (else in one of its documents): it has a design (T85). */
  figma?: string;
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

/** A spec handed to the parallel pipeline: the page opens a worktree (branch from `label`) and a Claude tab. */
export interface ParallelItem {
  key: string;
  /** What the branch is named after (its ID, else its title). */
  label: string;
  /** "FE-REQ-030 Login", for the prompt. */
  specName: string;
  projectId: string;
  /** The spec file and its tasks file: absolute, and relative to the project folder (null: outside it). */
  path: string;
  tasks?: string;
  rel: string | null;
  relTasks?: string | null;
}


/** A parallel run as the board shows it on the card (the page's queue). */
export interface SpecRun {
  state: 'queued' | 'starting' | 'running' | 'done' | 'failed';
  tabId?: string;
  status?: SessionStatus;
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
  // Draft / Proposed / Approved (Spec Kit, BMAD, OpenSpec): written, not started. ready-for-dev: BMAD.
  todo: /^(to-?do|todo|backlog|planned|open|ready|ready[ _-]?for[ _-]?dev|not[ _-]?started|pending|draft|proposed|approved|대기|할 ?일|초안)$/i,
  doing: /^(in[ _-]?progress|doing|wip|active|ongoing|review|in[ _-]?review|implementing|blocked|built|진행|진행 ?중|검토)$/i,
  done: /^(done|completed?|complete|closed|finished|shipped|merged|implemented|완료)$/i,
};
/** Not specs even inside a status folder. */
const SKIP = /^(readme|index|_?template.*)\.md$/i;
const REPORT = /(report|retro|retrospect|summary|회고|보고)/i;

const columnOf = (re: Record<SpecColumn, RegExp>, s: string | undefined): SpecColumn | null =>
  s ? (SPEC_COLUMNS.find((c) => re[c].test(s.trim())) ?? null) : null;

/** SDD tools whose layout the board reads (`generic`: a folder with tasks.md beside a spec, by any tool or none). */
export type SddTool =
  | 'spec-kit'
  | 'kiro'
  | 'openspec'
  | 'spec-workflow'
  | 'claude-spec'
  | 'agent-os'
  | 'bmad'
  | 'cursor'
  | 'generic';
export const SDD_TOOL_LABEL: Record<SddTool, string> = {
  'spec-kit': 'Spec Kit',
  kiro: 'Kiro',
  openspec: 'OpenSpec',
  'spec-workflow': 'Spec Workflow',
  'claude-spec': 'Claude Spec',
  'agent-os': 'Agent OS',
  bmad: 'BMAD',
  cursor: 'Cursor',
  generic: 'SDD',
};

/** One piece of spec-driven work: the folder (or file stem) its documents share. */
export interface SddUnit {
  tool: SddTool;
  /** The unit's folder, or `<folder>/<stem>` for a one-file unit (BMAD story, Cursor plan). */
  key: string;
  /** Its name (`001-login`, `add-2fa`). */
  name: string;
  /** In the tool's archive (OpenSpec `changes/archive/`, spec-workflow `archive/`): done. */
  archived?: boolean;
}

/** Folder-per-unit layouts: tool, pattern (group 1: the unit folder; last group: its name; `archive` if archived). */
const UNIT_DIRS: readonly [SddTool, RegExp][] = [
  // Agent OS: .agent-os/specs/2026-01-02-name/ (v1), agent-os/specs/2026-01-02-1030-name/ (v3) — before Spec Kit's
  // numbered folders, which a date would match too.
  ['agent-os', /^((?:.*\/)?\.?agent-os\/specs\/([^/]+))\//],
  // Kiro, cc-sdd: .kiro/specs/<feature>/ (requirements.md | bugfix.md, design.md, tasks.md)
  ['kiro', /^((?:.*\/)?\.kiro\/specs\/([^/]+))\//],
  // OpenSpec: openspec/changes/<change>/ (proposal.md, design.md, tasks.md, specs/…), archive/<date-change>/
  ['openspec', /^((?:.*\/)?openspec\/changes\/(?:(archive)\/)?((?!archive\/)[^/]+))\//],
  // spec-workflow-mcp: .spec-workflow/specs/<feature>/, .spec-workflow/archive/specs/<feature>/
  ['spec-workflow', /^((?:.*\/)?\.spec-workflow\/(?:(archive)\/)?specs\/([^/]+))\//],
  // claude-code-spec-workflow: .claude/specs/<feature>/, .claude/bugs/<bug>/
  ['claude-spec', /^((?:.*\/)?\.claude\/(?:specs|bugs)\/([^/]+))\//],
  // Spec Kit: specs/001-login/ or specs/20260102-101500-login/ (spec.md, plan.md, tasks.md, contracts/…) — last: the
  // tools above keep numbered features under a `specs/` of their own (`.kiro/specs/001-auth`).
  ['spec-kit', /^((?:.*\/)?specs\/(\d{3,}-[^/]+|\d{8}-\d{6}-[^/]+))\//],
];

/** The SDD unit a note belongs to by its path alone (the generic folder rule needs its siblings: `buildSpecs`). */
export function sddUnit(rel: string): SddUnit | null {
  for (const [tool, re] of UNIT_DIRS) {
    const m = re.exec(rel);
    if (!m) continue;
    const groups = m.slice(2).filter((g) => g !== undefined);
    const archived = groups[0] === 'archive';
    return { tool, key: m[1]!, name: groups.at(-1)!, ...(archived ? { archived } : {}) };
  }
  const dir = rel.slice(0, Math.max(0, rel.lastIndexOf('/')));
  const file = baseName(rel);
  // BMAD v4 stories (docs/stories/1.2.story.md), v6/v7 (_bmad-output/…/story-x.md + story-x-plan.md, 1-2-x.md)
  if (/(^|\/)stories$/.test(dir) && /\.story\.md$/i.test(file))
    return { tool: 'bmad', key: rel.replace(/\.md$/i, ''), name: file.replace(/\.story\.md$/i, '') };
  if (/(^|\/)_bmad-output(\/|$)/.test(dir)) {
    const m = /^((?:story|bug|spike)-.+?)(?:-plan)?\.md$/i.exec(file) ?? /^(\d+-\d+-.+)\.md$/.exec(file);
    if (m) return { tool: 'bmad', key: `${dir}/${m[1]}`, name: m[1]! };
  }
  // Cursor plans saved to the workspace
  if (/(^|\/)\.cursor\/plans$/.test(dir) && /\.plan\.md$/i.test(file))
    return { tool: 'cursor', key: rel.replace(/\.md$/i, ''), name: file.replace(/\.plan\.md$/i, '') };
  return null;
}

/** Files that make a folder a spec unit next to `tasks.md`, and which one is the card (first found). */
const UNIT_PRIMARY = [
  'spec.md',
  'requirements.md',
  'bugfix.md',
  'proposal.md',
  'prd.md',
  'plan.md',
  'shape.md',
  'design.md',
  'brief.md',
  'tasks.md',
];
const primaryRank = (rel: string) => {
  const i = UNIT_PRIMARY.indexOf(baseName(rel).toLowerCase());
  return i < 0 ? UNIT_PRIMARY.length : i;
};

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
    /** An SDD unit's other files (its card's documents) and its folder / stem (`via: 'unit'`). */
    unitDocs?: GraphNode[];
    unitKey?: string;
  };
  const drafts: Draft[] = [];
  const others: { node: GraphNode; sourceId: string; rel: string; id?: string }[] = [];
  // Status columns found under each parent: an everyday folder name counts only beside another status.
  const columnsUnder = new Map<string, Set<SpecColumn>>();
  const folderOf = new Map<string, StatusFolder>();

  // 0. SDD units (`sddUnit`): their files make one card, never cards of their own.
  const units = new Map<string, { unit: SddUnit; sourceId: string; notes: GraphNode[] }>();
  const inDir = new Map<string, { sourceId: string; dir: string; notes: GraphNode[] }>();
  for (const n of nodes) {
    if (n.kind !== 'note' || !n.path) continue;
    const r = noteRel(n.id);
    if (!r) continue;
    const unit = sddUnit(r.rel);
    if (unit) {
      const k = `${r.sourceId}\0${unit.key}`;
      const u = units.get(k);
      if (u) u.notes.push(n);
      else units.set(k, { unit, sourceId: r.sourceId, notes: [n] });
      continue;
    }
    const dir = r.rel.slice(0, Math.max(0, r.rel.lastIndexOf('/')));
    const k = `${r.sourceId}\0${dir}`;
    const d = inDir.get(k);
    if (d) d.notes.push(n);
    else inDir.set(k, { sourceId: r.sourceId, dir, notes: [n] });
  }
  // Any tool's (or no tool's) layout: a folder with tasks.md beside a spec / requirements / proposal / plan / design.
  for (const { sourceId, dir, notes } of inDir.values()) {
    // Not the source's root, not a status folder, and not a folder whose notes are specs already (`id:` + `status:`):
    // those keep their own cards.
    if (!dir || statusFolder(`${dir}/x`) || notes.some((n) => n.fmId && n.status)) continue;
    const names = new Set(notes.map((n) => baseName(noteRel(n.id)!.rel).toLowerCase()));
    if (!names.has('tasks.md') || !UNIT_PRIMARY.some((f) => f !== 'tasks.md' && names.has(f))) continue;
    const name = dir.slice(dir.lastIndexOf('/') + 1);
    units.set(`${sourceId}\0${dir}`, { unit: { tool: 'generic', key: dir, name }, sourceId, notes });
  }
  const inUnit = new Set([...units.values()].flatMap((u) => u.notes.map((n) => n.id)));

  for (const n of nodes) {
    if (n.kind !== 'note' || !n.path || inUnit.has(n.id)) continue;
    const r = noteRel(n.id);
    const f = r && !SKIP.test(baseName(r.rel)) ? statusFolder(r.rel) : null;
    if (!r || !f) continue;
    folderOf.set(n.id, f);
    const k = `${r.sourceId}\0${f.parent}`;
    columnsUnder.set(k, new Set([...(columnsUnder.get(k) ?? []), f.column]));
  }
  for (const n of nodes) {
    if (n.kind !== 'note' || !n.path || inUnit.has(n.id)) continue;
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
  for (const u of units.values()) drafts.push(unitDraft(u.unit, u.sourceId, u.notes));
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
    const docs = d.unitDocs ?? ((key && docsOf.get(key)) || []);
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
    const nextTask = (
      notes.find((n) => n.nextTask && /(^|\/)tasks\.md$/i.test(n.path ?? '')) ?? notes.find((n) => n.nextTask)
    )?.nextTask;
    const questions = notes.reduce((sum, n) => sum + (n.questions ?? 0), 0);
    const figma = notes.find((n) => n.figma)?.figma;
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
    // Open questions in the spec: answer them before (or while) it's built.
    if (questions > 0) flags.push('questions');
    if (d.column === 'done' && tasks && tasks.done < tasks.total) flags.push('doneOpen');
    const project = opts.projectOf?.(d.sourceId);
    const commits = d.specId
      ? (commitsById.get(d.specId.toUpperCase()) ?? []).filter((c) => !project || c.projectId === project)
      : [];
    if (allTicked && editors.length > 0 && files.length === 0 && commits.length === 0 && !active) flags.push('noDiff');
    // Stable across moves between status folders: the ID, else the path with the status folder left out.
    const specKey = `${d.sourceId}:${
      d.unitKey
        ? d.unitKey
        : d.specId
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
      ...(d.tool ? { tool: d.tool } : {}),
      ...(d.folder ? { folder: d.folder } : {}),
    };
    return {
      ...rest,
      key: specKey,
      ...(bodyKey ? { bodyKey } : {}),
      commits,
      ...(tasks ? { tasks } : {}),
      ...(nextTask ? { nextTask } : {}),
      ...(questions ? { questions } : {}),
      ...(figma ? { figma } : {}),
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

/**
 * An SDD unit as a card. Column: in the tool's archive → Done; in a status folder → that; a status saying it's under
 * way or done → that (`**Status**: Draft` stays on Spec Kit specs after the work, so a draft-like status doesn't hold
 * back ticked tasks); else its checkboxes: none ticked → To do, some → Doing, all → Done.
 */
function unitDraft(unit: SddUnit, sourceId: string, notes: GraphNode[]) {
  // The unit's own files before its sub-folders' (OpenSpec's delta `specs/x/spec.md`, Spec Kit's `checklists/`).
  const depth = (n: GraphNode) => n.path!.split('/').length;
  const sorted = [...notes].sort(
    (a, b) =>
      depth(a) - depth(b) ||
      primaryRank(a.path!) - primaryRank(b.path!) ||
      Number(/-plan\.md$/i.test(a.path!)) - Number(/-plan\.md$/i.test(b.path!)) ||
      a.path!.localeCompare(b.path!),
  );
  const primary = sorted[0]!;
  const rel = noteRel(primary.id)!.rel;
  const written = sorted.find((n) => n.status || n.bodyStatus);
  const statusCol = columnOf(STATUS, written?.status ?? written?.bodyStatus);
  let done = 0;
  let total = 0;
  for (const n of notes) {
    done += n.tasks?.done ?? 0;
    total += n.tasks?.total ?? 0;
  }
  const folder = statusFolder(`${unit.key}/x`);
  const column: SpecColumn = unit.archived
    ? 'done'
    : folder && !folder.vague
      ? folder.column
      : statusCol === 'doing' || statusCol === 'done'
        ? statusCol
        : total && done === total
          ? 'done'
          : done > 0
            ? 'doing'
            : (statusCol ?? 'todo');
  const oneFile = unit.tool === 'bmad' || unit.tool === 'cursor';
  return {
    id: primary.id,
    node: primary,
    path: primary.path!,
    sourceId,
    rel,
    ...(primary.fmId?.trim() ? { specId: primary.fmId.trim() } : {}),
    title: oneFile || !unit.name ? primary.label : unit.name,
    column,
    via: 'unit' as const,
    tool: unit.tool,
    fmColumn: null,
    unitDocs: sorted.slice(1),
    unitKey: unit.key,
  };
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
    const m = /^\s*(?:[-*+]|\d+[.)])\s+\[[ ~-]\]\*?\s+(.+)$/.exec(line);
    if (m) out.push(m[1]!.trim());
    if (out.length >= max) break;
  }
  return out;
}

/** The `[NEEDS CLARIFICATION: …]` questions in a note's text (outside code), as written. */
export function openQuestions(text: string, max = 20): string[] {
  const out: string[] = [];
  let fence = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s{0,3}(`{3,}|~{3,})/.test(line)) fence = !fence;
    if (fence) continue;
    for (const m of line.matchAll(/\[NEEDS CLARIFICATION\b:?\s*([^\]]*)\]/gi)) {
      const q = m[1]!.trim() || line.replace(m[0], '').replace(/^[\s>*#-]+/, '').trim();
      if (q) out.push(q.slice(0, 200));
      if (out.length >= max) return out;
    }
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
