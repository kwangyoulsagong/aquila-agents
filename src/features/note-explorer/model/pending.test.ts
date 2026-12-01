import { describe, expect, it } from 'vitest';
import type { NoteFsEntry } from '@/shared/api';
import { applyPending, PENDING_MS, stillPending, type PendingOp } from './pending';

const f = (rel: string): NoteFsEntry => ({ rel, title: rel, mtime: 1 });
const rels = (files: NoteFsEntry[]) => files.map((x) => x.rel);

describe('pending explorer changes over a stale index list', () => {
  const stale = [f('specs/FE-REQ-029.md'), f('specs/FE-REQ-030.md')];
  const ops: PendingOp[] = [
    { kind: 'add', entry: f('specs/FE-REQ-031.md'), at: 0 },
    { kind: 'move', moves: [{ from: 'specs/FE-REQ-030.md', to: 'specs/FE-REQ-030 login.md' }], at: 0 },
  ];

  it('keeps a rename and a new note when the index has not caught up', () => {
    expect(rels(applyPending(stale, ops))).toEqual([
      'specs/FE-REQ-029.md',
      'specs/FE-REQ-030 login.md',
      'specs/FE-REQ-031.md',
    ]);
    expect(stillPending(stale, ops, 1000)).toHaveLength(2);
  });

  it('is a no-op on a list that already has the changes, and drops them', () => {
    const fresh = [f('specs/FE-REQ-029.md'), f('specs/FE-REQ-030 login.md'), f('specs/FE-REQ-031.md')];
    expect(rels(applyPending(fresh, ops))).toEqual(rels(fresh));
    expect(stillPending(fresh, ops, 1000)).toEqual([]);
  });

  it('moves whole folders and removes trashed ones', () => {
    const list = [f('a/x.md'), f('a/b/y.md'), f('c.md')];
    const out = applyPending(list, [
      { kind: 'move', moves: [{ from: 'a', to: 'z/a' }], at: 0 },
      { kind: 'remove', rels: ['c.md'], at: 0 },
    ]);
    expect(rels(out)).toEqual(['z/a/x.md', 'z/a/b/y.md']);
  });

  it('gives up on a change once it is old enough', () => {
    expect(stillPending(stale, ops, PENDING_MS + 1)).toEqual([]);
  });
});
