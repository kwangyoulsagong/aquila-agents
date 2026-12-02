import { describe, expect, it } from 'vitest';
import type { GraphSnapshot } from '../api/types';
import { mergeGraphParts } from './graphParts';

const index: GraphSnapshot = {
  nodes: [{ id: 'note:s:a.md', kind: 'note', label: 'a' }],
  edges: [],
  idGroups: [],
  version: 3,
};

describe('mergeGraphParts', () => {
  it('adds app nodes once and keeps only edges whose ends exist', () => {
    const g = mergeGraphParts(
      index,
      {
        nodes: [
          { id: 'note:s:a.md', kind: 'note', label: 'dup' },
          { id: 'session:claude:1', kind: 'session', label: 's' },
        ],
        edges: [
          { id: 'e1', source: 'note:s:a.md', target: 'session:claude:1', kind: 'action', strength: 1, reasons: [] },
          { id: 'e2', source: 'session:claude:1', target: 'file:gone', kind: 'action', strength: 1, reasons: [] },
        ],
      },
      9,
    );
    expect(g.nodes.map((n) => n.label)).toEqual(['a', 's']);
    expect(g.edges.map((e) => e.id)).toEqual(['e1']);
    expect(g.version).toBe(9);
  });
  it('without an app part, the index as is (new version)', () => {
    const g = mergeGraphParts(index, { nodes: [], edges: [] }, 4);
    expect(g.nodes).toBe(index.nodes);
    expect(g.version).toBe(4);
  });
});
