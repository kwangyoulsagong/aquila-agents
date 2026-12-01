import type { NoteFsEntry, NoteFsMove } from '@/shared/api';
import { movedPath, within } from './tree';

/**
 * The explorer's own recent changes, kept until the note index catches up.
 *
 * `noteFsList` reads the index, which learns about files from the watcher a moment later. A list fetched in that
 * gap (the explorer refetches ~1 s after every change) still has the old names and lacks new notes, and used to
 * replace the tree: a rename flipped back to the old name for a second. Each fetched list is now passed through
 * the pending changes (all idempotent), and a change is dropped once the index shows it or it is old enough that
 * the index must have seen it.
 */
export type PendingOp =
  | { kind: 'move'; moves: readonly NoteFsMove[]; at: number }
  | { kind: 'add'; entry: NoteFsEntry; at: number }
  | { kind: 'remove'; rels: readonly string[]; at: number };

/** After this long the index has seen the change (or never will): stop overriding it. */
export const PENDING_MS = 15_000;

const gone = (rel: string, rels: readonly string[]) => rels.some((r) => r && within(rel, r));

/** `files` with every pending change applied, in order. */
export function applyPending(files: readonly NoteFsEntry[], ops: readonly PendingOp[]): NoteFsEntry[] {
  let out = [...files];
  for (const op of ops) {
    if (op.kind === 'move') out = out.map((f) => ({ ...f, rel: movedPath(f.rel, op.moves) }));
    else if (op.kind === 'remove') out = out.filter((f) => !gone(f.rel, op.rels));
    else if (!out.some((f) => f.rel === op.entry.rel)) out.push(op.entry);
  }
  return out;
}

/** Whether a fetched list already shows the change. */
export function reflected(files: readonly NoteFsEntry[], op: PendingOp): boolean {
  if (op.kind === 'add') return files.some((f) => f.rel === op.entry.rel);
  if (op.kind === 'remove') return !files.some((f) => gone(f.rel, op.rels));
  return !files.some((f) => op.moves.some((m) => within(f.rel, m.from)));
}

/** The changes a fetched list doesn't show yet (and that are recent enough to still matter). */
export function stillPending(
  files: readonly NoteFsEntry[],
  ops: readonly PendingOp[],
  now: number,
): PendingOp[] {
  return ops.filter((op) => now - op.at < PENDING_MS && !reflected(files, op));
}
