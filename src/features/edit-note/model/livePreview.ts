import { syntaxTree } from '@codemirror/language';
import {
  RangeSetBuilder,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
  type Range,
  type SelectionRange,
} from '@codemirror/state';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';
import type { SyntaxNode, SyntaxNodeRef } from '@lezer/common';
import { aligns, cells, isDelimiter, pipes } from './tables';
import { calloutKind, codeLanguage, docLookField, frontmatterEnd, titleLine } from './document';
import { isReading } from './readingMode';
import { MermaidWidget } from './mermaid';

export { frontmatterEnd };

// Live preview: Markdown shows rendered (headings, emphasis, links, checkboxes, callouts, tables) — and stays
// rendered while you type, like a document editor:
//   - block marks (`# `, `- `, `1. `, `> `, `[ ]`, `[!NOTE]`) never turn back into raw text on the cursor line; the
//     cursor skips them (atomic ranges), so typing lands in the text and Backspace at the start of a heading or list
//     item removes the mark as a whole (it becomes a paragraph);
//   - inline marks (`**`, `*`, `~~`, `` ` ``, link and `[[ ]]` brackets) show only while the cursor is inside that span;
//   - code fences, horizontal rules and tables still show their raw text on the cursor line (edited as text).
// Only decorations — the document is never rewritten, so what is saved is exactly what was typed. Classes are
// `cm-md-*`, styled in components.css (`.c-editor`).

/** The mouse button is down in the text (a click or a drag under way): nothing turns raw until it's let go. */
const setPointerHeld = StateEffect.define<boolean>();
const pointerHeld = StateField.define<boolean>({
  create: () => false,
  update: (held, tr) => tr.effects.reduce((h, e) => (e.is(setPointerHeld) ? e.value : h), held),
});

/**
 * Where the text is being edited: the cursors, not a selection. Selecting (a drag, ⇧-arrows, a double-click) keeps
 * the document rendered — the Markdown marks show only once a cursor sits in them. None while the mouse is held
 * (a drag would otherwise unfold the line it started on) or in reading mode (T82).
 */
export function editingRanges(state: EditorState): readonly SelectionRange[] {
  if (isReading(state) || state.field(pointerHeld, false)) return [];
  return state.selection.ranges.filter((r) => r.empty);
}

/** Line numbers a cursor is on: these show raw text (fences, rules). None in reading mode: everything renders. */
export function activeLines(state: EditorState): Set<number> {
  const out = new Set<number>();
  for (const r of editingRanges(state)) {
    const a = state.doc.lineAt(r.from).number;
    const b = state.doc.lineAt(r.to).number;
    for (let n = a; n <= b; n++) out.add(n);
  }
  return out;
}

const hide = Decoration.replace({});
const mark = (cls: string) => Decoration.mark({ class: cls });
const line = (cls: string) => Decoration.line({ class: cls });

class CheckboxWidget extends WidgetType {
  constructor(readonly checked: boolean) {
    super();
  }
  eq(other: CheckboxWidget) {
    return other.checked === this.checked;
  }
  toDOM() {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'cm-md-checkbox';
    box.checked = this.checked;
    box.tabIndex = -1;
    return box;
  }
  ignoreEvent() {
    return false;
  }
}

const CALLOUT_ICON = { note: 'i', tip: '✓', important: '!', warning: '!', caution: '×' } as const;

/** `[!NOTE]` → an icon and the kind as written (`[!info]` reads "info", coloured as a note). */
class CalloutWidget extends WidgetType {
  constructor(readonly kind: string) {
    super();
  }
  eq(other: CalloutWidget) {
    return other.kind === this.kind;
  }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'cm-md-callout-kind';
    const kind = calloutKind(this.kind);
    s.dataset.callout = kind;
    const icon = document.createElement('span');
    icon.className = 'cm-md-callout-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = CALLOUT_ICON[kind];
    s.append(icon, this.kind);
    return s;
  }
}

