import type { GraphNode } from '@/shared/api';

/** Where a new note goes from the Map: a source, the folder in it, and the source's root (to open the file). */
export interface NoteFolder {
  sourceId: string;
  /** Inside the source, `/`-separated; `''` = its top. */
  folder: string;
  /** Absolute folder of the source (from a member's path minus its relative path). */
  root: string;
}

/** `note:<sourceId>:<rel>` → rel. */
const relOf = (n: GraphNode): string | null => {
  if (n.kind !== 'note' || !n.sourceId) return null;
  const prefix = `note:${n.sourceId}:`;
  return n.id.startsWith(prefix) ? n.id.slice(prefix.length) : null;
};

const dirOf = (rel: string) => (rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '');

/** The deepest folder two paths share (`a/b`, `a/c` → `a`). */
function shared(a: string, b: string): string {
  const x = a ? a.split('/') : [];
  const y = b ? b.split('/') : [];
  const out: string[] = [];
  for (let i = 0; i < Math.min(x.length, y.length) && x[i] === y[i]; i++) out.push(x[i]!);
  return out.join('/');
}

/**
 * The folder a group of Map members stands for: the deepest folder all of its notes share, when they are all in one
 * source (a "specs" bubble → `specs`, its "in-progress" bubble → `specs/in-progress`). Null when there's no note or
 * they span sources (a kind, a merged group across repos) — there is no single place to put a new one.
 */
export function noteFolder(nodes: Iterable<GraphNode | undefined>): NoteFolder | null {
  let sourceId: string | null = null;
  let folder: string | null = null;
  let root = '';
  for (const n of nodes) {
    if (!n) continue;
    const rel = relOf(n);
    if (rel === null) continue;
    if (sourceId !== null && n.sourceId !== sourceId) return null;
    if (sourceId === null) {
      sourceId = n.sourceId!;
      if (n.path && n.path.length > rel.length) root = n.path.slice(0, n.path.length - rel.length - 1);
    }
    folder = folder === null ? dirOf(rel) : shared(folder, dirOf(rel));
  }
  return sourceId !== null && folder !== null && root ? { sourceId, folder, root } : null;
}

/** The new note's absolute path (`root` + `rel`, either separator in `root`). */
export function notePath(root: string, rel: string): string {
  const sep = root.includes('\\') && !root.includes('/') ? '\\' : '/';
  return `${root}${sep}${rel.split('/').join(sep)}`;
}
