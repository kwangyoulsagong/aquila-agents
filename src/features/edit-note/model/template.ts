import type { EditorState } from '@codemirror/state';
import { frontmatterEnd } from './document';

// Putting a template into the open note. A note with nothing written yet (empty, or only its title) becomes the
// template; otherwise the template's body (without its frontmatter: the note keeps its own) goes in below the
// cursor's line, set apart by blank lines.

/** The template's text without a leading `---` frontmatter block. */
export function withoutFrontmatter(text: string): string {
  const m = /^---\n[\s\S]*?\n(?:---|\.\.\.)\n?/.exec(text);
  return m ? text.slice(m[0].length).replace(/^\n+/, '') : text;
}

/** Nothing written yet: no text after the frontmatter but, at most, a `# title` line. */
export function isBlankNote(state: EditorState): boolean {
  const body = state.sliceDoc(frontmatterEnd(state)).trim();
  return !body || /^#\s[^\n]*$/.test(body);
}

/** The change that puts `template` into the note. */
export function templateChange(state: EditorState, template: string): { from: number; to: number; insert: string } {
  if (isBlankNote(state)) {
    const fm = frontmatterEnd(state);
    // The note's own frontmatter stays when the template has none.
    const keep = fm && !/^---\n/.test(template) ? `${state.sliceDoc(0, fm)}\n\n` : '';
    return { from: 0, to: state.doc.length, insert: keep + template };
  }
  const body = withoutFrontmatter(template).replace(/\s+$/, '');
  const line = state.doc.lineAt(Math.max(state.selection.main.head, frontmatterEnd(state)));
  const before = line.text.trim() ? '\n\n' : '\n';
  return { from: line.to, to: line.to, insert: `${before}${body}\n` };
}
