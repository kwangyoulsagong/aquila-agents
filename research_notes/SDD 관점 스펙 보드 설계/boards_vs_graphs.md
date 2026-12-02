# Boards vs graphs: which visual forms work for tracking specs and their traceability

Scope note: about 15 searches and fetches. Most claims come from vendor docs, academic abstracts and forum threads. Some findings come from search-result summaries and not from a full read of the source. Those are marked "(snippet-level)" and should be checked before anyone quotes them as firm.

## 1. How requirements-traceability tools present traceability (primary vs secondary views)

### Takeaway
The established RM/ALM tools put traceability in **tables, trees and matrices**: rows of items, with upstream and downstream links shown as columns or levels. Each also gives a **coverage number** and a **suspect-link flag**. Diagram views exist, but they are drill-in or overview tools. They show coverage per *relationship rule* or *item type*, not a free graph of every item, and they send the user back to a table to fix gaps.

### Cited Findings
- **Jama Connect, Live Trace Explorer.** It builds a diagram from an item chosen in the Project Tree and opens it in a new tab. Its purpose is to "help you easily evaluate coverage, address any gaps, and proactively manage associated risks." It measures two things. Completeness is "the coverage percentage of the items in the diagram." Quality: "By looking at suspect links, we can measure the validity of your coverage." The diagram "shows the overall trace score as well as any gaps between product requirements and related test cases." — [Jama help: Live Trace Explorer](https://help.jamasoftware.com/ah/en/manage-content/coverage-and-traceability/live-trace-explorer.html)
- Jama's Trace Score is the 0–100% share of the expected relationships that exist, under the project's relationship rules. Each rule has its own coverage %. Clicking a rule opens **Trace View**, filtered to that set of items, where gaps get fixed (snippet-level). — [Jama help: Live Trace Explorer](https://help.jamasoftware.com/ah/en/manage-content/coverage-and-traceability/live-trace-explorer.html), [Jama datasheet](https://jamasoftware.com/media/2024/08/live-trace-explorer-datasheet.pdf)
- Admins must enable Live Trace Explorer per organization and per project. A 2025 Jama video still called it beta. Filtering at launch worked only on picklist fields (snippet-level). So the diagram is an opt-in add-on, and **Trace View / Coverage Explorer** remain the core views. — [Jama: LTE beta page](https://help.jamasoftware.com/ah/en/manage-content/coverage-and-traceability/live-trace-explorer---beta.html), [Jama Features in Five: LTE](https://www.jamasoftware.com/blog/jama-connect-features-in-five-live-trace-explorer/)
- Jama support compares the two core views. Trace View shows upstream and downstream related items and missing downstream coverage, and you can edit relationships inline to fix gaps. Coverage Explorer shows downstream coverage only, across sets, folders or filters (snippet-level). — [Jama support: Trace View, Coverage Explorer, Impact Analysis (Oct 2025)](https://support.jamasoftware.com/hc/en-us/articles/40781365974541-Using-Trace-View-Coverage-Explorer-Impact-Analysis-in-Jama-Connect), [Jama help: Trace View](https://help.jamasoftware.com/en/manage-content/coverage-and-traceability/trace-view.html)
- **Codebeamer (PTC), Traceability Browser.** "essentially a table that correlates any number of sets of any trackers or tracker types in a desired order and visualizes the dependencies." Each level shows ancestors or descendants and can filter by reference type. It "shows the suspected links, displaying the suspected badge behind the summary." Presets can be saved per project. There are also a **Traceability Tree View** (upstream and downstream references in one row per item; the docs advise at most 3–4 fields per level) and a **Traceability Table View**. — [Codebeamer Traceability Browser](https://support.ptc.com/help/codebeamer/r2.1/en/codebeamer/user_guide/9925267.html), [Tree View](https://support.ptc.com/help/codebeamer/r3.0/en/codebeamer/user_guide/6984636.html), [Table View](https://support.ptc.com/help/codebeamer/r3.0/en/codebeamer/user_guide/6984601.html), [PTC how-to](https://www.ptc.com/en/resources/alm-on-demand/how-to-traceability-browser)
- **Polarion (Siemens).** It has a **Traceability Matrix** that shows coverage results from the last test run for each design and verification requirement in one document, opened from the Reports menu. — [Polarion 19.2 docs: Traceability Matrix](https://docs.plm.automation.siemens.com/content/polarion/19.2/help/en_US/user_and_administration_help/user_guide/ic_verification_assistant/traceability_matrix.html)
- **ReqView.** Coverage gaps are found by *filtering the requirements table* for missing incoming links, and multi-level coverage reports come from templates. ReqView contrasts its live traceability views with static Excel RTMs: in Excel, users "must jump between multiple traceability matrices" to follow coverage down to design. — [ReqView: Analyze Requirements Coverage](https://reqview-homepage.netlify.app/blog/2017-09-13-tips-requirements-coverage-gaps), [ReqView: RTM for Systems Engineers](https://reqview-homepage.netlify.app/blog/requirements-traceability-matrix)
- **Doorstop** (Git-based, plain-text RM). Dependent items are flagged **suspect** when a linked parent changes. A reviewer then confirms and runs `doorstop clear`, which clears links but not references. Its main outputs are published documents and lists, not graphs. — [Xen FuSa SIG Doorstop deck](https://lists.xen.org/archives/html/fusa-sig/2020-04/pdfAMhPUA51m1.pdf), [Doorstop docs](https://doorstop.readthedocs.io/en/latest/gen/REQ.html), [Doorstop GitHub](https://github.com/michaelnt/doorstop)
- **Requiem** is a newer text-based RM tool. It records content **fingerprints** on links, flags requirements for review on a fingerprint mismatch, and has `req accept` and `req suspect`, the latter meant for CI. In other words, a "needs review" queue that CI can check. — [Requiem: review workflows](https://danieleades.github.io/requiem/maintaining/review-workflows.html)
- **MathWorks Simulink Requirements** frames its workflow as "identify and address traceability gaps" through matrices and filters (snippet-level). — [MathWorks: identify and address traceability gaps](https://www.mathworks.com/help/slrequirements/gs/identify-and-address-traceability-gaps.html)
- **In practice**, Maalej's survey, as cited in the traceability "Grand Challenges" paper, found trace matrices the most common way to enter and show trace data, and also found that they get hard to use as systems grow (snippet-level). — [Grand Challenges of Traceability: The Next Ten Years (arXiv 1710.03129)](https://arxiv.org/pdf/1710.03129)

### Inferences
- The tools share one pattern. The **primary view is a filtered list or table of items with link columns, a coverage %, and suspect badges.** Graph or diagram views are secondary. They summarize at the level of types and rules, or they are an entry point that drills back into the table.
- Two ideas recur in every mature tool and carry over directly to an agent-spec board: the **"suspect" state** (a parent changed, so the child needs review) and **"coverage gap"** (an expected link is missing). Both fit naturally into an attention list.

### Gaps
- I did not reach primary docs for the IBM DOORS Next views (link columns, Links Explorer / "Show Links" graph) or for Visure. I found no user reviews (G2/Reddit) about graph views in these tools specifically.
- Jama's docs do not say outright whether the LTE diagram draws item *types* or individual items. "relationship rules" coverage suggests types, but this is unconfirmed.

## 2. How Linear, GitHub Projects, Jira and Shortcut present status and links

### Takeaway
Developer issue trackers default to **lists and tables**, with boards as an alternate layout of the same data and timelines/roadmaps for planning. Hierarchy shows up as nested rows, not graphs. Linear's personal default, "My Issues → Focus", is an **attention-ordered list**.

### Cited Findings
- **Linear removed its separate Board view** in 2022. Board and list became layout toggles in one issue view. A view can default to board, but there is no workspace-wide board default. — [Linear changelog: Combined Board and Issue view (2022-05-26)](https://linear.app/changelog/2022-05-26-combined-board-and-issue-view), [Linear docs: Board layout](https://linear.app/docs/board-layout.md)
- Linear's **default home view is the team's Active issues** view. Users can switch it to All issues, Current cycle, Inbox, My Issues or a favorite. Triage cannot be the home view. — [Linear docs: Default home view](https://linear.app/docs/default-home-view)
- **Linear My Issues** has four tabs: assigned, created, subscribed, recent activity. The default **"Focus" grouping orders assigned work as: Urgent → SLA-bound → Blockers → Cycle work → Other active → Triage → Backlog → Completed**. Some sections appear only when they apply. Within a group, issues sort by priority with started issues first. — [Linear docs: My Issues](https://linear.app/docs/my-issues), [changelog: Improved My Issues view (2020)](https://linear.app/changelog/2020-04-27-improved-my-issues-view)
- Linear's **Triage and Inbox** are split-pane list and detail views that allow ordering but not grouping. Triage issues can also show up in project, label, user and custom views. — [Linear docs: Display options](https://linear.app/docs/display-options), [changelog: triage responsibility (2023)](https://linear.app/changelog/2023-10-12-triage-responsibility)
- **GitHub Projects** has three layouts: a "high-density table", a kanban **board** with customizable columns, and a timeline **roadmap**. Swimlanes on boards come from "Group by". — [GitHub docs: Changing the layout of a view](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/changing-the-layout-of-a-view)
- **GitHub Projects hierarchy view** (changelog, Jan 2026) shows sub-issues as expandable, collapsible rows **up to eight levels deep** in table views. Inline sub-issue creation and drag-to-reparent are planned. Before it existed, users complained that grouping by parent "worked poorly for filtering and sorting." In the preview thread, users asked for nesting in the roadmap layout, and one team turned the feature off because it did not fit their use (snippet-level). — [GitHub changelog: Hierarchy view (2026-01-15)](https://github.blog/changelog/2026-01-15-hierarchy-view-now-available-in-github-projects/), [Community discussion #184225](https://github.com/orgs/community/discussions/184225), [Discussion #161692](https://github.com/orgs/community/discussions/161692)

### Inferences
- None of the mainstream developer trackers ships a node-link graph as a primary view. Relationships (parent/sub-issue, blocks, linked PRs) appear as **nested rows, inline chips, or a "Blockers" group in an attention list**.
- Linear's Focus ordering is a ready-made template for an "attention first" spec board. Blockers and urgent items go to the top, and the backlog and done items sink.

### Gaps
- I did not fetch Jira (board/list/timeline, issue-link "dependency" views in Advanced Roadmaps) or Shortcut sources in this pass. I found no vendor blog post that explains with data *why* Linear chose list-first.

## 3. Visualization research: node-link vs matrices and lists for dense graphs, the hairball problem, PKM graph views, kanban boards

### Takeaway
Controlled studies agree that **node-link diagrams win on path-following and "what is adjacent to X" questions**, while **matrices and lists win on overview, counting and cluster tasks once a graph is beyond about 20 nodes or dense**. In PKM tools, users find the *global* graph mostly decorative and the *local* graph occasionally useful. Kanban boards' documented benefit is **visibility of work state**, not relationships.

### Cited Findings
- **Ghoniem, Fekete & Castagliola (InfoVis 2004)**: "when graphs are bigger than twenty vertices, the matrix-based visualization performs better than node-link diagrams on most tasks. Only path finding is consistently in favor of node-link diagrams." It tested seven connectivity and counting tasks with interactive visualizations. An expanded version appeared in *Information Visualization* 4(2), 2005. — [IEEE Xplore 1382886](https://ieeexplore.ieee.org/document/1382886), [bibbase record](https://bibbase.org/network/publication/ghoniem-fekete-castagliola-acomparisonofthereadabilityofgraphsusingnodelinkandmatrixbasedrepresentations-2004)
  - Caveat: a 2025 quilts paper summarizes Ghoniem et al. differently ("matrices were slower… increasing link density improved performance"). How you read the results depends on task and measure. — [arXiv 2507.10883](https://arxiv.org/pdf/2507.10883)
- **Okoe, Jianu & Kobourov (IEEE TVCG 25(10), 2019; DOI 10.1109/TVCG.2018.2865940)**: a crowdsourced, between-subjects study with 864 participants, 14 tasks and two real datasets. **Node-link beat matrices on topology and adjacency tasks** such as "select all neighbors of a node". **Matrices did better on 2 of 4 group/cluster tasks**. The earlier GD'17 preprint used 557 participants on a 258-node, 1,090-edge graph (snippet-level for exact counts). — [Kobourov PDF](https://smsf.cs.arizona.edu/~kobourov/NL-AM-TVCG18.pdf), [Arizona experts page](https://experts.arizona.edu/en/publications/node-link-or-adjacency-matrices-old-question-new-insights/), [arXiv 1709.00293](https://arxiv.org/pdf/1709.00293)
- **Traceability-specific visualization studies.** In Li & Maalej (REFSQ 2012), with 24 participants (experiment plus interviews), **matrices and graphs were preferred for management tasks, hyperlinks for implementation and testing, and lists were least liked**. Users also did not always pick the most suitable visualization (snippet-level). — [Springer: Which Traceability Visualization Is Suitable in This Context?](https://www.springerprofessional.de/which-traceability-visualization-is-suitable-in-this-context-a-c/3844480), [Springer DOI page](https://link.springer.com/doi/10.1007/978-3-642-28714-5_17)
- Johansson & Ntoukolis (Chalmers/GU thesis, 2021) ran an industry survey and two test iterations. They found **no workload difference between trace-link visualizations**. Preference followed familiarity, and the information conveyed was the same whatever the form (snippet-level). — [Evaluating trace link visualizations](https://gupea.ub.gu.se/items/f8603327-b779-4080-b4ff-7bf6ef0a86e3)
- A ZHAW tools paper (CEUR-WS vol. 3855) says matrices are common because they are simple but scale poorly, and that graph, tree and sunburst views handle larger link sets better (snippet-level). — [CEUR-WS tools1_short](https://ceur-ws.org/Vol-3855/tools1_short.pdf)
- **Req-Space** (Parveen et al., arXiv, Nov 2026) had 20 participants review a 40-requirement spec, first without and then with an interactive semantic plus traceability visualization. 17 of 20 found additional source-supported items. Workload responses were mixed, and **"some misread visual relationships."** The authors conclude visual support helps "provided that relationship meanings and source context are clear." Because the study order was fixed, the effect cannot be attributed to the tool. — [arXiv 2611.05437](https://arxiv.org/abs/2611.05437)
- **Obsidian graph-view user feedback.** The thread "What's the point of the graph view?" includes: "I never found the graph view useful because it didn't work the way I had imagined." "Tried the graph view but have never found it helpful so I have it switched off." Tweaking its criteria was "a complete waste of time." Others use it for **hygiene**: spotting untagged or unlinked notes, which form an "outer ring", or seeing the share of unprocessed notes. One user calls the **local graph** "much more intuitive" than the global one. Another says the global graph shifts node positions on every load and cannot pin nodes, and that even a depth-2 local graph gets crowded. — [Obsidian forum #71316](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- Further reports: the graph view freezes on very large vaults (a 130k-note report), and a user's full graph became "completely useless" as notes grew, so they use only the local graph (snippet-level). A counter-post argues it is useful once you add path and tag filters. — [Obsidian forum: graph view doesn't work for a large vault](https://forum.obsidian.md/t/obsidian-graph-view-doesnt-work-for-a-large-vault/106287.md), [Obsidian forum: "You all say the graph is useless…"](https://forum.obsidian.md/t/you-all-say-the-graph-is-useless-let-me-show-you-how-to-use-it/116738)
- **Kanban.** A structured synthesis (dos Santos et al., JSERD 2018) lists the benefits as **work visibility, control of activities, flow, and time-to-market**, with organizational culture the most common challenge. A questionnaire study found significant perceived gains in communication and collaboration after Kanban adoption, which participants tied to work visibility. An SLR on digital vs physical card walls groups the board's benefits into visibility (visualization, always-on, transparency) and team aspects (decision making, communication). — [JSERD structured synthesis](https://sol.sbc.org.br/journals/index.php/jserd/article/view/443), [Springer PDF](https://rd.springer.com/content/pdf/10.1186/s40411-018-0057-1.pdf), [IEEE Kanban SLR](https://ieeexplore.ieee.org/document/6619482)

### Inferences
- With **2% explicit links and mostly inferred edges**, a global node-link view of agent specs fails on two counts. It is mostly isolated nodes (low information), and the inferred edges carry uncertainty that users are known to misread (Req-Space). The InfoVis results favor node-link only for path and adjacency questions, and that maps to a **local "neighbors of this spec" panel**, not a global map.
- Kanban's documented value is state visibility (what stage each item is in), which a status-column board or a status-grouped list gives better than a graph.
- Preference studies (Li & Maalej; Johansson & Ntoukolis) suggest the *form* matters less than task fit and familiarity, so a familiar list or board as the default is low-risk.

### Gaps
- I found no controlled study of graph views over *sparse, inferred-edge* document collections like agent specs. I fetched no HN or Reddit threads on Logseq graph criticism. I did not retrieve a dedicated "hairball" paper beyond plugin descriptions. Edge bundling and hairball literature (e.g. Nocaj et al.) were not covered.

## 4. Attention / exception views vs overview views for daily use

### Takeaway
Shipping products make the **daily default an attention-ordered list**: Linear's My Issues Focus with Blockers near the top, Inbox and Triage queues. RM tools reduce traceability health to **exceptions**: coverage gaps, suspect links, and "needs review" after an upstream change. Overview diagrams are for periodic health checks.

### Cited Findings
- Linear Focus puts Urgent, SLA-bound and **Blockers** ahead of ordinary cycle work, and sinks Backlog and Completed. — [Linear docs: My Issues](https://linear.app/docs/my-issues)
- Linear Triage and Inbox are dedicated split-pane queues, and Triage cannot be the home view, which keeps the intake queue apart from the working view. — [Linear docs: Default home view](https://linear.app/docs/default-home-view), [Display options](https://linear.app/docs/display-options)
- Jama frames LTE around **gaps and suspect links**, a per-rule coverage %, and click-through to the gap items. — [Jama help: LTE](https://help.jamasoftware.com/ah/en/manage-content/coverage-and-traceability/live-trace-explorer.html)
- Codebeamer adds a **suspected badge** inline in the traceability table. Doorstop and Requiem flag suspect children after a parent changes and need explicit clear/accept. Requiem's `req suspect` is meant to run in CI. — [Codebeamer Traceability Browser](https://support.ptc.com/help/codebeamer/r2.1/en/codebeamer/user_guide/9925267.html), [Xen Doorstop deck](https://lists.xen.org/archives/html/fusa-sig/2020-04/pdfAMhPUA51m1.pdf), [Requiem review workflows](https://danieleades.github.io/requiem/maintaining/review-workflows.html)
- Obsidian users who still find the global graph useful use it as an **exception detector** for orphans and untagged notes. — [Obsidian forum #71316](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)

### Inferences
- For a spec board, the default screen could be a list of exceptions:
  - specs whose source or parent changed since last review (suspect)
  - specs with no implementation or PR or test link (coverage gap)
  - stale or in-progress specs with no recent agent activity
  - orphans with no inferred relation

  Each item would come with a one-line reason. A board or list of all specs by status is the second view.

### Gaps
- I found no HCI study that directly measures productivity of exception-first vs overview-first dashboards for developers. The evidence here is product-design convention, not experiment.

## 5. What to keep from a graph view as a secondary view

### Takeaway
The parts of a graph view with evidence behind them are **local neighborhood (depth 1–2), impact analysis ("what depends on / is affected by this", upstream and downstream), path between two items, and orphan/gap detection**. The global force-directed map has the weakest support.

### Cited Findings
- Node-link wins on path-finding and neighbor/adjacency tasks. Those are the questions behind "what links to this" and "how is A connected to B". — [Ghoniem et al. 2004](https://ieeexplore.ieee.org/document/1382886), [Okoe et al. 2019](https://smsf.cs.arizona.edu/~kobourov/NL-AM-TVCG18.pdf)
- RM tools build impact analysis as **upstream and downstream traversal from one selected item**: Jama Trace View and impact analysis, Codebeamer ancestors and descendants per level, and LTE generated from one selected item. — [Jama support (Oct 2025)](https://support.jamasoftware.com/hc/en-us/articles/40781365974541-Using-Trace-View-Coverage-Explorer-Impact-Analysis-in-Jama-Connect), [Codebeamer Traceability Browser](https://support.ptc.com/help/codebeamer/r2.1/en/codebeamer/user_guide/9925267.html), [Jama help: LTE](https://help.jamasoftware.com/ah/en/manage-content/coverage-and-traceability/live-trace-explorer.html)
- Obsidian users favor the **local graph** and filtered or bookmarked graph queries over the global one. Even the local graph crowds at depth 2. — [Obsidian forum #71316](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- In Req-Space, visual relationship views helped exploration, but **participants misread relationships** when edge meaning was unclear. Edge types and provenance (source context) need to be explicit. — [arXiv 2611.05437](https://arxiv.org/abs/2611.05437)
- Codebeamer's guidance to keep 3–4 fields per level, and its limits on first-level elements, point to bounding the neighborhood view. — [Codebeamer Tree View](https://support.ptc.com/help/codebeamer/r3.0/en/codebeamer/user_guide/6984636.html), [Codebeamer wiki](https://codebeamer.com/cb/wiki/1822415)

### Inferences
- Keep:
  1. A per-spec **"Related" panel**, depth 1 (optionally 2), split into *explicit* vs *inferred* edges, with the reason or evidence for each inferred edge and a confidence value.
  2. **Impact analysis**: "if this spec changes, these specs, PRs and files are downstream", which feeds the suspect flags.
  3. **Orphan and gap counts** as list filters.
  4. Optionally an on-demand mini node-link graph of one spec's neighborhood.
- Drop or demote the global force-directed map of all specs. With about 98% inferred edges, it would mostly show either isolated dots or a hairball driven by similarity thresholds.

### Gaps
- I found no direct evidence on how best to visualize *inferred* (probabilistic) edges for developers, for example dashed lines or confidence encoding. This needs design testing.
