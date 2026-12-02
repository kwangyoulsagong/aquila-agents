# Graph and relationship views in personal knowledge / note tools

Research date: 2026-12-01. Sources are official docs where available. Otherwise they are forum threads and third-party reviews, labeled as such. About 17 tool calls were used, so coverage of Tana, Mem, Reflect, Dendron and Notion is thinner than coverage of Obsidian, Logseq, Capacities, Anytype and Roam.

## Q1. Obsidian: global vs local graph (defaults, filters, groups, depth) and what users actually use

### Takeaway
Obsidian ships two graphs. The global graph shows every note in the vault. The local graph shows only the notes connected to the active note, with a depth slider. Both share the same filters, groups, display and force settings. Forum evidence keeps saying the same thing: the global graph is called "pretty but useless," especially as vaults grow. The local graph and a few hygiene uses (spotting orphans or untagged notes) get the real, though occasional, use.

### Cited Findings
**Official behavior (current docs)**
- The global graph opens with the command "Graph view: Open graph view". The local graph opens with "Open local graph". Settings sit behind a cog in the upper-right of the graph pane. — [Obsidian Help: Graph view](https://obsidian.md/help/plugins/graph)
- The global graph shows all notes in the vault. The local graph "shows you notes connected to the active note". It has all the global settings plus a depth slider, and each extra level adds the neighbors of the previous level's notes. — [Obsidian Help: Graph view](https://obsidian.md/help/plugins/graph)
- Filters: search files, Tags (show/hide), Attachments (show/hide), "Existing files only" (hides links to notes that don't exist yet), Orphans (show/hide notes with no links). Files matching the user's Excluded-files patterns never appear. — [Obsidian Help: Graph view](https://obsidian.md/help/plugins/graph)
- Groups color-code nodes by search query ("distinguish them from each other using color"). Display options: arrows, text fade threshold, node size, link thickness, and "Animate", a time-lapse by creation time. Forces: center, repel, link force, link distance. There is a "Restore default settings" button. — [Obsidian Help: Graph view](https://obsidian.md/help/plugins/graph)
- The docs do not state the local graph's default depth. — [Obsidian Help: Graph view](https://obsidian.md/help/plugins/graph)

**What users report (forum, 2023–2024)**
- In the thread "What's the point of the graph view? (How are you using it?)" (started 14 Nov 2023, replies to Jul 2024), the opening poster calls the global graph "a bunch of dots which represent notes and tags, but you can't actually do anything with it". The same poster's one real use is that untagged notes "appear as an outer ring orbiting all the tagged notes, making them easier to identify." — [Obsidian Forum #71316](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- Same thread: the local graph is "much more intuitive to use" (Edmund). Another user (bobdoto) finds the local graph helpful "when I need it to be (which isn't often)". Others have it "switched off" (CarolineMathieson) or disabled it as non-visual (AlanG). One user found themselves "spending more time tweaking the graph criteria than optimizing my vault" (writtenfool). Another said "Obsidian's default graph is non-functional because there is no consistency in the actual graph" (zhMGjFoyz). The minority view: one user called the graph "the most important pillar of my vault" (jhidalgochacon). — [Obsidian Forum #71316](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- Other forum threads, per search snippets I did not fully read: a long-time user says the full graph became "completely useless" as their note count grew, so they rely on the local graph. A "Graph Update" thread sums it up as pretty but not efficient. Another thread reports the graph freezing on large vaults. — [Graph Update](https://forum.obsidian.md/t/graph-update/101944); [Graph view doesn't work for a large vault](https://forum.obsidian.md/t/obsidian-graph-view-doesnt-work-for-a-large-vault/106287.md); [Just tried graph view for first time in half a year](https://forum.obsidian.md/t/just-tried-graph-view-for-first-time-in-half-a-year-and/41288)
- Counterpoint thread: "You All Say the Graph Is Useless, Let Me Show You How to Use It". It argues the graph works once filtered with search operators such as excluding paths or tags (from the search snippet). — [Obsidian Forum #116738](https://forum.obsidian.md/t/you-all-say-the-graph-is-useless-let-me-show-you-how-to-use-it/116738)
- Plugins users reach for instead of, or on top of, the core graph include Persistent Graph (saves node positions) and ExcaliBrain (a structured, typed-relation view). Bookmarks also come up as an alternative (search snippet). — [Obsidian forum search results, Graph Update thread](https://forum.obsidian.md/t/graph-update/101944)
- Other users ask for node pinning so the graph would "be more functional as a cork board". This points toward a spatial or canvas model rather than a force-directed one. — [Obsidian Forum: Visual/Spatial note taking FR](https://forum.obsidian.md/t/visual-spatial-note-taking-whiteboard-mind-map-concept-map/32346/70)

**Critiques from writers and bloggers (not Matuschak, Appleton or Milo, whom I could not source)**
- Curtis McHale says most people get little more from the graph view than "a pretty image to share" and calls it a jumbled mess. He also relays Mark McElroy's counter-advice: look at large clusters for recurring interests, and click around for serendipitous links. — [curtismchale.ca](https://curtismchale.ca/?p=26307)
- A Medium essay argues the graph view "often serves as a distraction" and that a knowledge graph "will only provide value on a small scale". — [The Seductive Power of Knowledge Graphs](https://medium.com/@jeffreywebber_/the-seductive-power-of-knowledge-graphs-b4928b7f1a92)
- Zettelkasten forum commenters split the views. The full graph has "mostly only aesthetic value", while a graph of the incoming and outgoing notes for the current note helps with "remembering the context of the note". — [Zettelkasten forum](https://forum.zettelkasten.de/discussion/comment/17617)
- Eleanor Konik notes the graph shows connections but not a document's age or how often it is read or edited, so it misses the signals that matter for revisiting notes. — [Eleanor Konik](https://www.eleanorkonik.com/p/extract-value-from-the-process-layer)

### Inferences
- The steady pattern is: global graph equals novelty or aesthetics, while the local or contextual graph equals occasional utility. The useful global-graph tasks are hygiene tasks (finding orphans and untagged notes, seeing clusters). They depend on filters that users find fiddly.
- The global graph's value falls as the note count rises (noise, performance). An app whose note base grows over time should not make the global hairball the entry view.

### Gaps
- No official Obsidian usage statistic for the graph view. Obsidian launched a "State of Obsidian" survey in October 2026 with a report promised by year-end. It may contain plugin or feature usage data, but I found no published results. — [Obsidian blog: 2026 Obsidian October](https://obsidian.md/blog/2026-obsidian-october/)
- I could not source statements by Nick Milo, Andy Matuschak or Maggie Appleton on graph views in this session.
- The default depth of the local graph is not stated in the docs.

## Q2. Relationship views and entry points in other tools (Logseq, Roam, Heptabase, Tana, Capacities, Reflect, Mem, Notion, Anytype, Foam/Dendron)

### Takeaway
Almost every tool opens on something other than a graph. Logseq and Roam open on today's journal or daily note. Heptabase centers on whiteboards. Notion and Anytype open on pages or objects. Relationships show up mainly as backlinks ("Linked References") at the bottom of each page. The graph is a secondary view, reached from a sidebar item, a per-object toggle, or a command.

### Cited Findings
**Logseq**
- Logseq opens the Journals page on startup by default ("If not specified, Logseq default opens journals page on startup", per config). A new journal page is created each day. — [docs.logseq.com](https://docs.logseq.com/); [Logseq forum: getting started with Journals](https://discuss.logseq.com/t/how-to-get-started-with-logseqs-journals-page/8432)
- Linked references are tuned in config, for example `:ref/default-open-blocks-level 2` and `:ref/linked-references-collapsed-threshold 50` (from search snippets of a config gist). In the DB version, nodes have Linked References and Unlinked References sections. — [Logseq docs: db-version](https://raw.githubusercontent.com/logseq/docs/master/db-version.md)
- The graph view shows only page-to-page links, not block mentions. So a journal-centric workflow (meeting notes in daily journals that mention people and projects) produces a sparse, misleading graph. A forum reply argues showing indirect links "would get too noisy even faster than it already gets". It recommends moving durable knowledge to its own page, while the poster relies on per-page linked references instead (July 2024; replier not marked as staff). — [Logseq forum #28136](https://discuss.logseq.com/t/confusion-about-the-graph-view-whats-the-point-of-it-if-you-rely-on-blocks-and-journals/28136)
- A community reply (not staff) in the same discussion area says the graph view is not meant to be that useful and is "just a nice visualization" (search snippet). — [Logseq forum #28136/2](https://discuss.logseq.com/t/confusion-about-the-graph-view-whats-the-point-of-it-if-you-rely-on-blocks-and-journals/28136/2)

**Roam Research** (third-party guides, not official docs)
- Roam opens on the Daily Notes page for today, and a new page is created automatically each day. The left sidebar has Daily Notes, Graph Overview (a map of all pages) and All Pages (a list sorted by recency by default). — [The Sweet Setup: beginner's guide to Roam](https://thesweetsetup.com/a-thorough-beginners-guide-to-roam-research/); [Ness Labs: Roam beginner guide](https://nesslabs.com/roam-research-beginner-guide)
- Every page ends with Linked References and Unlinked References, which are the primary relationship surface. — [SitePoint: Roam beginners guide](https://www.sitepoint.com/roam-research-beginners-guide/)

**Heptabase**
- Its core surface is user-arranged whiteboards of cards. Connections are built by hand (card links, arrangement on the whiteboard) rather than computed into a force graph. — [Fabric comparison: Notion vs Heptabase](https://fabric.so/comparison/notion-vs-heptabase) (third party)
- Heptabase has a "Map" that gives an overview of whiteboards. The changelog says grid and snap settings "now apply to all whiteboards and the Map". A whiteboard mini map shipped in v1.112.0 (2026-09-23). — [Heptabase changelog](https://wiki.heptabase.com/changelog); [Heptabase roadmap](https://wiki.heptabase.com/roadmap)
- I found no official Heptabase post explaining why it chose whiteboards over a force-directed graph.

**Capacities**
- Graph view is a toggle in the top right of the window or a "graph" command. It follows whatever is open on the left side. Filters by object type, a simplified layout and PNG export are available. — [Capacities docs: Graph view](https://docs.capacities.io/reference/graph-view)
- Current FAQ: on desktop and tablet, "use Graph in the left sidebar for a diagram of the whole space". There is no full-space graph on phone. "When the left side shows one object, the graph centres on that object", with Show more and Show less to expand. Hub objects can be hidden "so the graph is easier to read". Above 24 objects the simplified view is required because "the graph is too big". — [Capacities FAQ: full graph view](https://docs.capacities.io/faq/editing/full-graph-view)
- Conflict: an earlier version of the same FAQ, quoted in search snippets, said "Capacities does not have a full space graph view. It is a local graph view only of objects." This suggests Capacities started local-only and later added a full-space graph. The live page now describes the full-space graph. — [Capacities FAQ (current)](https://docs.capacities.io/faq/editing/full-graph-view)

**Anytype**
- Every object has a graph icon at the top that switches that object to Graph view (per object, contextual). Display options (titles, arrows) sit behind a gear. A Chinese docs page says graph is unavailable on mobile (not verified in the English docs). — [Anytype docs: Graph](https://doc.anytype.io/anytype-docs/basics/graph)
- A community poll (Sep 2023) asked "Is graph view part of your workflow?". The page shows no vote tally. Replies split: "the graph view is almost completely useless", "the existing graph is an unusable chaos", "until tags are included in the graph, I don't really use it", and one user who prefers Obsidian's local graph. Others rely on it to trace related objects or to see how busy a journal date is. Recurring requests: filtering, saved views, local graphs, editable previews, a tree layout and pinned positions. — [Anytype community poll](https://community.anytype.io/t/poll-is-graph-view-part-of-you-workflow-if-so-how-do-you-use-it/10912); [Anytype Graph-View tag](https://community.anytype.io/tag/Graph-View)

**Foam (VS Code)**
- The graph opens only on command ("Foam: Show Graph"). Nodes are notes and tags, and node size grows with connection count. It offers hover highlighting, auto-centering on the current note, and filters for note type, tag and attachments. Nodes can be styled via `foam.graph.style` and frontmatter `type`. The main surfaces are the editor plus backlinks. — [Foam docs: graph visualization](https://foambubble.github.io/foam/user/features/graph-visualization)

**Tana, Reflect, Mem** (third-party or user-board sources only)
- Tana is built as a graph of nodes and has a graph view of nodes and relations. Reviewers treat it as a display feature, not the main workspace, which is the outliner, supertags and today node. — [DEV: Tana review](https://dev.to/pickuma/tana-review-an-outliner-based-pkm-tool-that-thinks-in-graphs-8l8)
- Reflect has a graph built from backlinks. A user on Reflect's own feature-request board calls the graph its weakest feature and asks for hover highlighting of connected notes. — [Reflect roadmap feature request](https://roadmap.reflect.app/feature-requests/p/in-graph-when-mouseover-a-mode-indicate-connected-notes)
- I found no graph view for Mem. It is positioned as AI-first, surfacing related notes without manual linking or folders. — [Mem: Mem vs Reflect](https://get.mem.ai/guides/mem-vs-reflect-compared)

**Notion**
- Notion has no native graph view. Backlinks exist but are hidden by default behind a "backlinks" button under the page title. Relations live as database relation properties. — [Ness Labs: Notion backlinks](https://nesslabs.com/notion-backlinks)
- Users fill the gap with third-party graph tools: Graphify (built from @mentions, database relations and links, and labeled by Notion as not supported or maintained by Notion), Neuron for Notion, and the open-source notion-graph. Product Hunt commenters claim Notion said it won't build a network graph, but they give no source, so this is unverified. — [Notion: Graphify connection](https://www.notion.com/connections/graphify); [Neuron for Notion](https://www.producthunt.com/products/neuron-for-notion); [notion-graph issue](https://www.github.com/dominiquegarmier/notion-graph/issues/17)

**Dendron**
- Not researched in this session (gap). Dendron's 2021 new-user survey exists but I did not read it. — [Dendron 2021 survey](https://dev.to/dendron/2021-dendron-new-user-survey-results-1736)

### Inferences
- The industry default entry point is temporal (today's journal or daily note, recents) or the current document. Relationships are shown in context as backlinks at the bottom of the page or a contextual graph centered on the current object. The global graph is consistently a secondary sidebar item or command.
- Tools that took design positions moved toward contextual or structured views: Capacities' object-centered graph with type filters and forced simplification above 24 nodes, Anytype's per-object toggle, and Heptabase's hand-arranged spatial whiteboards.

### Gaps
- No official Logseq, Roam, Tana or Reflect docs were read directly. Roam details come from third-party guides.
- No Heptabase or Notion product post explains their reasoning.

## Q3. Did any tool remove, de-emphasize or redesign its graph view, and why? Are there product posts on backlinks, daily notes or recents as primary surfaces?

### Takeaway
I found no clear case of a tool removing its graph view. The evidence shows de-emphasis by design: graphs sit behind toggles or commands, are scoped to the current object, and are simplified when large. Capacities shows a visible redesign path: local-only at first, then a full-space graph with forced simplification and hub hiding. I did not find explicit product essays defending backlinks or daily notes as primary surfaces. That position is shown by the defaults themselves.

### Cited Findings
- Capacities' FAQ moved from "does not have a full space graph view... local graph view only" (older text quoted in search snippets) to describing a full-space graph in the left sidebar. It forces a simplified view above 24 objects and lets users hide hub objects for readability. — [Capacities FAQ](https://docs.capacities.io/faq/editing/full-graph-view)
- Logseq's graph ignores block references, so it is effectively de-emphasized for its core journal workflow. Community advice points users to linked references and to restructuring notes. — [Logseq forum #28136](https://discuss.logseq.com/t/confusion-about-the-graph-view-whats-the-point-of-it-if-you-rely-on-blocks-and-journals/28136)
- Heptabase is investing in the whiteboard and Map (mini map in v1.112.0, 2026-09-23) rather than a computed graph. — [Heptabase roadmap](https://wiki.heptabase.com/roadmap)
- Notion has never shipped a native graph, and backlinks are hidden by default. — [Ness Labs: Notion backlinks](https://nesslabs.com/notion-backlinks)
- No evidence that Heptabase removed a graph or map. Its Map is still active per the changelog. — [Heptabase changelog](https://wiki.heptabase.com/changelog)

### Inferences
- Across these tools the "redesign" direction is: contextual over global, a capped node count or simplification, filtering by type, and user-controlled layout (pinning, whiteboards). These line up with the most common user complaints: noise at scale, no persistent positions, fiddly filters.

### Gaps
- No product blog posts found explaining a de-emphasis decision. A more targeted search of the Heptabase, Capacities and Tana blogs and changelogs might find some.

## Q4. Quantitative evidence on graph view usage frequency

### Takeaway
I found no reliable published statistic on how often graph views are used in any note tool. The available evidence is qualitative: forum threads and an Anytype poll whose vote tally isn't visible.

### Cited Findings
- No published Obsidian figure. The "State of Obsidian" survey (October 2026) promises a public report by year-end, which may include feature usage. — [Obsidian blog: 2026 Obsidian October](https://obsidian.md/blog/2026-obsidian-october/)
- A third-party Obsidian stats roundup contains no graph view metric and notes that Obsidian doesn't publish detailed metrics. — [Fueler: Obsidian statistics 2026](https://fueler.io/blog/obsidian-usage-revenue-valuation-growth-statistics)
- The Anytype poll "Is graph view part of your workflow?" (Sep 2023) shows no vote counts on the fetched page, and replies are mixed. — [Anytype community poll](https://community.anytype.io/t/poll-is-graph-view-part-of-you-workflow-if-so-how-do-you-use-it/10912)
- A 2022 Obsidian forum post sought respondents for a UI-usage survey. I found no results from it. — [Obsidian forum: UI survey](https://forum.obsidian.md/t/studying-user-interfaces-and-looking-for-people-to-fill-out-a-survey-on-how-they-use-obsidian/32316)

### Inferences
- Without quantitative data, the strongest signal is how consistent the qualitative pattern is across tools (Obsidian, Logseq, Anytype, Reflect): global graphs get praise for looks and complaints about utility. Contextual or local graphs and backlinks are what users describe actually using.

### Gaps
- No usage telemetry from any vendor. No large-sample survey on graph view frequency. Check the State of Obsidian 2026 report once it is published.
