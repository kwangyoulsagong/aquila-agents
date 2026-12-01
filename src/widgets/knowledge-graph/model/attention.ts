import type { GraphNode } from '@/shared/api';
import type { LensId } from './lenses';

/**
 * "To check" on This week: the questions worth acting on, most urgent first — the ones tools that people keep using
 * put on their first screen (a ranked "needs you" list, coverage gaps), instead of a picture of everything.
 *   untouched  a session worked on the note after its last edit: the spec may be behind the code
 *   noWork     a requirement ID nobody has worked on
 *   idIssues   duplicate or undefined IDs
 *   todos      open to-dos
 *   orphans    notes linked to nothing
 * Sessions (live / recent) are left out: the tab bar's dots and "To review" already say who needs you.
 */
export const ATTENTION: readonly LensId[] = ['untouched', 'noWork', 'idIssues', 'todos', 'orphans'];

/** The questions with answers right now, in order, with how many. */
export function attentionChips(
  hits: Readonly<Record<LensId, ReadonlySet<string>>>,
): { id: LensId; count: number }[] {
  return ATTENTION.flatMap((id) => (hits[id]?.size ? [{ id, count: hits[id].size }] : []));
}

/** A question's answers as rows: newest first, so what moved lately is on top. */
export function attentionRows(
  ids: ReadonlySet<string>,
  byId: ReadonlyMap<string, GraphNode>,
  max = 50,
): { rows: GraphNode[]; more: number } {
  const all = [...ids].flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []));
  all.sort((a, b) => (b.mtime ?? 0) - (a.mtime ?? 0) || a.label.localeCompare(b.label));
  return { rows: all.slice(0, max), more: Math.max(0, all.length - max) };
}
