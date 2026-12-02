# Block editors vs Markdown text editors — "block UX, Markdown on disk"

Research date: 2026-11-27. About 17 search/fetch calls. Many sources are vendor docs, forums and community pages; I say where something is only weakly sourced.

## 1. What makes block editors convenient, and what do users dislike?

### Takeaway
Block editors put every unit of content (paragraph, toggle, database, embed) in a typed, nestable block with an ID. That model is what makes slash menus, drag handles, block conversion, nesting, inline databases, linking and permissions easy. The same model is why they need a database or JSON for storage and why Markdown export is lossy. The complaints people have about blocks mostly come from the gap between blocks and continuous text: selecting across blocks, copy/paste, migration and lock-in.

### Cited Findings
- Notion's data model: "blocks are the singular pieces that represent all units of information inside the Notion editor". Each block has a type, properties and content (child block IDs). Nesting is what makes toggles and infinitely nested sub-pages possible. Changing the type keeps the properties, which is how one-click block conversion works — [Notion: The data model behind Notion's flexibility](https://www.notion.com/blog/data-model-behind-notion)
- The Notion API also splits content into blocks. The team weighed depth-first vs breadth-first ways of returning nested block trees — [Notion: Creating the Notion API](https://notion.com/blog/creating-the-notion-api)
- Cost of the model at scale: Notion's block data "doubling every 6 to 12 months", and "90% of Notion upserts are updates". Permission computation over billions of blocks was costly — [Notion: Building and scaling Notion's data lake](https://www.notion.com/ko-kr/blog/building-and-scaling-notions-data-lake) (via search summary)
- Third-party view: the block model makes end-to-end encryption harder than encrypting whole documents. This is a secondary source — [Medium: Examining Notion's Backend Architecture](https://medium.com/relbis-labs/examining-notions-backend-architecture-4c708d8f9b83)
- Selecting text across blocks was something Notion had to ship on purpose. In January 2022 Notion released "click and drag to select, cut, copy & paste partial text across paragraphs, bullet lists, callouts & more". It worked on all platforms except Firefox at launch — [Notion release 2022-01-19](https://www.notion.com/releases/2022-01-19). This shows that partial selection across blocks is not free in a block editor.
- BlockNote, a block editor library, says its own docs treat Markdown as lossy in both directions. Export is "lossy, as not all structures can be entirely represented in Markdown"; import is lossy too. It recommends `JSON.stringify(editor.document)` as the lossless storage format — [BlockNote docs: Export Markdown](https://www.blocknotejs.org/docs/features/export/markdown), [Import Markdown](https://www.blocknotejs.org/docs/features/import/markdown)
- AFFiNE/BlockSuite stores documents as Yjs docs and converts through "adapters" (Markdown/HTML/plain text). The lossless round-trip it claims is for its own snapshot format, not for Markdown — [BlockSuite docs: Transformer & Adapter](https://docs.affine.pro/blocksuite-wip/store/transformer-and-adapter)
- What people lost moving from Notion to Markdown (personal migration write-up): 183 of 214 internal links became dead text, and only 31 were recovered by hand. Database relations were lost. Formulas were frozen to values. About 40 pasted screenshots were left on Notion's now-private CDN. Version history had to be replaced with Git. The dashboard and kanban "feeling of order" was gone. What got better: `grep -r` search beat Notion search, offline use, privacy, writing in nvim, portability — [DEV: Plain text won](https://dev.to/jtorchia/plain-text-won-i-migrated-my-notes-from-notion-to-markdown-and-lost-more-than-i-expected-46bl)

### Inferences
- Where the convenience comes from: slash menu = insert any block type; drag handle = move a node in the tree; "turn into" = change the type and keep the content; toggles, callouts and databases = block types with no CommonMark equivalent. All of these come cheaply from a typed tree with stable IDs.
- What users dislike follows directly: the text is not plain, selection and copy/paste cross block boundaries, keyboard users meet modal widgets, and leaving is hard (links, relations and formulas don't survive).

### Gaps
- I found no strong 2024–2026 survey data on block-editor complaints (keyboard power users, mobile). Craft, Anytype and Capacities were not researched in depth. I didn't check Notion's current Firefox status for cross-block selection.

## 2. What makes Markdown live-preview editors convenient or not?

### Takeaway
Live preview (Obsidian, Bear 2, Typora-style) keeps the file plain Markdown and hides syntax using editor decorations. You get plain text, portability and git-friendliness for free. The cost is that syntax appears and disappears as the cursor moves, so lines shift, Vim motions land in odd places, and the hard cases are tables, callouts, code blocks and images. Opinion splits between people who want full WYSIWYG and people who value seeing the markup.

### Cited Findings
- Obsidian's editor (CodeMirror 6) uses "replace decorations" to hide or replace parts of the document with widgets. Obsidian's docs document this mechanism for plugins — [Obsidian docs: Decorations](https://docs.obsidian.md/Plugins/Editor/Decorations). Plugin authors say they can't reach Obsidian's built-in Live Preview extensions directly — [Obsidian forum](https://forum.obsidian.md/t/plugin-api-expose-live-edit-functionality-for-extension/73447)
- Open-source example of the same idea: codemirror-rich-markdoc hides Markdown syntax with a `cm-markdoc-hidden` class while the source stays Markdown — [GitHub: codemirror-rich-markdoc](https://github.com/segphault/codemirror-rich-markdoc)
- Complaints from the Obsidian "Fully visual editor mode" thread (2022), still the main thread on this:
  - markup expanding and collapsing as the cursor moves is disruptive
  - Vim `w`/`b` motions land oddly because of hidden characters
  - code blocks, callouts and tables break down because their source and rendering differ most
  - images disappear while you edit them; one user called it "completely distracting"
  - beginners struggle to remember the syntax

  Counter-arguments: seeing the markup near the cursor helps fix formatting typos, and plain text is the long-term advantage — [Obsidian forum: Fully visual editor mode](https://forum.obsidian.md/t/fully-visual-editor-mode-wysiwyg/41517)
- Bear 2 (2023) added "Hide Markdown": formatting markup is hidden and appears when you select or edit nearby. Coverage of the launch — [9to5Mac](https://9to5mac.com/2023/07/11/bear-2-features/). Users complained that hidden heading `#` marks cause mistakes. Some asked for iA Writer's always-visible syntax; others liked the hiding — [Bear community thread](https://community.bear.app/t/markdown-hiding-syntax-highlighting-vs-rich-text/9919)

### Inferences
- Live preview edits the source directly, so the file never gets normalized. Bytes change only where you type. That is the main structural advantage over parse-to-tree-and-serialize editors.
- Its weak spots are the same block-level structures (tables, callouts, embeds) that block editors handle well. That points to a hybrid: render those as widgets and keep inline text as decorated source.

### Gaps
- I found no recent sources on Typora, iA Writer, Zettlr or MarkText specifically. A MarkText issue on reformatting showed up ([marktext#2189](https://www.github.com/marktext/marktext/issues/2189)) but I didn't verify its contents. I didn't confirm whether Bear shipped a show/hide toggle after 2023.

## 3. Products that store Markdown but offer block-like UX — and how lossy they are

### Takeaway
There is a range. **Obsidian** (Markdown is the source of truth, edits splice text). **Logseq OG** (an outliner over `.md` files with its own dialect: `- ` bullets, `key:: value` properties, `id::` UUIDs). **SiYuan** (started with Markdown, moved to JSON `.sy`). **Logseq DB** (SQLite is canonical, with a read-only "Markdown Mirror"). **Notion/AFFiNE** (database or CRDT, Markdown only as lossy export). The more block features a product has, the further it moves from Markdown as its source of truth.

### Cited Findings
- **Logseq OG format:** blocks have to be `-` list items, and plain Markdown files aren't necessarily valid Logseq pages — [Logseq forum: Were dashes really needed](https://discuss.logseq.com/t/were-dashes-really-needed-for-outlining/7203). Properties make files hard to use in other editors — [Logseq forum: standard property syntax idea](https://discuss.logseq.com/t/an-idea-for-a-more-standard-markdown-property-syntax/20073). Logseq writes `id::` properties for referenced blocks. Users noticed these lines stay in files opened elsewhere — [Logseq forum: id property](https://discuss.logseq.com/t/confused-by-how-logseq-treats-the-id-property/1558)
- **Why Logseq moved to DB** (tienson, 2024-04-29):
  - "Building real-time collaboration on top of Markdown files is extremely challenging."
  - "Creating a new block requires rewriting the entire Markdown file."
  - "Renaming a page updates all files that reference it."
  - weaker structured data: no persistent IDs or timestamps on every block
  - data loss with multi-client sync, poor performance on large graphs, unreliable undo
  - "it's unacceptable that Logseq still loses data"

  The post promised continued support for file graphs and an experiment with two-way DB↔Markdown sync — [Logseq forum: Why the database version](https://discuss.logseq.com/t/why-the-database-version-and-how-its-going/26744)
- A user diagnosis of conflicts: the graph DB is updated in two ways, and MD files can be edited externally before Logseq has written its pending changes — [Logseq forum](https://discuss.logseq.com/t/why-the-database-version-and-how-its-going/26744/24) (via search summary)
- **Logseq DB status (2026):** the DB is canonical and you can't edit files directly — [Logseq DB Unofficial FAQ](https://logseq.io/page/e87c7359-51f7-44fe-87b3-4a0cd9f2dee3/695feeec-88be-4c5b-8bf2-572513c2f730). "Markdown Mirror" shipped around April–May 2026: a "read-only on-disk markdown projection of DB graphs that updates as you edit, with per-graph opt-in, path-collision handling, and rename-aware cleanup". Two-way sync is still on a feature branch — [Logseq DB changelog 2026-04-27→05-16](https://discuss.logseq.com/t/logseq-db-changelog/30013/37), [What's New May 16 2026](https://discuss.logseq.com/t/whats-new-with-logseq-db-may-16th-2026/35020). Blocks carry stable IDs in comments within the mirror (per search summary of the May 16 post). Users auto-commit the mirror folder to git — [chromic.org: Logseq DB and git sync](https://chromic.org/blog/logseq-db-git-sync/)
- A news site reports a Logseq DB public beta (2.0.x) in July 2026 with a backup warning. I could not confirm this from an official source — [kompozy.io](https://kompozy.io/news/logseq-2-0-db-version-beta)
- **SiYuan:** documents are JSON `.sy` files indexed by SQLite at runtime. The developers say SiYuan first stored Markdown, then switched to JSON because Markdown is only portable "on the premise that only 'Standard Markdown' is used". Extended syntax and inline HTML may be lost on Markdown export. Syncing through third-party sync folders is not supported (risk of corruption) — [SiYuan GitHub](https://github.com/siyuan-note/siyuan), [liuyun.io discussion](https://liuyun.io/article/1689415726175)
- **Notion export:**
  - databases become CSV plus per-row `.md` files
  - formulas are frozen to values
  - relations and rollups are lost
  - toggles lose the collapsible wrapper
  - callouts come out as raw `<aside>` HTML
  - colors and synced blocks are dropped silently

  Sources: [OpenKnowledge: From Notion](https://open-knowledge-docs.preview.inkeep.com/docs/migrate/notion), [unmarkdown: Notion export broken](https://unmarkdown.com/blog/notion-export-broken), [Obsidian forum: missing Notion database data](https://forum.obsidian.md/t/missing-notion-database-data-when-exporting-to-markdown-csv-or-html/37931). Notion now also has "Notion-flavored / enhanced Markdown" API formats that extend Markdown to cover its block types — [Notion dev docs: enhanced markdown](https://developers.notion.com/guides/data-apis/enhanced-markdown)
- **AFFiNE:** BlockSuite v0.12.0 fixed "duplicated title when exporting markdown" and a list early-closing issue in Markdown export. Users report that pasting Markdown collapses into flat or incorrect blocks, and earlier asked for bulk workspace export (only per-page existed) — [newreleases: blocksuite v0.12.0](https://newreleases.io/project/github/toeverything/blocksuite/release/v0.12.0), [AFFiNE discussion #6409 (mirror)](https://github.yxlr123.workers.dev/toeverything/AFFiNE/discussions/6409)

### Inferences
- Which products leave untouched regions byte-for-byte unchanged: Obsidian, Bear-style and other source-decorating editors do, because they edit the text buffer. Logseq OG mostly does, but it rewrites the whole file on change and injects `id::`/property lines. Tree-serializing editors (GitLab Content Editor before its fix, Tiptap/Milkdown/BlockNote default serializers) do not.
- Logseq's change of direction is the clearest case study: an outliner on `.md` worked for single-user git-tracked notes but failed for real-time collaboration, multi-device sync and per-block metadata. Its answer is to make the DB canonical and Markdown a read-only projection.

### Gaps
- I didn't research Craft, Capacities, Reflect, Mem or Anytype export fidelity. I didn't verify Obsidian Outliner or block-drag plugins.

## 4. Markdown round-trip problems and noisy git diffs

### Takeaway
Many Markdown files share the same AST, so any editor that parses to a tree and re-serializes the whole document normalizes the user's style. That covers list markers, numbering, `*` vs `_`, setext vs ATX headings, escaping, blank lines and tables, and it produces diffs that touch the whole file for a one-word edit. GitLab documented this and fixed it by keeping source maps and replacing only edited blocks. Editor libraries keep shipping fixes for escaping and whitespace drift.

### Cited Findings
- GitLab epic: "The Rich Text Editor forgets all the formatting preferences of a Markdown file when saving changes." Changing one word in a roughly 2,500-line document rewrote list markers and ordered numbering across the file, so the diff "changes nearly the entire document structure". Setext headings got converted to `#`. Goal: "preserve the formatting preferences of the Markdown source that the user hasn't edited" — [GitLab epic 7256](https://gitlab.com/groups/gitlab-org/-/epics/7256)
- Root cause, from GitLab: "two Markdown files with the same content but different formatting preferences will generate the same AST". The fix is source maps, which identify "which block the Content Editor should replace when saving" — [GitLab issue 338338](https://gitlab.com/gitlab-org/gitlab/-/issues/338338), [MR 68702 Preserve unchanged markdown](https://gitlab.com/gitlab-org/gitlab/-/merge_requests/68702), [MR 86805 Preserve unchanged Commonmark blocks](https://gitlab.com/gitlab-org/gitlab/-/merge_requests/86805). A later epic moved to the Rust backend parser for accurate source maps of all block and inline nodes — [GitLab epic 7722](https://gitlab.com/groups/gitlab-org/-/epics/7722)
- Escape drift: toggling between rich text and source in GitLab added backslashes that "grow with each round-trip" — [GitLab issue 607833](https://gitlab.com/gitlab-org/gitlab/-/issues/607833)
- Tiptap's `@tiptap/markdown` changelog has fixes for serialization doubling newlines, parsing collapsing multiple blank lines, and HTML escaping in round-trips. Its docs recommend testing that custom Markdown survives parse→serialize — [Tiptap markdown changelog](https://tiptap.dev/docs/resources/changelog/markdown), [Tiptap basic usage](https://tiptap.dev/docs/editor/markdown/getting-started/basic-usage)
- BlockNote PR #2720 (May 2026) made export→parse stable for tables with header rows, captions (as raw figure HTML) and audio, and added round-trip snapshot tests. PR #2931 (about Aug 2026) fixed empty paragraphs vanishing in the lossy HTML/Markdown round-trip — [BlockNote PR #2720](https://github.yezi957.workers.dev/TypeCellOS/BlockNote/pull/2720) (mirror), [BlockNote PR #2931](https://github.com/TypeCellOS/BlockNote/pull/2931)
- Cursor (an editor) bug: saving in Markdown preview mode corrupts bold plus inline-code ordering — [Cursor forum](https://forum.cursor.com/t/saving-in-markdown-preview-mode-corrupts-bold-inline-code-formatting-backtick-order/162540)

### Inferences
- Checklist of risks, compiled from the above plus general CommonMark knowledge, partly not individually sourced:
  - list markers (`-`/`*`/`+`) and ordered numbering
  - emphasis `*` vs `_`
  - setext vs ATX headings
  - escaping (`\*`, `\_`, `\[`)
  - blank-line collapse or doubling
  - table alignment and padding
  - raw HTML
  - footnotes
  - YAML frontmatter
  - wikilinks `[[ ]]` and `![[ ]]` embeds (not CommonMark, so naive parsers escape them)
  - task lists `- [ ]`
  - CRLF line endings, trailing two-space hard breaks, final newline
- Mitigations: (a) an idempotence test (parse→serialize→parse→serialize should be a fixed point), (b) serialize only changed blocks and byte-copy untouched spans, (c) record style choices (marker, fence, emphasis char, EOL) per file and reuse them.

### Gaps
- I found no specific write-up on CRLF, frontmatter or wikilink loss in block editors. These are expected risks, not cited incidents.

## 5. Hybrid approaches: "blocks as a view over Markdown"

### Takeaway
The pattern that works for git-tracked docs: the Markdown text is canonical. Parse it with source positions, show each top-level node as a "block" in the UI (drag handle, slash menu, conversion), and turn every block operation into a text splice on that node's byte range. Untouched bytes are copied as-is. GitLab (source-map block replacement), Obsidian/CM6 (decorations over the text) and source-span serializers are the evidence. Pure tree-serialize editors cause diff noise. DB-canonical systems (Logseq DB, SiYuan, Notion) give up Markdown fidelity in exchange for collaboration and metadata.

### Cited Findings
- Libraries that splice text using source positions: Beid "parses Markdown into source-positioned nodes and edits the original bytes without normalizing untouched formatting" — [Beid wiki](https://github.com/noxdea/beid/wiki). The mdqy serializer has a path for clean subtrees: "Clean subtree with a span: byte-copy from the source buffer" — [mdqy emit/md.rs](https://docs.rs/crate/mdqy/0.1.3/source/src/emit/md.rs)
- Mapping ProseMirror transactions to offset-based plain-text changes is an open design question people ask about — [ProseMirror discuss](https://discuss.prosemirror.net/t/how-to-map-prosemirror-transactions-to-offset-based-changes-in-a-plain-text/8107)
- Alternative "style memo" approach: record bullet markers and table separators before serialization and restore them afterward (on top of a lossy Tiptap serializer) — [DesktopCommanderMCP write-up](https://instagit.com/wonderwhy-er/DesktopCommanderMCP/how-does-the-built-in-markdown-editor-work-in-file-previews/)
- The Obsidian/CM6 decoration model keeps the document as text and renders widgets on top (see section 2) — [Obsidian docs: Decorations](https://docs.obsidian.md/Plugins/Editor/Decorations)
- Logseq DB Markdown Mirror (DB → MD, one-way, stable IDs in comments) is the reverse hybrid: a block DB with a Markdown projection that git can track — [Logseq changelog](https://discuss.logseq.com/t/logseq-db-changelog/30013/37)

### Inferences
- Design patterns that make it work:
  1. Block = top-level mdast node plus its `[start, end)` offsets. Leading and trailing blank lines belong to a separator, not to the block.
  2. Edits splice the source, then reparse incrementally.
  3. Moving a block by drag = cut and paste raw source slices, so the bytes stay identical.
  4. Block conversion rewrites only that node's prefix (`# `, `> `, `- [ ] `).
  5. Unknown syntax (HTML, footnotes, wikilinks, frontmatter) becomes an opaque "raw" block that is edited as text.
  6. Preserve EOL, final newline and per-file style.
  7. Never add IDs to the file. Use content hashes or positions in memory, or opt into `^block-id` like Obsidian if you need references.
- Where it fails: inline databases, synced blocks and real-time CRDT collaboration have no clean representation in Markdown. Products that need them (Logseq DB, Notion, AFFiNE) make a DB canonical.

### Gaps
- I didn't fetch Obsidian's own engineering explanation of Live Preview internals (none appears to exist publicly), and found no quantitative evidence ("X% fewer diff lines").

## 6. Sharing as Markdown

### Takeaway
Sharing as Markdown means one of three things: copy as Markdown, export, or publish. Readers expect plain CommonMark/GFM that renders on GitHub. Product-specific extensions don't render elsewhere: Notion callouts as `<aside>`, Logseq `key::` properties and `id::`, Obsidian wikilinks and `%%` comments.

### Cited Findings
- Notion export emits `<aside>` for callouts, which most renderers don't style. Internal page links and pasted images don't carry over cleanly — [OpenKnowledge: From Notion](https://open-knowledge-docs.preview.inkeep.com/docs/migrate/notion), [DEV migration post](https://dev.to/jtorchia/plain-text-won-i-migrated-my-notes-from-notion-to-markdown-and-lost-more-than-i-expected-46bl)
- Logseq properties make files "unusable" in other editors, according to forum users. Logseq DB plans to improve export and offers a Markdown Mirror — [Logseq forum](https://discuss.logseq.com/t/an-idea-for-a-more-standard-markdown-property-syntax/20073), [Logseq forum: Why DB](https://discuss.logseq.com/t/why-the-database-version-and-how-its-going/26744)
- Logseq listed "no built-in page publishing" as a limitation it wanted to fix — [Logseq forum: Why DB](https://discuss.logseq.com/t/why-the-database-version-and-how-its-going/26744)

### Inferences
- For a git-tracked doc tool, the stored file is already the thing you share, as long as the editor only writes GFM by default and keeps extensions opt-in and degradable: callouts as `> [!NOTE]` GitHub alerts, toggles as `<details>`.

### Gaps
- I didn't research Craft's or Bear's share and publish features, or their "copy as Markdown" fidelity.
