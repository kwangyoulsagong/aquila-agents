import { WidgetType, type EditorView } from '@codemirror/view';

// ```mermaid blocks drawn as diagrams off the cursor (the text stays in the file; a click edits it). The library is
// big, so it loads the first time a diagram shows (its own chunk). `securityLevel: strict`: no scripts, no HTML
// labels, no clicks in a diagram. Drawn SVGs are kept per source and theme, so a redraw of the editor doesn't
// flicker or re-run the layout.

type Mermaid = (typeof import('mermaid'))['default'];

let loading: Promise<Mermaid> | null = null;
let theme = '';
const cache = new Map<string, { svg: string; height: number } | { error: string }>();
let seq = 0;

const themeNow = () => (document.documentElement.dataset.theme === 'light' ? 'default' : 'dark');

async function load(): Promise<Mermaid> {
  loading ??= import('mermaid').then((m) => {
    // Brand and cloud icons for architecture diagrams (`logos:aws-lambda`, `logos:postgresql`…): loaded only when a
    // diagram uses one (its own chunk, ~9 MB of icon data).
    m.default.registerIconPacks([
      { name: 'logos', loader: () => import('@iconify-json/logos/icons.json').then((x) => x.default) },
    ]);
    return m.default;
  });
  const m = await loading;
  const t = themeNow();
  if (t !== theme) {
    theme = t;
    m.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: t,
      fontFamily: 'inherit',
      // Architecture drawings: dagre's layered layout (Sugiyama ordering, Brandes–Köpf placement), straight
      // segments, room between ranks. Zones, icon boxes and label backs are styled in components.css (tokens).
      flowchart: { curve: 'linear', nodeSpacing: 40, rankSpacing: 64, padding: 12 },
    });
  }
  return m;
}

/** At most this many drawn diagrams kept (a note rarely has more than a few). */
const CACHE_MAX = 50;

async function draw(code: string): Promise<{ svg: string; height: number } | { error: string }> {
  const key = `${themeNow()}\n${code}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: { svg: string; height: number } | { error: string };
  try {
    const m = await load();
    const { svg } = await m.render(`aquila-mermaid-${++seq}`, code);
    out = { svg, height: 0 };
  } catch (e) {
    out = { error: e instanceof Error ? e.message.split('\n')[0]! : String(e) };
    // A failed render can leave its scratch element (and an error drawing) in <body>.
    document.getElementById(`daquila-mermaid-${seq}`)?.remove();
    document.getElementById(`aquila-mermaid-${seq}`)?.remove();
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, out);
  return out;
}

/** Diagrams on screen, redrawn in place when the app's theme changes (their SVG carries the theme's colours). */
const live = new Map<HTMLElement, { code: string; labels: Labels; view: EditorView }>();
let themeWatch: MutationObserver | null = null;

function watchTheme() {
  if (themeWatch) return;
  themeWatch = new MutationObserver(() => {
    for (const [wrap, w] of live) fill(wrap, w.code, w.labels, w.view);
  });
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

type Labels = { drawing: string; failed: string };

/** Draws `code` into `wrap`, then has the editor measure the block again (it grew from the placeholder). */
function fill(wrap: HTMLElement, code: string, labels: Labels, view: EditorView) {
  void draw(code).then((r) => {
    if ('error' in r) {
      wrap.dataset.state = 'error';
      wrap.textContent = '';
      const head = document.createElement('div');
      head.className = 'cm-md-mermaid-error';
      head.textContent = `${labels.failed}: ${r.error}`;
      const pre = document.createElement('pre');
      pre.textContent = code;
      wrap.append(head, pre);
    } else {
      wrap.dataset.state = 'drawn';
      // Mermaid's own output under `securityLevel: strict` (sanitized by it): an <svg> to show as is.
      wrap.innerHTML = r.svg;
      r.height = wrap.offsetHeight || r.height;
    }
    view.requestMeasure();
  });
}

export class MermaidWidget extends WidgetType {
  constructor(
    readonly code: string,
    readonly labels: Labels,
  ) {
    super();
  }
  eq(other: MermaidWidget) {
    return other.code === this.code;
  }
  get estimatedHeight() {
    const hit = cache.get(`${themeNow()}\n${this.code}`);
    return hit && 'height' in hit && hit.height ? hit.height : 160;
  }
  toDOM(view: EditorView) {
    const wrap = document.createElement('div');
    wrap.className = 'cm-md-mermaid';
    wrap.textContent = this.labels.drawing;
    wrap.dataset.state = 'drawing';
    live.set(wrap, { code: this.code, labels: this.labels, view });
    watchTheme();
    fill(wrap, this.code, this.labels, view);
    return wrap;
  }
  destroy(dom: HTMLElement) {
    live.delete(dom);
  }
  ignoreEvent() {
    return false;
  }
}
