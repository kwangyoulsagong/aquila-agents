# Dev notes (spec / requirement / ADR) alongside AI coding agents — workflows, editor needs, traceability, graphs, indexing

Research date: 2026-11-27. Sources are mostly community blogs, forums, and project docs. Many details come from search-result summaries rather than full-page reads. Those are marked "(search summary)" and should be checked before anyone quotes them verbatim.

## 1. How people use Obsidian / Notion / plain Markdown with Claude Code, Codex, and Cursor

### Takeaway
The dominant pattern is "plain Markdown in a folder that the agent reads directly". People point Claude Code at an Obsidian vault, or keep specs inside the repo (`specs/`, `.kiro/`, `.specify/`, `.taskmaster/docs/`). A root CLAUDE.md or AGENTS.md acts as the contract. Spec-driven development (SDD) frameworks such as Spec Kit, Kiro, BMAD, OpenSpec, Task Master, and ai-dev-tasks all write per-feature folders of Markdown (requirements, design, tasks, with checklists). A whole category of Obsidian plugins now embeds the Claude Code terminal next to notes. That is close to Aquila's niche, from the other direction.

### Cited Findings
**Vault as the agent workspace**
- "Obsidian stores plain text. Claude Code reads plain text. No integration layer needed — just point Claude at your vault folder." Setups range from running `claude` inside the vault, to symlinking a notes folder into a repo, to an MCP server running inside Obsidian (search summary of several guides) — [DEV: starmorph integration guide](https://dev.to/starmorph/obsidian-claude-code-the-complete-integration-guide-8c7); [evomap vault-to-code workflow](https://evomap.ai/blog/obsidian-claude-code-vault-to-code-workflow)
- A 2026 workflow post recommends against exposing the whole vault to the agent. It says to keep the ADR folder separate from personal notes, credentials, and meeting transcripts (search summary) — [evomap](https://evomap.ai/blog/obsidian-claude-code-vault-to-code-workflow)
- Kenneth Reitz (March 2026) runs Claude Code inside a vault of about 467 notes (PARA folders, iCloud, Git via Obsidian Git). His details:
  - A root CLAUDE.md that he treats as an "API contract", with rules like "Do not create new files unless explicitly asked" and "Link liberally between related notes".
  - Consistent frontmatter (`type`, `status`, `date`, `themes`), which he calls an interface for both human and AI navigation.
  - Dataview queries feed Claude's analysis.
  - The graph is mentioned only as the ExcaliBrain plugin. He does not emphasize it.
  - Quotes: "Claude proposes, you dispose." "Search returns documents. Claude Code returns understanding."
  - Source: [kennethreitz.org](https://kennethreitz.org/essays/2026-03-06-obsidian_vaults_and_claude_code)

**CLAUDE.md / AGENTS.md**
- The official Claude Code docs say that if a repo already uses AGENTS.md, you create a CLAUDE.md that contains `@AGENTS.md` and add Claude-specific rules below it. Imported files load into context together with the file that imports them, so imports do not save tokens. External imports trigger an approval dialog the first time — [Claude Code docs: memory](https://code.claude.com/docs/en/memory)
- Doc pages disagree on whether Claude Code reads AGENTS.md natively (search summary) — [code.claude.com/docs/en/claude-md](https://code.claude.com/docs/en/claude-md)
- This repo already uses the CLAUDE.md → `@AGENTS.md` pattern (local observation, `/CLAUDE.md`).

**Spec-driven development frameworks (files on disk)**
- Martin Fowler's site (Böckeler, October 2025) — [martinfowler.com SDD 3 tools](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html):
  - **Kiro** writes `requirements.md`, `design.md`, and `tasks.md` per feature, plus `steering/` (`product.md`, `tech.md`, `structure.md`). Requirements are user stories with GIVEN/WHEN/THEN acceptance criteria. Tasks trace back to requirement numbers (1.1, 1.2) and have "Task in progress" and "View changes" UI controls.
  - **Spec Kit** writes `.specify/` (memory, scripts, templates), a `constitution.md`, and about eight files per `specs/001-…` folder (spec, plan, tasks, research, data-model, api…). It creates a branch per spec and uses checklists as a "definition of done".
  - **Tessl** writes `*.spec.md` files mapped 1:1 to code, plus `KNOWLEDGE.md` and `AGENTS.md`.
- Comparisons describe Kiro as minimizing artifacts and Spec Kit as maximizing them. BMAD is described as a multi-agent "simulated team" (about 19–21 agents) that writes a brief, then a PRD, then stories (search summary, secondary sources, figures vary) — [DEV: Spec Kit vs BMAD vs OpenSpec 2026](https://dev.to/willtorber/spec-kit-vs-bmad-vs-openspec-choosing-an-sdd-framework-in-2026-d3j); [Medium: Kiro / Spec Kit / BMAD guide](https://medium.com/@visrow/comprehensive-guide-to-spec-driven-development-kiro-github-spec-kit-and-bmad-method-5d28ff61b9b1)
- Spec Kit was released in September 2025. Secondary sources put it at about 140k stars by 2026 (approximate) — [GitHub blog](https://github.blog/news-insights/product-news/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/); [buildmvpfast](https://www.buildmvpfast.com/blog/github-spec-kit-140k-stars-spec-driven-coding-hands-on-2026)
- Common PRD → tasks flows (search summary):
  - Task Master runs `parse-prd .taskmaster/docs/prd.txt`, which writes a `tasks.json` and generated task files.
  - snarktank/ai-dev-tasks uses two prompts (create-prd, generate-tasks) and names files `tasks-[feature].md`.
  - Other variants put `tasks.md` next to `prd.md`, or store epics under `.claude/epics/` with acceptance-criteria checklists.
  - Sources: [Task Master AGENTS.md](https://unpkg.com/task-master-ai@0.17.1/assets/AGENTS.md); [ai-dev-tasks](https://docsearch.algolia.com/mcp/docs/repo/snarktank/ai-dev-tasks); [claudecodehq playbook](https://www.claudecodehq.com/playbooks/spec-driven-project-manager)

**Criticism and pushback**
- Böckeler: Kiro turned a small bug into "4 user stories with 16 acceptance criteria". Spec Kit produced "a LOT of markdown files … I'd rather review code than all these markdown files", which she found "very verbose and tedious to review". Agents also ignored research notes and generated duplicate classes — [martinfowler.com](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Scott Logic timed Spec Kit: about 15 minutes to review a 230-line specify output. The review was titled "radical idea or reinvented waterfall" (search summary) — [Scott Logic, November 2025](https://blog.scottlogic.com/2025/11/26/putting-spec-kit-through-its-paces-radical-idea-or-reinvented-waterfall.html)
- A GeekNews recap of an HN thread: one simple feature produced 8 files and 1,300 lines of Markdown. Another commenter wrote specs for 2–3 hours a day and shipped tested features the same day (search summary) — [news.hada.io](https://news.hada.io/topic?id=24400); [HN mirror](https://hn.svelte.dev/item/45610996)

**Obsidian ↔ Claude Code plugins (the reverse of Aquila)**
- Many community plugins embed Claude Code inside Obsidian (search summary of plugin pages):
  - Blackglass: an embedded Claude Code terminal with a vault MCP server.
  - AI Terminal: macOS only; tools let the agent read the open note and selection.
  - Agent MCP: exposes the selection and open editors over MCP.
  - Sidebar Terminal and Terminal Agent Tabs.
  - Claude Code IDE: a WebSocket MCP server, so `/ide` in Claude Code can see open files and the selection, with a "Send to Claude" action.
  - Sources: [Blackglass forum](https://forum.obsidian.md/t/plugin-blackglass-real-embedded-claude-code-terminal-with-built-in-vault-mcp-server/114734); [AI Terminal](https://community.obsidian.md/plugins/ai-terminal); [Agent MCP](https://community.obsidian.md/plugins/agent-mcp); [Claude Code IDE forum](https://forum.obsidian.md/t/claude-code-ide-you-aint-gonna-need-that-terminal-inside-obsidian/112445)

### Inferences
- The audience already lives with "Markdown folder + agent terminal side by side". Obsidian users are bolting terminals onto notes. Aquila can bolt notes onto terminals. The killer link between the two is shared context: the current note or selection becomes agent context.
- Spec files are mostly generated by agents and reviewed by humans. Review ergonomics matter more than authoring: rendered views, collapsing, progress at a glance, diffs since the last review.
- Folder conventions differ by framework (`specs/NNN-*`, `.kiro/specs/*`, `.taskmaster/`, `docs/`). The editor should detect them, not prescribe one.

### Gaps
- No quantitative survey of how many developers use Obsidian vs Notion vs repo Markdown with agents. Notion + MCP use with Claude Code was not researched in depth.
- No YouTube or Reddit threads were read in full. Reddit content came only through blog summaries.

## 2. What they need from the editor

### Takeaway
The evidence points to a short list:
- YAML frontmatter with a small fixed schema (`type`, `status`, `date`, `id`).
- Task checklists with numbering and progress, linked to requirement numbers.
- Wikilinks and backlinks.
- Templates that create the standard spec folder layout.
- Plain diff-friendly files under Git.
- A one-step "give this note or selection to the agent" action.

Requirement IDs are increasingly enforced by tooling: unique, numeric, checked in diffs. ID-aware linking and lookup is a real need.

### Cited Findings
- Frontmatter: Reitz says `type`, `status`, and `date` are the minimum, used by both Dataview and Claude. Templater adds the frontmatter automatically — [kennethreitz.org](https://kennethreitz.org/essays/2026-03-06-obsidian_vaults_and_claude_code)
- Checklists and progress:
  - Kiro's tasks.md links each task to requirement numbers, with in-UI "Task in progress" and "View changes" — [martinfowler.com](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
  - Spec Kit uses checklists as a definition of done — [martinfowler.com](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
  - PRD → tasks workflows produce numbered checkbox task files that people work through while tracking status (search summary) — [ai-dev-tasks](https://docsearch.algolia.com/mcp/docs/repo/snarktank/ai-dev-tasks)
- Requirement IDs and traceability with agents (search summary):
  - cc-sdd (Kiro-style for Claude Code) requires numeric requirement IDs, and its reviewer checks the git diff against the referenced IDs — [DeepWiki cc-sdd](https://deepwiki.com/gotalab/cc-sdd/4.4-requirements-format-and-standards)
  - An EARS-based setup uses a pre-commit hook that rejects duplicate IDs and a post-commit step that regenerates the trace matrix — [agentic-sdlc personas](https://paulasilvatech.github.io/agentic-sdlc-personas/personas/requirements-engineer/)
  - SpecTrace flags unknown IDs in code or tests as errors (SARIF output) — [DEV: SpecTrace](https://dev.to/paladini/trace-ai-coding-changes-to-requirements-with-python-and-sarif-1967)
  - "Stale spec" detection flags specs that were not updated across N commits touching their linked files. Agents are good at mechanical tracing but weak as the final judge of whether a requirement is satisfied — [Towards AI / glukhov](https://glukhov.org/app-architecture/testing-architecture/specs-tests-code-traceability-ai-development/)
  - AWS publishes a sample traceability agent that writes matrices for Kiro, Copilot, and Codex — [aws-samples/sample-aidlc-traceability](https://raw.githubusercontent.com/aws-samples/sample-aidlc-traceability/main/README.md)
  - Kiro + Jira is described as bidirectional traceability — [AWS Builder Center](https://builder.aws.com/content/38dEhy7nUpZcejXRAgc7lgIy8SI/building-enterprise-ready-software-with-kiro-and-jira-the-spec-driven-revolution)
- Send to agent: Obsidian IDE plugins pass the current selection and open files to Claude Code, and have a "Send to Claude" action (search summary) — [forum](https://forum.obsidian.md/t/claude-code-ide-you-aint-gonna-need-that-terminal-inside-obsidian/112445)
- Scoping: people keep the agent away from private notes and expose only ADR or spec folders — [evomap](https://evomap.ai/blog/obsidian-claude-code-vault-to-code-workflow)
- Git: the vault is versioned with Obsidian Git — [kennethreitz.org](https://kennethreitz.org/essays/2026-03-06-obsidian_vaults_and_claude_code)

### Inferences
These are suggested features for Aquila's note editor, drawn from the findings above:
1. Frontmatter as editable properties, with no proprietary format. Write plain YAML in a stable key order to minimize diffs.
2. Checkbox progress per note and per folder (for example "tasks.md 7/12"), parsed live, because agents tick boxes from the terminal.
3. Recognize requirement-ID patterns (`FE-REQ-030`, `1.2`, `[impl->req~x~1]`). Then:
   - hover or jump to the definition;
   - show "referenced in" lists that span notes, code (grep), commits, and sessions;
   - warn on unknown or duplicate IDs.
4. "Send note / selection / ID to session": paste `@path` or the text into a chosen pty.
5. Templates for Spec Kit, Kiro, ADR, and PRD → tasks layouts.
6. File-change awareness: when an agent edits a note, show what changed since the last review. This answers the "too much Markdown to review" complaint.
7. Folder scoping: a per-project notes root that maps to what the agent can see.

### Gaps
- No direct user studies on "send note to agent" usage. The evidence is the existence of plugin features, not usage data.
- No evidence was found on linking notes to agent session IDs (Aquila-specific opportunity, unvalidated).

## 3. Requirement traceability in docs-as-code: which views get used

### Takeaway
Docs-as-code traceability tools give the same few views:
- a filtered table (needtable / StrictDoc table);
- a trace matrix (forward and backward);
- coverage reports that show uncovered requirements, sometimes as pie or bar charts;
- flow / link diagrams (needflow);
- build-breaking constraint warnings.

The practical core is coverage gaps plus code tags. OpenFastTrace's model of comment tags in code feeding an HTML tracing report is used by real projects such as Eclipse Ankaios. No usage-frequency data was found.

### Cited Findings
- Sphinx-Needs directives include needtable, needflow, needpie, needbar, needlist, needgantt, needsequence, needreport, needextend, and needarch. The descriptions below are inferred from the directive names on the index page — [sphinx-needs docs](https://sphinx-needs.readthedocs.io/en/latest/)
- Sphinx-Needs can check field values and link constraints, and can warn or stop the build. It uses RST directives (`req::`, `spec::`, `needtable::`). StrictDoc was inspired by Sphinx-Needs and started as a Doorstop fork that was later rewritten. Sphinx-Needs and StrictDoc keep one file per document; Doorstop keeps one file per requirement (search summary) — [StrictDoc FAQ](https://strictdoc.readthedocs.io/en/latest/strictdoc_02_faq.html)
- StrictDoc: parent-child links enable "Requirements Traceability and Documentation Coverage". It has a traceability matrix screen and forward and backward matrices — [StrictDoc traceability matrix](https://strictdoc.readthedocs.io/en/latest/traceability_matrix.html); [StrictDoc user guide](https://strictdoc.readthedocs.io/en/stable/strictdoc_01_user_guide.html)
- Melexis sphinx-traceability-extension generates matrices and coverage pie charts, including test pass/fail coverage — [Melexis docs](https://melexis.github.io/sphinx-traceability-extension/requirements.html)
- OpenFastTrace: coverage tags go in source comments (full and short formats) and produce a human- or machine-readable tracing report. Ankaios uses `// [impl->swdd~this-is-a-requirement~1]` and generates `req_tracing_report.html` showing the coverage state — [OFT user guide](https://github.com/itsallcode/openfasttrace/blob/main/doc/user_guide.md); [Ankaios requirement tracing](https://eclipse-ankaios.github.io/ankaios/0.5/development/requirement-tracing)
- Elektrobit case: OFT is used to debug tracing chains (title only, not read) — [OFT wiki](https://github.com/itsallcode/openfasttrace/wiki/OFT-helps-debugging-tracing-chains-at-Elektrobit)

### Inferences
- For a lightweight dev-notes app, the high-value subset is:
  1. a requirements table filtered by status;
  2. "uncovered" (an ID with no code, test, or task reference);
  3. "orphan references" (an ID used but not defined).

  The full V-model matrices and Gantt views are overkill for this audience.
- The coverage view is computable with an index of IDs plus a ripgrep over the repo. It needs no custom DSL. Adopting the OFT-like `impl->` tag syntax as an optional pattern would make it interoperable.

### Gaps
- No usage surveys showing which sphinx-needs or StrictDoc views users actually open. Requiem was not researched.

## 4. Knowledge-graph features in dev tools: useful or eye candy?

### Takeaway
For notes, the community consensus is:
- the global graph is mostly aesthetic and degrades as notes grow;
- the local (1–2 hop) graph and filtered or colored graphs have real uses: orphans, clusters, untagged notes, 2-hop discovery.

For code, "knowledge graphs" are valuable as machine-facing MCP indexes that cut agent token and tool-call use. Their value is not as pictures for humans, and the numbers are mostly self-reported by vendors.

### Cited Findings
- Obsidian forum ("What's the point of the graph view?", 2023–24):
  - Uses: spotting untagged notes as "an outer ring"; tracking how far a migration has got; the local graph is "much more intuitive"; filtered graph searches saved as bookmarks.
  - Criticisms: "never seen the point … other than 'hey look at this!'"; nodes move on every load and cannot be pinned; "no consistency in the actual graph".
  - Source: [forum.obsidian.md/t/71316](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- Other forum users: "the full graph became completely useless as the number of notes has grown". The global graph gives the "shape" of the vault, and the local graph finds 2-hop links. ExcaliBrain and Persistent Graph are suggested as more structured alternatives (search summary) — [forum: You All Say the Graph Is Useless](https://forum.obsidian.md/t/you-all-say-the-graph-is-useless-let-me-show-you-how-to-use-it/116738); [Zettelkasten forum](https://forum.zettelkasten.de/discussion/comment/8741/)
- Defense: [Eleanor Konik, "It's Not Just a Pretty Gimmick"](https://www.eleanorkonik.com/its-not-just-a-pretty-gimmick-in-defense-of-obsidians-graph-view)
- Reitz's agent workflow does not rely on the graph. It relies on frontmatter, links, and Claude analysis — [kennethreitz.org](https://kennethreitz.org/essays/2026-03-06-obsidian_vaults_and_claude_code)
- Code graphs for agents (vendor benchmarks, search summary):
  - Codegraph (tree-sitter + SQLite over MCP) reports about 57–62% fewer tokens and 88–94% fewer tool calls. One example is VS Code going from 2.8M to 601k tokens per run (Opus, median of 4 runs).
  - Graphify claims 71.5x fewer tokens per query and tags each edge as extracted, inferred, or ambiguous, but building the graph costs LLM tokens.
  - Sources: [Medium: codegraph](https://medium.com/kd-agentic/codegraph-the-open-source-knowledge-graph-that-makes-ai-coding-tools-dramatically-cheaper-190f8b89f8a7); [tokensave/codegraph README](https://docs.rs/crate/tokensave/4.1.6/source/codegraph/README.md)
  - Academic: Codebase-Memory (a tree-sitter knowledge graph over MCP) matches or exceeds the baseline explorer on 19 of 31 languages — [arXiv 2603.27277](https://arxiv.org/pdf/2603.27277)
  - The LeanKG harness says its own results are best-case and depend on the model — [leankg cross-tool benchmark](https://docs.rs/crate/leankg/latest/source/docs/cross-tool-benchmark.md)

### Inferences
- Do not make a force-directed global graph the hero feature. Make it:
  - local by default (current note ±2 hops);
  - filterable by type, status, or folder;
  - stable (pinned or cached layout);
  - actionable (click to open, highlight orphans and unresolved links, color by status).
- The more defensible "graph" value for Aquila is structural lists: backlinks, unresolved links, orphans, and requirement → task → code coverage. These could also be exposed to the agent (for example as a file or MCP), mirroring the code-graph MCP trend.

### Gaps
- No controlled study of human productivity with note graphs. All evidence is anecdotal or forum-based.
- Code-graph token savings have no independent reproduction beyond one arXiv paper.

## 5. Indexing performance expectations and techniques

### Takeaway
Users expect 1k–10k Markdown notes to feel instant. Obsidian is generally fine at about 9k notes, but shows problems at about 10k+:
- typing stalls caused by full-vault rescans on the main thread;
- startup re-indexing;
- slowness at 12k notes for some users.

The known fixes are a persistent metadata cache (frontmatter and links only, not bodies), incremental per-file updates, debouncing or batching, and moving work off the renderer main thread.

### Cited Findings
- Obsidian 1.13.7 (August 2026, Windows, about 10,500 files): a renderer stall of about 280 ms every about 2.0 s while typing.
  - The CPU profile puts 88.8% in `getAllPropertyInfos()` and 8% in `updatePropertyInfoCache()`. The work runs on every metadata-cache "finished" event and scans the whole vault on the main thread.
  - The reporter proposed per-file incremental updates, batching or debouncing, or a worker. A maintainer said a fix was lined up.
  - Source: [forum 117693](https://forum.obsidian.md/t/performance-280-ms-renderer-stall-every-2-seconds-in-large-vault-caused-by-getallpropertyinfos/117693)
- Startup re-indexing of the entire vault on every launch (macOS, 1.1.16) — [forum 95724](https://forum.obsidian.md/t/reindexes-entire-vault-every-time-on-obsidian-startup/95724)
- About 98k files: vault load took about 316 s and content indexing about 40 min. A 113k-file vault freezes at about 97k (search summary) — [forum: Instagram data limits](https://forum.obsidian.md/t/testing-obsidians-limits-performance-advice-needed-for-10-years-of-instagram-data/116296); [forum: maximum number of notes](https://forum.obsidian.md/t/maximum-number-of-notes-in-vault/1509?page=5)
- Anecdotes: "12,000 notes … daily operations can feel sluggish" vs "over 9000 densely linked notes with little to no performance issues" (search summary) — [forum 1509](https://forum.obsidian.md/t/maximum-number-of-notes-in-vault/1509?page=2)
- IndexedDB-related problems: 100% CPU from excessive IndexedDB access on vault open, and slow mobile load because transactions are not flushed — [forum 62180](https://forum.obsidian.md/t/bug-opening-a-vault-causes-excessive-access-to-indexeddb-leveldb-resulting-in-100-cpu-usage/62180); [forum 88470](https://forum.obsidian.md/t/unpractical-vault-load-time-for-large-vaults-on-mobile-indexeddb-transactions-are-not-flushed-to-disk/88470)
- The Advanced Metadata Cache plugin keeps backlink and link indexes that core "rebuilds on every call". The author says core scans every note for each backlink query (plugin author's claim) — [forum 118881](https://forum.obsidian.md/t/plugin-advanced-metadata-cache-faster-backlinks-and-autocomplete-on-big-vaults/118881)
- Dendron's `.dendron.cache.json` caches per-note metadata (frontmatter and links), not bodies. It is read at startup and claims "over 5x improvements of initialization times for workspaces with over 10k notes" (unverified). Dendron also runs a perf-test suite with generated notes — [Dendron cache note](https://wiki.dendron.so/notes/93022442-b49b-4510-b695-e10d8651ecfe); [Dendron performance testing](https://docs.dendron.so/notes/seniincr7Th0cZnc)
- How Obsidian's internal indexing works is opaque. Users cannot find documentation — [forum 81865](https://forum.obsidian.md/t/obsidian-internal-file-indexing-data/81865)

### Inferences
These are engineering targets for Aquila's note index (the current branch touches `electron/graph/*`):
1. Index in the main or utility process, not the renderer. Never rescan the whole vault on a single-file change.
2. Persist a metadata cache keyed by path + mtime + size, holding frontmatter, links, headings, task counts, and IDs. On startup, re-parse only changed files.
3. Debounce watcher events and batch the IPC deltas to the renderer.
4. Make derived aggregates (property lists, backlink maps, coverage) incremental, not recomputed per event. Obsidian's 280 ms stall is the anti-pattern.
5. A reasonable bar: under 1 s cold for 1k notes, a few seconds for 10k, and under about 50 ms per incremental edit. These are inferred targets, not sourced benchmarks.

### Gaps
- No published engineering write-up from Obsidian on its indexer internals (workers, IndexedDB schema).
- No solid cold-index benchmarks for 1k/10k notes from Obsidian, Logseq, Foam, or Zed / VS Code Markdown tooling.
