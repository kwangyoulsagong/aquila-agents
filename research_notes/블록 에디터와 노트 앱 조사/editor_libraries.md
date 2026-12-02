# Block-editor libraries for a React 18 + TS Electron app editing Markdown files on disk (as of 2026-11-27)

Context: the app today uses CodeMirror 6 (`@codemirror/view ^6.43`, `@codemirror/lang-markdown ^6.5.2`, `@lezer/markdown ^1.8.1` in package.json) with an Obsidian-style live preview. Repo metadata below was pulled live via `gh api` / `npm view` on 2026-11-26/27.

## Summary comparison table

| Library | License (paid parts) | Stars / latest release (2026) | Markdown model | Block UX out of box (slash / drag / convert) | Korean/CJK IME status (evidence) | Notes |
|---|---|---|---|---|---|---|
| **BlockNote** | MPL-2.0 core; `@blocknote/xl-*` (AI, docx/pdf export, multi-column) GPL-3.0 OR commercial | 10.4k / v0.57.0 (2026-10-30), pre-1.0 | Block JSON is source of truth; MD import/export officially "lossy" | Yes / yes / yes | Several fixed Korean bugs (2024–25); new open IME suggestion-menu bugs Nov 2026 | Typing lag at ~50k chars with many blocks (#2595, closed) |
| **Tiptap** (+ `@tiptap/markdown`) | MIT; Pro extensions + Tiptap Cloud paid | 39.1k / v3.35.0 (2026-11-20) | PM doc is source of truth; official MD extension (MarkedJS, CommonMark) labelled "early release" | No (DIY or Pro/Notion-like template) / DragHandle ext / commands | Many open CJK issues (Enter drops last char #4108, WebKit dup #7271, Backspace cancels composition #8626) | Many open MD serializer round-trip bugs Oct 2026 |
| **Milkdown** (Crepe) | MIT | 12.1k / v7.23.0 (2026-10-27) | Markdown-first (remark + ProseMirror); MD is input/output but PM doc in between → normalizes | Crepe: yes (slash, block handle, toolbar) | No Korean/IME issues found in repo search (absence of evidence) | Frontmatter not supported (open feature #1712) |
| **Lexical** (+ `@lexical/markdown`) | MIT | 24.1k (repo now `meta/lexical`) / v0.53.0 (2026-10-28), pre-1.0 | Lexical tree is truth; MD via transformers (no built-in table/task/frontmatter transformer listed) | Playground has them; not packaged | Long history of Korean bugs; open Chromium composition-state bug (#9801, Nov 2026) | Detailed escaping/CJK punctuation options in markdown export |
| **Plate** (Slate) | MIT (core); paid Plate Pro templates/UI | 16.7k / platejs 53.5.2 (stable), v54 beta | Slate value is truth; `@platejs/markdown` (remark-based) | Yes (slash, DnD, turn-into via plate-ui) | Slate has long IME history; many fixed; CRLF bugs recently fixed | Fast-moving major versions (53→54) |
| **Novel** | Apache-2.0 | 16.5k / novel@1.0.2 (2025-02-11), last push 2025-01-18 | Tiptap JSON; MD via tiptap-markdown | Yes (Notion-like) | Inherits Tiptap | **Effectively unmaintained** |
| **Yoopta-Editor** | MIT | 3.1k / v6.0.2 (2026-03-16), last push 2026-05-11 | Slate-based; MD export plugin | Yes | Open IME bug in ElementOptions (#591) | Small team, slowing activity |
| **BlockSuite** (AFFiNE) | MPL-2.0 | 6.1k / v0.22.4 (2025-07-01); `@blocksuite/presets` 0.19.5 (2025-06) | Own Yjs-native block model; MD is import/export adapter | Yes (AFFiNE UI) | Fixed Korean "unraveling" (#6323); open CJK cursor bug (#5928) | Web-components (Lit), not React; standalone package releases stalled since mid-2025 |
| **Remirror** | MIT | 3.0k / remirror@3.0.3 (2025-08-02) | PM-based; markdown extension | Partial | Inherits PM | Low release cadence |
| **Raw ProseMirror + prosemirror-markdown** | MIT | prosemirror-markdown 1.14.0 on npm (2026-11-19); GitHub mirror shows archived=true (hosting moved, cause unverified) | PM doc truth; markdown-it parser + serializer; normalizes | None (DIY) | PM has old open composition issues (Safari/Android/Win7 Korean) | Most control, most work |
| **CodeMirror 6 live preview** (current) | MIT | `@codemirror/view` 6.44.2 (2026-11-26); GitHub `codemirror/dev` mirror archived (hosting moved) | **Text is source of truth** → byte-exact for untouched regions, CRLF/frontmatter/wikilinks preserved trivially | DIY: slash via `@codemirror/autocomplete`, drag handles via gutter/widgets | CM6 uses native contenteditable text input; Obsidian (CM6) still has Korean IME forum reports | Only option that is git-diff-safe by construction |

---

## License, popularity, activity, release cadence, bundle size

### Takeaway
Everything is permissive except BlockNote's XL packages (GPL-3.0 or paid) and Tiptap's Pro/Cloud extras; BlockNote/BlockSuite core is MPL-2.0 (file-level copyleft, fine for closed-source use). Novel is stale (no push since Jan 2025), BlockSuite standalone releases stalled mid-2025, Remirror/Yoopta are slow; Tiptap, Lexical, Plate, BlockNote, Milkdown, CodeMirror are all releasing monthly or faster.

### Cited Findings
- BlockNote: "Source code ... covered by MPL-2.0 ... except for the XL packages ... licensed under GPL-3.0. Additionally, a commercial license is available." MPL allows commercial closed-source use; changes to BlockNote files are expected to be published — [BlockNote LICENSE.txt](https://github.com/TypeCellOS/BlockNote/blob/main/LICENSE.txt)
- npm: `@blocknote/xl-ai`, `xl-docx-exporter`, `xl-pdf-exporter`, `xl-multi-column` 0.57.0 all `GPL-3.0 OR PROPRIETARY`; `@blocknote/core/react/mantine` 0.57.0 `MPL-2.0` — [npm @blocknote/core](https://www.npmjs.com/package/@blocknote/core) (via `npm view`, 2026-11-27)
- GitHub stats (via `gh api`, 2026-11-26): BlockNote 10,408★ v0.57.0 2026-10-30; Tiptap 39,142★ MIT v3.35.0 2026-11-20; Milkdown 12,093★ MIT v7.23.0 2026-10-27; Lexical (now `meta/lexical`) 24,050★ MIT v0.53.0 2026-10-28; Plate 16,719★ v54.0.0-beta.6 2026-11-26; Novel 16,470★ Apache-2.0 last push 2025-01-18, last release novel@1.0.2 2025-02-11; Yoopta 3,093★ MIT v6.0.2 2026-03-16, last push 2026-05-11; BlockSuite 6,101★ MPL-2.0 last release v0.22.4 2025-07-01; Remirror 3,029★ MIT remirror@3.0.3 2025-08-02; Slate 31,756★ MIT slate-react 0.147.6 2026-11-11 — [GitHub API](https://github.com/TypeCellOS/BlockNote), [tiptap](https://github.com/ueberdosis/tiptap), [milkdown](https://github.com/Milkdown/milkdown), [lexical](https://github.com/meta/lexical), [plate](https://github.com/udecode/plate), [novel](https://github.com/steven-tey/novel), [yoopta](https://github.com/yoopta-editor/Yoopta-Editor), [blocksuite](https://github.com/toeverything/blocksuite), [remirror](https://github.com/remirror/remirror)
- npm latest: `@tiptap/markdown` 3.35.0 MIT; `@milkdown/crepe` 7.23.0 MIT; `@lexical/markdown` 0.53.0 MIT; `platejs` 53.5.2 / `@platejs/markdown` 53.5.3 MIT; `@yoopta/editor` 6.0.5 MIT; `@blocksuite/presets` 0.19.5 (modified 2025-06-09) MPL-2.0; `prosemirror-markdown` 1.14.0 (2026-11-19) MIT; `@codemirror/view` 6.44.2 (2026-11-26) MIT — [npm](https://www.npmjs.com/package/@tiptap/markdown)
- GitHub mirrors `ProseMirror/prosemirror-markdown` and `codemirror/dev` report `archived=true` although npm releases continue (2026-11) — [prosemirror-markdown](https://github.com/ProseMirror/prosemirror-markdown), [codemirror/dev](https://github.com/codemirror/dev)
- Liveblocks 2025 comparison: Tiptap core bundle smaller than Quill, Slate, Lexical (tree-shakable packages); Slate slightly larger than Tiptap; Lexical core heavier than Tiptap and Slate; BlockNote and Plate heavier than basic editors; Tiptap "some pro extensions are not open source"; Lexical "needs more time to mature before we can recommend it over Tiptap"; overall pick Tiptap; BlockNote "strong starting point if you want a block-based editor in React" — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025) (vendor; biased toward its integrations)
- Plate: MIT, "paid template offering lifetime access"; collaboration via Hocuspocus — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025)

### Inferences
- Archived GitHub mirrors for ProseMirror/CodeMirror likely mean Marijn Haverbeke moved primary hosting elsewhere; packages are clearly still maintained (npm releases days ago). Verify before citing to stakeholders.
- Novel should be excluded for a long-lived product; BlockSuite as a standalone embeddable library looks deprioritized vs. AFFiNE itself.
- Lexical, BlockNote are still 0.x; expect breaking changes.

### Gaps
- No measured minified+gzip bundle sizes were collected (bundlephobia not queried). Only relative claims from Liveblocks.
- BlockNote XL commercial pricing amounts not fetched. Tiptap Pro pricing not fetched.

---

## Markdown support and round-trip fidelity

### Takeaway
Every WYSIWYG/block option (BlockNote, Tiptap, Milkdown, Lexical, Plate, Yoopta, BlockSuite, Remirror, raw ProseMirror) parses Markdown into a tree and re-serializes the *whole document*, so they normalize formatting and cannot preserve unchanged regions byte-exact; active 2026 issue trackers show real loss/corruption bugs (emphasis next to spaces/punctuation, escaping, CRLF, task lists, nested quotes). Only a CodeMirror 6 text-first approach keeps the file as the source of truth.

### Cited Findings
**BlockNote**
- "The functions to import from Markdown are considered 'lossy'; some information might be dropped when converting Markdown to Blocks." / "not all Markdown structures can be entirely represented as BlockNote blocks." API: `tryParseMarkdownToBlocks` (and export `blocksToMarkdownLossy`, named lossy in the API) — [BlockNote docs: Markdown import](https://www.blocknotejs.org/docs/features/import/markdown); [issue #3232](https://github.com/TypeCellOS/BlockNote/issues/3232)
- `blocksToMarkdownLossy` produced literal asterisks when bold text started with a space (fixed, closed 2026-10-22) — [BlockNote #3232](https://github.com/TypeCellOS/BlockNote/issues/3232)
- Nested blockquotes in Markdown not supported (closed 2025-07-25) — [BlockNote #1880](https://github.com/TypeCellOS/BlockNote/issues/1880)
- Feature request for a configurable Markdown link serialization policy (closed 2026-09) — [BlockNote #3035](https://github.com/TypeCellOS/BlockNote/issues/3035)
- No frontmatter-related issue/feature surfaced in repo search — (gh search, 2026-11-26)

**Tiptap `@tiptap/markdown`** (v3.35.0)
- Official docs: "is a early release and can be subject to change or may have edge cases that may not be supported yet"; built on MarkedJS (CommonMark); tables supported but "only one child node per cell"; "Comments are not supported yet"; embedded HTML parsed through Tiptap's HTML parser; task lists/frontmatter/footnotes not mentioned — [Tiptap Markdown docs](https://tiptap.dev/docs/editor/markdown)
- Open serializer bugs (2026): over-escapes plain text (intraword `_` backslashed, `& < >` become entities) — [#8471](https://github.com/ueberdosis/tiptap/issues/8471); escaped blocks not preserved after round-trip — [#8134](https://github.com/ueberdosis/tiptap/issues/8134); inline code with edge whitespace lost — [#8511](https://github.com/ueberdosis/tiptap/issues/8511); invalid nesting for strike+bold/italic — [#7728](https://github.com/ueberdosis/tiptap/issues/7728); other marks written inside inline code — [#8568](https://github.com/ueberdosis/tiptap/issues/8568); empty ordered-list item throws — [#8461](https://github.com/ueberdosis/tiptap/issues/8461); task list at end of doc dropped without trailing newline (closed) — [#8591](https://github.com/ueberdosis/tiptap/issues/8591)

**Milkdown**
- Frontmatter/metadata support is an open feature request since 2025-03 — [Milkdown #1712](https://github.com/Milkdown/milkdown/issues/1712)
- Crepe `getMarkdown()` emitted raw HTML after inserting blank lines/line breaks (closed 2026-05) — [Milkdown #2379](https://github.com/Milkdown/milkdown/issues/2379)
- Emphasis when text begins/ends with a symbol (open) — [Milkdown #2326](https://github.com/Milkdown/milkdown/issues/2326)
- Historical: onChange fired on load with extra trailing newline and escaped `_` (normalization) — [Milkdown #204](https://github.com/Milkdown/milkdown/issues/204)
- A third-party Milkdown-based editor (TagSpaces) advertises YAML frontmatter, tables, math, so it is achievable via custom plugins — [TagSpaces MD editor](https://docs.tagspaces.org/extensions/md-editor/)

**Lexical `@lexical/markdown`**
- Built-in transformers: lists, heading, quote, code, bold/italic/strike/inline code, link; docs don't list tables, task lists or frontmatter — [Lexical markdown docs](https://lexical.dev/docs/packages/lexical-markdown)
- Export escaping is context-aware; `punctuation` option: import default `'cjk-friendly'`, export default `'strict-commonmark'`; letters adjacent to punctuation inside formatting are written as numeric references so markers still work (i.e. output differs from input) — [Lexical markdown docs](https://lexical.dev/docs/packages/lexical-markdown)

**Plate `@platejs/markdown`**
- CRLF: `deserializeMd` kept `\r` in code-block lines and `serializeMd` wrote mixed line endings (closed 2026-10-29) — [Plate #5322](https://github.com/udecode/plate/issues/5322); on 53.x CRLF paragraphs serialized with lone `\r` + extra hard break, "fixed on `next` ... not released" at the time — [Plate #5323](https://github.com/udecode/plate/issues/5323)
- (platejs.org markdown docs page returned HTTP 500 during research.)

### Inferences
- For a git-backed notes app, any tree-based editor will produce diff noise on first save (list marker `*`→`-`, emphasis `_`→`*`, blank-line collapsing, escaping changes) unless you write a custom serializer that mirrors original syntax. Mitigations: only write the file if the user actually edited; or diff-and-patch only changed top-level blocks back into the original text (block-level source mapping) — none of the libraries offer this out of the box.
- CRLF, YAML frontmatter, `[[wikilinks]]`, footnotes and raw HTML must be custom nodes/plugins in all tree editors; Plate (remark ecosystem: remark-frontmatter, remark-gfm) and Milkdown (remark-based) have the easiest path because remark plugins exist for these.
- CodeMirror 6 keeps bytes untouched outside edited ranges by construction, including CRLF (CM6 normalizes line separators internally but can be configured via `EditorState.lineSeparator`) — that config detail is from general knowledge, not verified in this session.

### Gaps
- No direct evidence found on heading IDs, footnotes, `[[wikilinks]]` support per library (none built-in as far as docs fetched show).
- Milkdown docs pages fetched were empty (client-rendered); its GFM/round-trip guarantees not confirmed from docs.
- No library documentation found claiming byte-exact preservation of unchanged regions.

---

## Korean/CJK IME composition

### Takeaway
All contenteditable-based editors (ProseMirror family, Lexical, Slate family, BlockSuite) have recurring CJK composition bugs; many are fixed but new ones keep appearing in 2025–2026, often around Enter/new block, suggestion/slash menus triggered mid-composition, Backspace, and Yjs remote updates. macOS Chromium (Electron) is generally the best-supported combo; Safari/iOS/Android are worse.

### Cited Findings
- BlockNote: Korean slash-menu suggestion inserted duplicate blocks due to `isComposing` keydown — fixed by PR #1034 (merged 2024-08-28) — [BlockNote PR #1034](https://github.com/TypeCellOS/BlockNote/pull/1034)
- BlockNote: "Starting a new block sometimes removes the last character of the preceding line (Korean)" (closed 2025-05) — [#1679](https://github.com/TypeCellOS/BlockNote/issues/1679); `filterSuggestionItems` didn't work in Korean (closed 2024-09) — [#1070](https://github.com/TypeCellOS/BlockNote/issues/1070); CJK double input with LinkToolbar (closed) — [#1065](https://github.com/TypeCellOS/BlockNote/issues/1065)
- BlockNote open (2026-11-19): trigger char typed during IME inserted twice / composition stuck (iOS Safari Japanese) — [#3376](https://github.com/TypeCellOS/BlockNote/issues/3376); suggestion menu closes while composing so items can't be filtered (Japanese) — [#3377](https://github.com/TypeCellOS/BlockNote/issues/3377)
- Tiptap open: "CJK compatibility issue: last character gets disappeared when newline is inserted" (2023, open) — [#4108](https://github.com/ueberdosis/tiptap/issues/4108); Backspace during IME cancels composition (2026-10, open) — [#8626](https://github.com/ueberdosis/tiptap/issues/8626); duplicate text with Chinese IME in headings on WebKit — [#7271](https://github.com/ueberdosis/tiptap/issues/7271); IME at start of list item in Safari — [#6825](https://github.com/ueberdosis/tiptap/issues/6825); Korean + collaborator cursor makes text disappear — [#5250](https://github.com/ueberdosis/tiptap/issues/5250); y-tiptap remote change aborts IME composition (2026-11-25) — [#8817](https://github.com/ueberdosis/tiptap/issues/8817); floating menu didn't respond to Korean (closed 2025-08) — [#6838](https://github.com/ueberdosis/tiptap/issues/6838)
- ProseMirror core open composition issues incl. "Stored Marks/Mark Cursor causes issues with Korean Input on Windows 7" and iPhone heading conversion during composition — [PM #1014](https://github.com/ProseMirror/prosemirror/issues/1014), [PM #1395](https://github.com/ProseMirror/prosemirror/issues/1395)
- Lexical: Korean cursor positioning during composition in some fonts (open since 2023) — [#4753](https://github.com/meta/lexical/issues/4753); update during IME composition leaves editor composing after Chromium ended composition (open 2026-11-05) — [#9801](https://github.com/meta/lexical/issues/9801); committing composition with mouse click scrolls viewport (open 2026-07) — [#8834](https://github.com/meta/lexical/issues/8834); "Korean Character problem" (closed 2024-12) — [#6913](https://github.com/meta/lexical/issues/6913); composing into TextNode subclass loses type (closed 2026-09) — [#9289](https://github.com/meta/lexical/issues/9289)
- Slate: Hangul composition breaks on first char when placeholder visible (Android Chrome, closed 2025-12) — [#5989](https://github.com/ianstormtaylor/slate/issues/5989); `onBlur` not called while composing JP/KR (closed 2025-03) — [#5830](https://github.com/ianstormtaylor/slate/issues/5830)
- Plate: IME duplicates text next to hyperlink (closed 2023-12) — [#2805](https://github.com/udecode/plate/issues/2805); placeholder visible while composing (closed) — [#3250](https://github.com/udecode/plate/issues/3250)
- Yoopta: ElementOptions.Input breaks CJK IME composition (open 2026-03) — [#591](https://github.com/yoopta-editor/Yoopta-Editor/issues/591)
- BlockSuite: "Issue with Korean Typing: Korean Characters Unraveling" (closed 2024-02) — [#6323](https://github.com/toeverything/blocksuite/issues/6323); Chinese at line start misplaces cursor (open) — [#5928](https://github.com/toeverything/blocksuite/issues/5928)
- Milkdown: repo search for "Korean"/"IME" returned no relevant issues — (gh search 2026-11-26)
- CM6-based Obsidian has Korean IME forum reports (cursor/backspace; ESC in suggest modal moves last Korean char) and a community "korean input fix" plugin — [Obsidian forum](https://forum.obsidian.md/t/korean-ime-issues-cursor-movement-backspace-behavior/96192), [Obsidian forum ESC](https://forum.obsidian.md/t/pressing-esc-to-exit-while-in-suggest-modal-will-move-last-korean-character-to-editor/100910), [korean-input-fix plugin](https://community.obsidian.md/plugins/korean-input-fix)
- Platform-level: macOS native Korean IME behaves differently from Gureum and across browsers (`compositionend` doesn't reveal deletions) — [w3c/uievents #397 mirror](https://lists.w3.org/Archives/Public/public-webapps-github/2025Jun/0052.html)

### Inferences
- The slash menu + Enter-to-new-block path is the most fragile area for Korean in every block editor; whichever library is picked, the team should write a Korean IME test checklist (type 한글 then Enter, `/` then 한글 filter, Backspace mid-syllable, bold toggle mid-word) and test on macOS Electron with both the built-in 2-set IME and Gureum.
- Milkdown's lack of reports likely reflects smaller CJK user base in issues, not proof of correctness (it uses the same prosemirror-view).

### Gaps
- No quantitative comparison of IME robustness exists; evidence is issue counts, which correlate with popularity.

---

## Large documents (2 MB notes, long tables)

### Takeaway
Only weak evidence: BlockNote showed typing lag at ~50k chars when split into many blocks (plain Tiptap didn't); Milkdown had quadratic/slugify parsing perf bugs (fixed). CodeMirror 6 virtualizes viewport rendering and is the known-good option for multi-MB text; contenteditable tree editors render the whole DOM.

### Cited Findings
- BlockNote: "Typing/echo lag with many blocks (~50k chars total); plain long paragraphs are fine" — lag scales with block count; "The same content reproduced in plain Tiptap does not show the same lag" (closed as completed 2026-03-27) — [BlockNote #2595](https://github.com/TypeCellOS/BlockNote/issues/2595)
- Milkdown: `remarkLineBreak` quadratic on long whitespace runs (50k spaces ~4 s; fixed 2026-10) — [#2503](https://github.com/Milkdown/milkdown/issues/2503); slugify slowing medium/large doc paste and editing (fixed 2024-12) — [#1601](https://github.com/Milkdown/milkdown/issues/1601)
- Tiptap: performance can degrade without best practices such as disabling re-render on every transaction in React — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025)

### Inferences
- A 2 MB markdown note (~hundreds of thousands of chars, thousands of blocks) is well beyond the ~50k-char lag point reported for BlockNote; expect to need a fallback (open huge files in the CM6 source editor). CM6 viewport virtualization claim is general knowledge, not re-verified here.

### Gaps
- No benchmarks found for Lexical, Plate, Milkdown at MB scale or for long GFM tables.

---

## Block affordances, Electron compatibility, collaboration

### Takeaway
Batteries-included block UX (slash menu, drag handle, turn-into): BlockNote, Milkdown Crepe, Plate (plate-ui), Novel, Yoopta, BlockSuite. Headless (DIY UI): Tiptap (has DragHandle extension; slash menu typically from Suggestion utility or paid template), Lexical (playground examples), Remirror, raw ProseMirror, CodeMirror 6. All run in Chromium/Electron; Yjs collaboration available for BlockNote, Tiptap, Lexical, ProseMirror, Plate (Hocuspocus), BlockSuite (Yjs-native).

### Cited Findings
- BlockNote: "Batteries included: slash menu, floating toolbar, animations"; Yjs/Liveblocks collaboration; mostly React-only; heavier bundle — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025)
- Plate: "flexible plugins for block editing, toolbars, mentions, comments, and AI"; collaboration currently only via Hocuspocus; mostly React-only — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025)
- Lexical: Yjs support but "buggy without handling edge cases yourself"; lacks pure decorations — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025)
- ProseMirror: battle-tested, powers Tiptap/Remirror/BlockNote; requires a lot of code for a basic editor — [Liveblocks blog](https://liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025)
- Plate slash-menu regression (cursor jumps to top on Enter→"/") fixed 2026-10 — [Plate #5149](https://github.com/udecode/plate/issues/5149)

### Inferences
- For this app (local files, git, Korean users, already on CM6): two realistic paths —
  1. **Keep CM6 as the source-of-truth editor** and add block affordances (gutter drag handle that moves the Markdown block's line range, slash menu via `@codemirror/autocomplete`, "turn into" commands rewriting the line prefix). Lossless, fast on big files, reuses existing code; costs custom UI work and live-preview polish.
  2. **Add a WYSIWYG block mode** with Milkdown Crepe (MIT, markdown-first, remark plugins for frontmatter/GFM) or BlockNote (best block UX, MPL core, but officially lossy MD and perf limits) — only safe if paired with "don't write unless edited" + a frontmatter passthrough + accepting normalization diffs, and a fallback to CM6 for large/complex files.
- Tiptap is the strongest general foundation but its Markdown extension is "early release" with many open serializer bugs as of Oct–Nov 2026, so not yet reliable as a file-format layer.

### Gaps
- Did not verify Tiptap's current free vs Pro split for DragHandle / slash-command (Notion-like template) in v3.
- No Electron-specific breakages found for any library.