/** A `-` / `*` / `+` list mark off the cursor line: a bullet, its shape by nesting depth. */
class BulletWidget extends WidgetType {
  constructor(readonly depth: number) {
    super();
  }
  eq(other: BulletWidget) {
    return other.depth === this.depth;
  }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'cm-md-bullet';
    s.dataset.depth = String(this.depth % 3);
    s.setAttribute('aria-hidden', 'true');
    return s;
  }
}

const FENCE = /^\s*(`{3,}|~{3,})\s*$/;

/** The text of the fenced code block at `pos`, without its fences (what the copy button copies). */
export function fencedBody(state: EditorState, pos: number): string {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, 1);
  while (node && node.name !== 'FencedCode') node = node.parent;
  if (!node) return '';
  const first = state.doc.lineAt(node.from).number;
  const last = state.doc.lineAt(node.to);
  const end = last.number > first && FENCE.test(last.text) ? last.number - 1 : last.number;
  if (end <= first) return '';
  return state.doc.sliceString(state.doc.line(first + 1).from, state.doc.line(end).to);
}

/** A code fence line (```ts) off the cursor: the language and a copy button across the top of the card. */
class CodeHeadWidget extends WidgetType {
  constructor(
    readonly lang: string,
    readonly copyLabel: string,
    readonly copiedLabel: string,
  ) {
    super();
  }
  eq(other: CodeHeadWidget) {
    return other.lang === this.lang && other.copyLabel === this.copyLabel && other.copiedLabel === this.copiedLabel;
  }
  toDOM(view: EditorView) {
    const head = document.createElement('span');
    head.className = 'cm-md-codehead';
    const lang = document.createElement('span');
    lang.className = 'cm-md-codelang';
    lang.textContent = this.lang;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'cm-md-codecopy';
    copy.tabIndex = -1;
    copy.textContent = this.copyLabel;
    copy.onmousedown = (e) => e.preventDefault();
    copy.onclick = (e) => {
      e.preventDefault();
      const text = fencedBody(view.state, view.posAtDOM(head));
      void navigator.clipboard?.writeText(text).then(() => {
        copy.dataset.copied = 'true';
        copy.textContent = this.copiedLabel;
        setTimeout(() => {
          delete copy.dataset.copied;
          copy.textContent = this.copyLabel;
        }, 1200);
      });
    };
    head.append(lang, copy);
    return head;
  }
  /** The button handles its own clicks; a click elsewhere on the header puts the cursor on the fence. */
  ignoreEvent(e: Event) {
    return e.target instanceof Element && !!e.target.closest('.cm-md-codecopy');
  }
}

class ImageWidget extends WidgetType {
  constructor(
    readonly src: string,
    readonly alt: string,
  ) {
    super();
  }
  eq(other: ImageWidget) {
    return other.src === this.src && other.alt === this.alt;
  }
  toDOM(view: EditorView) {
    const img = document.createElement('img');
    img.className = 'cm-md-img';
    img.alt = this.alt;
    img.draggable = false;
    if (!isSvgSrc(this.src)) {
      img.src = this.src;
      // A missing file shows its Markdown instead of a broken image.
      img.onerror = () => img.replaceWith(document.createTextNode(`![${this.alt}]`));
      return img;
    }
    // An SVG may move (a picture of how something works). With motion off it is served still (main strips its
    // animations); otherwise it plays its few runs and ↻ plays it again (a fresh URL restarts its timeline).
    const wrap = document.createElement('span');
    wrap.className = 'cm-md-motion';
    img.onerror = () => wrap.replaceWith(document.createTextNode(`![${this.alt}]`));
    if (motionOff()) {
      img.src = `${this.src}?still`;
      wrap.append(img);
      return wrap;
    }
    img.src = this.src;
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'cm-md-replay';
    replay.tabIndex = -1;
    replay.textContent = '↻';
    const label = view.state.field(docLookField, false)?.replay ?? '';
    replay.title = label;
    replay.setAttribute('aria-label', label);
    let run = 0;
    replay.onmousedown = (e) => e.preventDefault();
    replay.onclick = (e) => {
      e.preventDefault();
      img.src = `${this.src}?run=${++run}`;
    };
    wrap.append(img, replay);
    return wrap;
  }
  /** The replay button handles its own clicks. */
  ignoreEvent(e: Event) {
    return e.target instanceof Element && !!e.target.closest('.cm-md-replay');
  }
}

