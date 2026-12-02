import type { EditorState } from '@codemirror/state';
import { frontmatterEnd } from './document';

// "Refine with AI": which text goes. A part is the selection, else the paragraph (or list run) around the cursor —
// the lines up to a blank line. The whole note is the body after the frontmatter (its properties never go).

export interface RefineRange {
  from: number;
  to: number;
  text: string;
}

export function partRange(state: EditorState): RefineRange | null {
  const r = state.selection.main;
  if (!r.empty) return { from: r.from, to: r.to, text: state.sliceDoc(r.from, r.to) };
  const doc = state.doc;
  const here = doc.lineAt(r.head);
  if (!here.text.trim()) return null;
  const start = Math.max(1, doc.lineAt(frontmatterEnd(state)).number);
  let a = here.number;
  let b = here.number;
  while (a > start && doc.line(a - 1).text.trim()) a--;
  while (b < doc.lines && doc.line(b + 1).text.trim()) b++;
  const from = doc.line(a).from;
  const to = doc.line(b).to;
  if (from < frontmatterEnd(state)) return null;
  return { from, to, text: state.sliceDoc(from, to) };
}

export function wholeRange(state: EditorState): RefineRange | null {
  const from = frontmatterEnd(state);
  const to = state.doc.length;
  const text = state.sliceDoc(from, to);
  return text.trim() ? { from, to, text } : null;
}
