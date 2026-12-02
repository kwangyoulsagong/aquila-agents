import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { isBlankNote, templateChange, withoutFrontmatter } from './template';

const state = (doc: string, at = doc.length) => EditorState.create({ doc, selection: { anchor: at } });
const apply = (s: EditorState, tpl: string) => s.update({ changes: templateChange(s, tpl) }).state.doc.toString();

describe('templates in the editor', () => {
  it('drops the frontmatter of a template', () => {
    expect(withoutFrontmatter('---\nid: X\n---\n\n## A\n')).toBe('## A\n');
    expect(withoutFrontmatter('## A\n')).toBe('## A\n');
  });

  it('knows a note with nothing written yet', () => {
    expect(isBlankNote(state(''))).toBe(true);
    expect(isBlankNote(state('# Title\n'))).toBe(true);
    expect(isBlankNote(state('---\nid: A\n---\n# T\n'))).toBe(true);
    expect(isBlankNote(state('# T\n\nsome text'))).toBe(false);
  });

  it('a blank note becomes the template, keeping its own frontmatter when the template has none', () => {
    expect(apply(state('# Old\n'), '# New\n\n## Goal\n')).toBe('# New\n\n## Goal\n');
    expect(apply(state('---\nid: A\n---\n'), '# T\n')).toBe('---\nid: A\n---\n\n# T\n');
    expect(apply(state('---\nid: A\n---\n'), '---\nid: B\n---\n# T\n')).toBe('---\nid: B\n---\n# T\n');
  });

  it('otherwise goes in below the cursor line', () => {
    const doc = '# T\n\nfirst\nsecond';
    expect(apply(state(doc, doc.indexOf('first') + 2), '---\nx: 1\n---\n## Check\n- [ ] a\n')).toBe(
      '# T\n\nfirst\n\n## Check\n- [ ] a\n\nsecond',
    );
  });
});
