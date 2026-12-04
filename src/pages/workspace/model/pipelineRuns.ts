import type { SessionStatus } from '@/shared/api';

/**
 * Parallel pipeline (spec board): each picked spec runs in its own worktree + Claude tab, at most MAX_PARALLEL at a
 * time; the rest wait and start as soon as one finishes. Pure parts here, the hook in WorkspacePage.
 */
export const MAX_PARALLEL = 4;

export type RunState = 'queued' | 'starting' | 'running' | 'done' | 'failed';

export interface PipelineRun {
  /** The spec's board key (`<sourceId>:<ID or folder>`). */
  key: string;
  branch: string;
  prompt: string;
  projectId: string;
  state: RunState;
  tabId?: string;
  /** Its session was seen working: an idle / done status after that means the turn ended. */
  seenWorking?: boolean;
  /** The worktree folder its tab runs in (removed when the tab closes, if clean). */
  worktreePath?: string;
  /** Its worktree was dealt with after the tab closed (removed, or kept because it had changes). */
  cleaned?: boolean;
}

/** What the board shows on a card while its run is on. */
export interface RunView {
  state: RunState;
  tabId?: string;
  status?: SessionStatus;
}

/** A short, stable tag from a spec key (FNV-1a, base 36): keeps two specs with the same name on different branches. */
export function shortHash(key: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36).slice(0, 6);
}

/** `spec/001-login`: a branch name from the spec's ID or name (git-safe, short); its key's hash when nothing is left. */
export function branchFor(label: string, key = label): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 48)
    .replace(/[-.]+$/, '');
  return `spec/${slug || shortHash(key)}`;
}

/**
 * Branches for a batch, none shared with each other or with the runs still on (two specs named alike, a Korean-only
 * title): a clash gets the spec key's hash. Re-running the same spec keeps its branch (its worktree is reused).
 */
export function uniqueBranches(
  items: readonly { key: string; label: string }[],
  runs: readonly PipelineRun[],
): string[] {
  const taken = new Map(
    runs.filter((r) => r.state !== 'done' && r.state !== 'failed').map((r) => [r.branch, r.key] as const),
  );
  return items.map(({ key, label }) => {
    let branch = branchFor(label, key);
    const owner = taken.get(branch);
    if (owner !== undefined && owner !== key) branch = `${branch}-${shortHash(key)}`;
    taken.set(branch, key);
    return branch;
  });
}

/**
 * `abs` relative to the project folder (`~/code/app` or absolute), for a prompt that runs in a worktree of it — the
 * same path there. Null when the file isn't inside the project (a notes folder elsewhere).
 */
export function repoRelative(projectPath: string, abs: string): string | null {
  const root = projectPath.replace(/\/+$/, '');
  const tail = root.startsWith('~') ? root.slice(1) : root;
  const at = root.startsWith('~') ? abs.indexOf(`${tail}/`) : abs.startsWith(`${tail}/`) ? 0 : -1;
  // `~/x` matches only right after the home folder: `/Users/me/x/…`, not `/Users/me/old/x/…`.
  if (at < 0 || (root.startsWith('~') && abs.slice(0, at).split('/').filter(Boolean).length !== 2)) return null;
  return abs.slice(at + tail.length + 1);
}

/** New runs for `items`, skipping specs already queued or running. */
export function enqueue(
  runs: readonly PipelineRun[],
  items: readonly Omit<PipelineRun, 'state'>[],
): PipelineRun[] {
  const live = new Set(runs.filter((r) => r.state !== 'done' && r.state !== 'failed').map((r) => r.key));
  const kept = runs.filter((r) => !items.some((i) => i.key === r.key) || live.has(r.key));
  return [...kept, ...items.filter((i) => !live.has(i.key)).map((i) => ({ ...i, state: 'queued' as const }))];
}

/** Runs whose tab is gone but whose worktree wasn't dealt with yet: remove it if it's clean. */
export function toClean(runs: readonly PipelineRun[], openTabs: ReadonlySet<string>): PipelineRun[] {
  return runs.filter(
    (r) => r.worktreePath && !r.cleaned && r.tabId && (r.state === 'done' || r.state === 'failed') && !openTabs.has(r.tabId),
  );
}

/** The queued runs to start now so that at most MAX_PARALLEL are starting or running. */
export function toStart(runs: readonly PipelineRun[], max = MAX_PARALLEL): PipelineRun[] {
  const active = runs.filter((r) => r.state === 'starting' || r.state === 'running').length;
  return runs.filter((r) => r.state === 'queued').slice(0, Math.max(0, max - active));
}

/**
 * Follows the running runs' sessions: working / waiting marks it seen; after that, done / idle / stopped means the
 * turn ended (done). Error means failed; a closed or exited tab ends it (done if it had worked, else failed). Same
 * array when nothing changed.
 */
export function advance(
  runs: readonly PipelineRun[],
  sessions: readonly { id: string; status: SessionStatus; exited?: boolean; worktree?: { path: string } }[],
): readonly PipelineRun[] {
  let changed = false;
  const next = runs.map((r) => {
    if (r.state !== 'running' || !r.tabId) return r;
    const s = sessions.find((x) => x.id === r.tabId);
    let out: PipelineRun = r;
    if (s?.worktree?.path && !r.worktreePath) out = { ...out, worktreePath: s.worktree.path };
    // Closed, or exited, before it ever worked: abandoned, not finished. An error is a failure even if it exited.
    if (s?.status === 'error') out = { ...out, state: 'failed' };
    else if (!s || s.exited) out = { ...out, state: r.seenWorking ? 'done' : 'failed' };
    else if (s.status === 'working' || s.status === 'waiting')
      out = r.seenWorking ? out : { ...out, seenWorking: true };
    else if (r.seenWorking && (s.status === 'done' || s.status === 'idle' || s.status === 'stopped'))
      out = { ...out, state: 'done' };
    if (out !== r) changed = true;
    return out;
  });
  return changed ? next : runs;
}