/** An image URL whose file is an SVG (the only kind that can move by itself here). */
export function isSvgSrc(src: string): boolean {
  if (/^data:image\/svg\+xml/i.test(src)) return false; // no file to serve still: shown as is
  try {
    return /\.svg$/i.test(decodeURIComponent(src.split(/[?#]/)[0]!));
  } catch {
    return false;
  }
}

/** Reduced motion or the power saver (App sets `data-power`): moving pictures stay still. */
const motionOff = () =>
  document.documentElement.dataset.power === 'saver' ||
  (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

const CALLOUT = /^(\s*>\s*)\[!([A-Za-z-]+)\][+-]?/;

/** Whether a cursor is in `from..to` (an inline span shows its marks then). Never in reading mode. */
export function touches(state: EditorState, from: number, to: number): boolean {
  return editingRanges(state).some((r) => r.from <= to && r.to >= from);
}

/** A ```mermaid block's source, or null for any other code. */
function mermaidSource(state: EditorState, node: SyntaxNodeRef): string | null {
  if (node.name !== 'FencedCode') return null;
  const info = node.node.getChild('CodeInfo');
  if (!info || state.doc.sliceString(info.from, info.to).trim().toLowerCase() !== 'mermaid') return null;
  const first = state.doc.lineAt(node.from);
  const last = state.doc.lineAt(node.to);
  if (last.number <= first.number + 1) return null;
  const closed = FENCE.test(last.text);
  return state.doc.sliceString(state.doc.line(first.number + 1).from, closed ? last.from - 1 : last.to);
}

/** A diagram shows as its drawing unless a cursor is in the block (or a selection inside it): then it's code. */
function diagramShown(state: EditorState, from: number, to: number): boolean {
  if (isReading(state)) return true;
  const first = state.doc.lineAt(from);
  const last = state.doc.lineAt(to);
  return !state.selection.ranges.some((r) =>
    r.empty ? r.to >= first.from && r.from <= last.to : r.from >= first.from && r.to <= last.to,
  );
}

/** A click's question: was this span showing its marks (a cursor in it) — whatever the mouse is doing now. */
function cursorIn(state: EditorState, from: number, to: number): boolean {
  return !isReading(state) && state.selection.ranges.some((r) => r.empty && r.from <= to && r.to >= from);
}

function inlineDecorations(
  view: EditorView,
  opts: LivePreviewOptions,
): { deco: DecorationSet; atomic: DecorationSet } {
  const { state } = view;
  const active = activeLines(state);
  const fm = frontmatterEnd(state);
  const out: Range<Decoration>[] = [];
  /** Hidden block marks: the cursor steps over them. */
  const atoms: Range<Decoration>[] = [];
  const block = (d: Range<Decoration>) => {
    out.push(d);
    atoms.push(d);
  };
  const isActive = (pos: number) => active.has(state.doc.lineAt(pos).number);
  const inSpan = (from: number, to: number) => touches(state, from, to);
  const lineDeco = (pos: number, cls: string, attributes?: Record<string, string>) =>
    out.push(
      (attributes ? Decoration.line({ class: cls, attributes }) : line(cls)).range(
        state.doc.lineAt(pos).from,
      ),
    );
  const reading = isReading(state);
  const look = state.field(docLookField, false);
  const title = titleLine(state);
  const code: [number, number][] = [];

  if (fm)
    for (let n = 1; n <= state.doc.lineAt(fm).number; n++)
      lineDeco(state.doc.line(n).from, 'cm-md-frontmatter');
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter: (node: SyntaxNodeRef) => {
        if (node.from < fm && node.name !== 'Document') return false;
        const name = node.name;
        const h = /^(?:ATXHeading|SetextHeading)(\d)$/.exec(name);
        if (h) {
          const n = state.doc.lineAt(node.from).number;
          lineDeco(node.from, `cm-md-h cm-md-h${h[1]}${n === title ? ' cm-md-title' : ''}`);
          return;
        }
        switch (name) {
          case 'HeaderMark': {
            const parent = node.node.parent?.name ?? '';
            if (parent.startsWith('ATX')) {
              // `## ` → hide the marks and the space after them (closing `##` too).
              const end = Math.min(node.to + 1, state.doc.lineAt(node.from).to);
              block(hide.range(node.from, state.doc.sliceString(node.to, end) === ' ' ? end : node.to));
            } else if (!isActive(node.from)) out.push(hide.range(node.from, node.to)); // setext `===`: a line of its own
            return;
          }
          case 'Emphasis':
            out.push(mark('cm-md-em').range(node.from, node.to));
            return;
          case 'StrongEmphasis':
            out.push(mark('cm-md-strong').range(node.from, node.to));
            return;
          case 'Strikethrough':
            out.push(mark('cm-md-strike').range(node.from, node.to));
            return;
          case 'InlineCode':
            out.push(mark('cm-md-code').range(node.from, node.to));
            return;
          case 'EmphasisMark':
          case 'StrikethroughMark': {
            const span = node.node.parent;
            if (!span || !inSpan(span.from, span.to)) out.push(hide.range(node.from, node.to));
            return;
          }
          case 'CodeMark': {
            const span = node.node.parent;
            if (span?.name === 'InlineCode' && !inSpan(span.from, span.to)) out.push(hide.range(node.from, node.to));
            return;
          }
          case 'Link': {
            const url = node.node.getChild('URL');
            const href = url ? state.doc.sliceString(url.from, url.to).replace(/^<|>$/g, '') : '';
            out.push(
              Decoration.mark({ class: 'cm-md-link', attributes: href ? { 'data-url': href } : {} }).range(
                node.from,
                node.to,
              ),
            );
            if (inSpan(node.from, node.to)) return false;
            const marks = node.node.getChildren('LinkMark');
            // `[text](url)`: hide `[`, and everything from `]` on.
            if (marks.length >= 2 && state.doc.sliceString(marks[0]!.from, marks[0]!.to) === '[') {
              out.push(hide.range(marks[0]!.from, marks[0]!.to));
              out.push(hide.range(marks[1]!.from, node.to));
            }
            return false;
          }
          case 'Image': {
            const url = node.node.getChild('URL');
            const marks = node.node.getChildren('LinkMark');
            const src =
              url && !inSpan(node.from, node.to) ? opts.imageSrc(state.doc.sliceString(url.from, url.to)) : null;
            if (src && marks.length >= 2) {
              const alt = state.doc.sliceString(marks[0]!.to, marks[1]!.from);
              out.push(Decoration.replace({ widget: new ImageWidget(src, alt) }).range(node.from, node.to));
            } else out.push(mark('cm-md-image').range(node.from, node.to));
            return false;
          }
          case 'URL':
            out.push(mark('cm-md-url').range(node.from, node.to));
            return;
          case 'TaskMarker': {
            const checked = /x/i.test(state.doc.sliceString(node.from, node.to));
            block(Decoration.replace({ widget: new CheckboxWidget(checked) }).range(node.from, node.to));
            if (checked) {
              const l = state.doc.lineAt(node.from);
              if (node.to < l.to) out.push(mark('cm-md-done').range(node.to, l.to));
            }
            return;
          }
          case 'ListMark': {
            const item = node.node.parent;
            const list = item?.parent?.name;
            if (list === 'BulletList') {
              if (item?.getChild('Task')) {
                // `- [ ] x`: the checkbox stands in for the bullet.
                const l = state.doc.lineAt(node.from);
                const end =
                  state.doc.sliceString(node.to, node.to + 1) === ' ' && node.to < l.to
                    ? node.to + 1
                    : node.to;
                block(hide.range(node.from, end));
                return;
              }
              let depth = 0;
              for (let p = item?.parent?.parent; p; p = p.parent)
                if (p.name === 'BulletList' || p.name === 'OrderedList') depth++;
              block(Decoration.replace({ widget: new BulletWidget(depth) }).range(node.from, node.to));
              return;
            }
            out.push(
              mark(list === 'OrderedList' ? 'cm-md-listmark cm-md-ordered' : 'cm-md-listmark').range(
                node.from,
                node.to,
              ),
            );
            return;
          }
          case 'Blockquote': {
            const first = state.doc.lineAt(node.from);
            const lastN = state.doc.lineAt(node.to).number;
            const callout = CALLOUT.exec(first.text);
            const kind = callout ? { 'data-callout': calloutKind(callout[2]!) } : undefined;
            const base = callout ? 'cm-md-callout' : 'cm-md-quote';
            // The lines on screen, plus the first and last (they round the card's corners).
            for (const n of blockLines(state, first.number, lastN, from, to)) {
              const cls =
                base +
                (n === first.number ? ` ${base}-start${callout ? ' cm-md-callout-title' : ''}` : '') +
                (n === lastN ? ` ${base}-end` : '');
              lineDeco(state.doc.line(n).from, cls, kind);
            }
            if (callout) {
              const at = first.from + callout[1]!.length;
              block(
                Decoration.replace({ widget: new CalloutWidget(callout[2]!.toLowerCase()) }).range(
                  at,
                  first.from + callout[0].length,
                ),
              );
            }
            return;
          }
          case 'QuoteMark': {
            const l = state.doc.lineAt(node.from);
            const end =
              state.doc.sliceString(node.to, node.to + 1) === ' ' && node.to < l.to ? node.to + 1 : node.to;
            block(hide.range(node.from, end));
            return;
          }
          case 'HorizontalRule':
            lineDeco(node.from, 'cm-md-hr');
            if (!isActive(node.from)) out.push(hide.range(node.from, node.to));
            return;
          case 'FencedCode':
          case 'CodeBlock': {
            // A drawn diagram is one block widget (tableField): nothing inline.
            if (mermaidSource(state, node) !== null && diagramShown(state, node.from, node.to)) return false;
            const a = state.doc.lineAt(node.from).number;
            const b = state.doc.lineAt(node.to).number;
            code.push([a, b]);
            for (const n of blockLines(state, a, b, from, to))
              lineDeco(
                state.doc.line(n).from,
                'cm-md-codeblock' +
                  (n === a ? ' cm-md-codeblock-start' : '') +
                  (n === b ? ' cm-md-codeblock-end' : ''),
              );
            if (name === 'FencedCode') {
              const open = state.doc.line(a);
              if (!isActive(open.from)) {
                const info = node.node.getChild('CodeInfo');
                const lang = info ? codeLanguage(state.doc.sliceString(info.from, info.to)) : '';
                out.push(Decoration.replace({ widget: new CodeHeadWidget(lang, look?.copy ?? '⧉', look?.copied ?? '✓') }).range(open.from, open.to));
              }
              const close = state.doc.line(b);
              if (b > a && FENCE.test(close.text) && !isActive(close.from)) {
                // The closing fence folds into the card's bottom edge.
                out.push(hide.range(close.from, close.to));
                lineDeco(close.from, 'cm-md-codeblock-close');
              }
            }
            return false;
          }
          case 'Table':
            // Tables are a block widget (below) — nothing inline.
            return false;
          default:
            return;
        }
      },
    });
    wikiLinks(state, from, to, inSpan, out);
    // Reading mode: a blank line between blocks is half a line (paragraph spacing), outside code.
    if (reading)
      for (let pos = from; pos <= to;) {
        const l = state.doc.lineAt(pos);
        if (l.from > fm && !l.text.trim() && !code.some(([a, b]) => l.number >= a && l.number <= b))
          out.push(line('cm-md-blank').range(l.from));
        pos = l.to + 1;
      }
  }
  return { deco: Decoration.set(out, true), atomic: Decoration.set(atoms, true) };
}

/** Lines `a..b` of a block that are within `from..to`, plus `a` and `b` themselves (a long block costs its visible part). */
function blockLines(state: EditorState, a: number, b: number, from: number, to: number): Set<number> {
  const out = new Set([a, b]);
  const hi = Math.min(b, state.doc.lineAt(to).number);
  for (let n = Math.max(a, state.doc.lineAt(from).number); n <= hi; n++) out.add(n);
  return out;
}

const WIKI = /!?\[\[([^\]\n]+?)\]\]/g;

/** `[[target#heading|alias]]`: styled, with `[[`, `]]` (and the target when there's an alias) hidden unless the cursor is in it. */
function wikiLinks(
  state: EditorState,
  from: number,
  to: number,
  inSpan: (from: number, to: number) => boolean,
  out: Range<Decoration>[],
) {
  const text = state.doc.sliceString(from, to);
  const tree = syntaxTree(state);
  for (const m of text.matchAll(WIKI)) {
    const start = from + m.index;
    const end = start + m[0].length;
    const inCode = tree.resolveInner(start, 1);
    if (/Code|CodeText|CodeInfo/.test(inCode.name) || /Code/.test(inCode.parent?.name ?? '')) continue;
    const inner = m[1]!;
    const target = inner.split('|')[0]!.trim();
    const open = m[0].startsWith('!') ? 3 : 2;
    out.push(
      Decoration.mark({ class: 'cm-md-wikilink', attributes: { 'data-target': target } }).range(start, end),
    );
    if (inSpan(start, end)) continue;
    const bar = inner.indexOf('|');
    out.push(hide.range(start, start + open + (bar >= 0 ? bar + 1 : 0)));
    out.push(hide.range(end - 2, end));
  }
}

const inlinePlugin = (opts: LivePreviewOptions) =>
  ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      atomic: DecorationSet;
      constructor(view: EditorView) {
        ({ deco: this.decorations, atomic: this.atomic } = inlineDecorations(view, opts));
      }
      update(u: ViewUpdate) {
        if (
          u.docChanged ||
          u.viewportChanged ||
          u.selectionSet ||
          u.startState.field(pointerHeld, false) !== u.state.field(pointerHeld, false) ||
          isReading(u.startState) !== isReading(u.state) ||
          u.startState.field(docLookField, false) !== u.state.field(docLookField, false) ||
          syntaxTree(u.startState) !== syntaxTree(u.state)
        )
          ({ deco: this.decorations, atomic: this.atomic } = inlineDecorations(u.view, opts));
      }
    },
    {
      decorations: (v) => v.decorations,
      // Hidden block marks are one step for the cursor (and for Backspace / Delete).
      provide: (plugin) => EditorView.atomicRanges.of((view) => view.plugin(plugin)?.atomic ?? Decoration.none),
    },
  );

