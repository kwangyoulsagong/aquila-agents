import { describe, expect, it } from 'vitest';
import type { GraphNode } from '@/shared/api';
import { attentionChips, attentionRows } from './attention';
import type { LensId } from './lenses';

const hits = (o: Partial<Record<LensId, string[]>>): Record<LensId, Set<string>> =>
  Object.fromEntries(
    (['live', 'orphans', 'todos', 'recent', 'untouched', 'noWork', 'idIssues'] as LensId[]).map((k) => [
      k,
      new Set(o[k] ?? []),
    ]),
  ) as Record<LensId, Set<string>>;

describe('attentionChips', () => {
  it('keeps only questions with answers, most urgent first, without sessions', () => {
    expect(
      attentionChips(hits({ orphans: ['a'], untouched: ['b', 'c'], live: ['s'], todos: ['d'] })),
    ).toEqual([
      { id: 'untouched', count: 2 },
      { id: 'todos', count: 1 },
      { id: 'orphans', count: 1 },
    ]);
  });
  it('is empty when there is nothing to fix', () => {
    expect(attentionChips(hits({ live: ['s'], recent: ['s'] }))).toEqual([]);
  });
});

describe('attentionRows', () => {
  const n = (id: string, mtime: number): GraphNode => ({ id, kind: 'note', label: id, mtime });
  const byId = new Map([n('old', 1), n('new', 9), n('mid', 5)].map((x) => [x.id, x]));
  it('lists newest first and counts the rest', () => {
    const r = attentionRows(new Set(['old', 'new', 'mid', 'gone']), byId, 2);
    expect(r.rows.map((x) => x.id)).toEqual(['new', 'mid']);
    expect(r.more).toBe(1);
  });
});
