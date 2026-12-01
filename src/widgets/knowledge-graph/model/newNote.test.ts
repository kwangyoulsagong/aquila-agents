import { describe, expect, it } from 'vitest';
import type { GraphNode } from '@/shared/api';
import { noteFolder, notePath } from './newNote';

const note = (sourceId: string, rel: string, root = '/Users/me/repo'): GraphNode => ({
  id: `note:${sourceId}:${rel}`,
  kind: 'note',
  label: rel,
  sourceId,
  path: `${root}/${rel}`,
});

describe('noteFolder', () => {
  it('finds the folder a bubble stands for', () => {
    expect(noteFolder([note('p', 'specs/a.md'), note('p', 'specs/done/b.md')])).toEqual({
      sourceId: 'p',
      folder: 'specs',
      root: '/Users/me/repo',
    });
    expect(noteFolder([note('p', 'specs/in-progress/FE-REQ-030.md')])?.folder).toBe('specs/in-progress');
  });

  it('is the top of the source when the notes share nothing deeper', () => {
    expect(noteFolder([note('p', 'README.md'), note('p', 'docs/x.md')])?.folder).toBe('');
  });

  it('ignores sessions, code and other nodes', () => {
    const session: GraphNode = { id: 'session:1', kind: 'session', label: 's' };
    expect(noteFolder([session, note('p', 'specs/a.md')])?.folder).toBe('specs');
    expect(noteFolder([session])).toBeNull();
  });

  it('has no single folder across sources', () => {
    expect(noteFolder([note('p', 'specs/a.md'), note('q', 'specs/b.md', '/Users/me/other')])).toBeNull();
  });
});

describe('notePath', () => {
  it('joins the source root and the new note', () => {
    expect(notePath('/Users/me/repo', 'specs/FE-REQ-031.md')).toBe('/Users/me/repo/specs/FE-REQ-031.md');
  });
});