// ---- Tables: a rendered table (block widget) unless the cursor is inside it ----

class TableWidget extends WidgetType {
  constructor(
    readonly rows: { line: number; text: string }[],
    readonly source: string,
  ) {
    super();
  }
  eq(other: TableWidget) {
    return other.source === this.source && other.rows[0]?.line === this.rows[0]?.line;
  }
  toDOM() {
    const wrap = document.createElement('div');
    wrap.className = 'cm-md-table';
    const table = document.createElement('table');
    const align = aligns(this.rows[1]?.text ?? '');
    this.rows.forEach((r, i) => {
      if (i === 1) return;
      const tr = document.createElement('tr');
      cells(r.text).forEach((c, j) => {
        const cell = document.createElement(i === 0 ? 'th' : 'td');
        cell.textContent = c;
        cell.dataset.line = String(r.line);
        cell.dataset.cell = String(j);
        const a = align[j];
        if (a) cell.style.textAlign = a;
        tr.appendChild(cell);
      });
      (i === 0
        ? (table.createTHead() as HTMLElement)
        : (table.tBodies[0] ?? table.createTBody())
      ).appendChild(tr);
    });
    wrap.appendChild(table);
    return wrap;
  }
  ignoreEvent() {
    return false;
  }
}

function tableDecorations(state: EditorState): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const fm = frontmatterEnd(state);
  // Reading mode (T82): always rendered, wherever the selection is.
  const sel = isReading(state) ? [] : state.selection.ranges;
  syntaxTree(state).iterate({
    enter: (node) => {
      const diagram = mermaidSource(state, node);
      if (diagram !== null) {
        if (node.from < fm || !diagramShown(state, node.from, node.to)) return false;
        const look = state.field(docLookField, false);
        builder.add(
          state.doc.lineAt(node.from).from,
          state.doc.lineAt(node.to).to,
          Decoration.replace({
            widget: new MermaidWidget(diagram, { drawing: look?.drawing ?? '…', failed: look?.drawFailed ?? '!' }),
            block: true,
          }),
        );
        return false;
      }
      if (node.name !== 'Table')
        return node.name === 'Document' || /^(Blockquote|BulletList|OrderedList|ListItem)$/.test(node.name);
      if (node.from < fm) return false;
      const first = state.doc.lineAt(node.from);
      const last = state.doc.lineAt(node.to);
      // A cursor anywhere in the table (or right at its edges), or a selection inside it, shows the raw rows; a
      // selection running into it from outside leaves it rendered.
      if (
        sel.some((r) =>
          r.empty ? r.to >= first.from && r.from <= last.to : r.from >= first.from && r.to <= last.to,
        )
      )
        return false;
      const rows: { line: number; text: string }[] = [];
      for (let n = first.number; n <= last.number; n++) rows.push({ line: n, text: state.doc.line(n).text });
      if (rows.length < 2 || !isDelimiter(rows[1]!.text)) return false;
      builder.add(
        first.from,
        last.to,
        Decoration.replace({
          widget: new TableWidget(rows, state.doc.sliceString(first.from, last.to)),
          block: true,
        }),
      );
      return false;
    },
  });
  return builder.finish();
}

const tableField = StateField.define<DecorationSet>({
  create: tableDecorations,
  update(deco, tr) {
    if (
      tr.docChanged ||
      tr.selection ||
      tr.reconfigured ||
      tr.startState.field(docLookField, false) !== tr.state.field(docLookField, false) ||
      syntaxTree(tr.startState) !== syntaxTree(tr.state)
    )
      return tableDecorations(tr.state);
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

// ---- Clicks: checkboxes toggle, table cells put the cursor in that cell, links open ----

export interface LivePreviewOptions {
  /** A `[[link]]` was clicked (or ⌘-clicked on the cursor line). */
  onOpenLink: (target: string) => void;
  /** A `[text](url)` link was clicked the same way. */
  onOpenUrl: (url: string) => void;
  /** Where an image written as `![](target)` loads from, or null to leave it as text. */
  imageSrc: (target: string) => string | null;
}

const clicks = (opts: LivePreviewOptions) =>
  EditorView.domEventHandlers({
    mousedown(e, view) {
      const el = e.target as HTMLElement;
      if (el instanceof HTMLInputElement && el.classList.contains('cm-md-checkbox')) {
        e.preventDefault();
        const pos = view.posAtDOM(el);
        const text = view.state.doc.sliceString(pos, pos + 3);
        if (!/^\[[ xX]\]$/.test(text)) return true;
        // Only the one character between the brackets changes.
        view.dispatch({
          changes: { from: pos + 1, to: pos + 2, insert: text[1] === ' ' ? 'x' : ' ' },
          userEvent: 'input.toggle',
        });
        return true;
      }
      // A drawn diagram: a click opens its source (the cursor on its first line of code).
      const diagram = el.closest<HTMLElement>('.cm-md-mermaid');
      if (diagram && !isReading(view.state)) {
        e.preventDefault();
        const open = view.state.doc.lineAt(view.posAtDOM(diagram));
        const next = open.number < view.state.doc.lines ? view.state.doc.line(open.number + 1) : open;
        view.dispatch({ selection: { anchor: next.to } });
        view.focus();
        return true;
      }
      const cell = el.closest<HTMLElement>('.cm-md-table [data-line]');
      // Reading mode: a cell click selects text, it doesn't open the row for editing.
      if (cell && !isReading(view.state)) {
        e.preventDefault();
        const l = view.state.doc.line(Number(cell.dataset.line));
        const ps = pipes(l.text);
        const p = ps[Number(cell.dataset.cell)] ?? ps[0] ?? -1;
        const at = l.from + (p < 0 ? 0 : l.text[p + 1] === ' ' ? p + 2 : p + 1);
        view.dispatch({ selection: { anchor: Math.min(at, l.to) } });
        view.focus();
        return true;
      }
      const web = el.closest<HTMLElement>('.cm-md-link[data-url]');
      if (web?.dataset.url) {
        const pos = view.posAtDOM(web);
        const span = linkSpan(view.state, pos);
        if (!span || !cursorIn(view.state, span[0], span[1]) || e.metaKey || e.ctrlKey) {
          e.preventDefault();
          opts.onOpenUrl(web.dataset.url);
          return true;
        }
      }
      const link = el.closest<HTMLElement>('.cm-md-wikilink');
      if (link?.dataset.target) {
        const pos = view.posAtDOM(link);
        const span = wikiSpan(view.state, pos);
        const editing = !!span && cursorIn(view.state, span[0], span[1]);
        if (!editing || e.metaKey || e.ctrlKey) {
          e.preventDefault();
          opts.onOpenLink(link.dataset.target);
          return true;
        }
      }
      return false;
    },
  });

/** The `[text](url)` around `pos`, from the syntax tree. */
function linkSpan(state: EditorState, pos: number): [number, number] | null {
  for (let n: SyntaxNode | null = syntaxTree(state).resolveInner(pos, 1); n; n = n.parent)
    if (n.name === 'Link') return [n.from, n.to];
  return null;
}

/** The `[[…]]` on `pos`'s line that covers it. */
function wikiSpan(state: EditorState, pos: number): [number, number] | null {
  const l = state.doc.lineAt(pos);
  for (const m of l.text.matchAll(WIKI)) {
    const a = l.from + m.index;
    if (pos >= a && pos <= a + m[0].length) return [a, a + m[0].length];
  }
  return null;
}

/** How far the mouse moves with the button down before it counts as selecting by drag. */
const DRAG_PX = 4;

/** Tracks a drag with the primary button over the text, released anywhere (the drag may end outside the editor). */
const pointerTracker = ViewPlugin.fromClass(
  class {
    private start: { x: number; y: number } | null = null;
    constructor(readonly view: EditorView) {
      view.contentDOM.addEventListener('mousedown', this.down);
    }
    down = (e: MouseEvent) => {
      if (e.button !== 0) return;
      // Only a drag holds the look: a plain click (into the line being edited, too) changes nothing until it lands.
      this.start = { x: e.clientX, y: e.clientY };
      window.addEventListener('mousemove', this.move);
      window.addEventListener('mouseup', this.up, { once: true });
    };
    move = (e: MouseEvent) => {
      const s = this.start;
      if (!s || !(e.buttons & 1)) return;
      if (Math.abs(e.clientX - s.x) + Math.abs(e.clientY - s.y) < DRAG_PX) return;
      this.start = null;
      window.removeEventListener('mousemove', this.move);
      this.view.dispatch({ effects: setPointerHeld.of(true) });
    };
    up = () => {
      this.start = null;
      window.removeEventListener('mousemove', this.move);
      // After the editor's own mouseup handling settled the selection.
      setTimeout(() => {
        if (this.view.state.field(pointerHeld, false)) this.view.dispatch({ effects: setPointerHeld.of(false) });
      });
    };
    destroy() {
      this.view.contentDOM.removeEventListener('mousedown', this.down);
      window.removeEventListener('mousemove', this.move);
      window.removeEventListener('mouseup', this.up);
    }
  },
);

export function livePreview(opts: LivePreviewOptions): Extension {
  return [pointerHeld, pointerTracker, inlinePlugin(opts), tableField, clicks(opts)];
}
