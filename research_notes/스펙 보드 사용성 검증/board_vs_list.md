# Board vs grouped list/table as the default view for 40–500 specs (late 2026)

Scope: is a status-column kanban board (To do / In progress / Done-7d, plus a "Needs a look" row) a comfortable **default** view for one developer tracking dozens to hundreds of mostly agent-written specs, often in a ~700px side panel? Sources were fetched on 2026-12-02 unless marked **[snippet]** (search-result summary only, page not read in full).

## 1. What product teams and users report about boards vs lists at scale; when a board stops working

### Takeaway
Major trackers treat board and list as two layouts of the same data and let the user switch. Several have quietly moved their defaults toward list or table: GitHub's Team planning template switched from Board to Table in Nov 2025, and Linear has no board in Triage or Inbox. Vendor guidance puts the board's practical ceiling at a few hundred cards (Jira: no more than 500; Trello: under 1,000 open, under 500 if cards are heavy). Users say boards "hide information" and need "scroll and scroll" once there are more than a few active items. A board works as an overview of a small active set. As the default for 40–500 items it holds up only if Done and backlog are heavily trimmed.

### Cited Findings
- Linear: "Nearly all views in Linear can be shown in board layout in addition to list view". Cmd/Ctrl+B toggles. Board can be saved as the default per view, not for the whole workspace. Board layout is **not available in Triage and Inbox**. — [Linear docs: Board layout](https://linear.app/docs/board-layout)
- Linear: "Board views and List view cannot be ordered independently". The board uses the list's ordering, so board and list are one view model with two renderings. — [Linear docs: Board layout](https://linear.app/docs/board-layout)
- Linear: descriptions aren't shown on cards, and if an issue has many properties some may not fit. The fix is hovering plus Space to peek. — [Linear docs: Board layout](https://linear.app/docs/board-layout)
- GitHub Projects: "The Team planning template now defaults to Table view instead of Board view". No reason is given. — [GitHub changelog 2025-11-06](https://blog.github.com/changelog/2025-11-06-improved-onboarding-flow-for-github-projects/)
- GitHub Projects: blank projects can start as Table, Roadmap or Board (GHES 3.20 quickstart; may differ on github.com). **[snippet]** — [GitHub docs quickstart](https://docs.github.com/en/enterprise-server@3.20/issues/planning-and-tracking-with-projects/learning-about-projects/quickstart-for-projects)
- Jira: Atlassian "does not recommend having more than 500 cards on your boards". Its load-time targets are for boards with 300–500 cards. **[snippet]** — [Atlassian: Best practices for scaling Jira Software](https://confluence.atlassian.com/adminjiraserver/best-practices-for-scaling-jira-software-965568706.html)
- Jira Cloud company-managed boards show only the first 5,000 issues. Data Center 11.2+ caps boards and backlogs at 10,000. **[snippet]** — [JRACLOUD-85628](https://jira.atlassian.com/browse/JRACLOUD-85628); [Atlassian community: 10,000 issue display limit](https://community.atlassian.com/forums/discussion/3076855/jira-opensearch-10-000-issue-display-limit-for-boards-and-backlogs)
- Next-gen Jira boards: a reported bug says initial load and card transitions slow down once there are more than 300 cards. **[snippet]** — [JSWCLOUD-18724](https://jira.atlassian.com/browse/JSWCLOUD-18724)
- Trello: Atlassian suggests fewer than 1,000 open cards per board, and under 500 if cards carry many attachments or checklists, because open cards load every time the board opens. **[snippet]** — [Trello: Troubleshooting a slow board](https://support.atlassian.com/trello/docs/troubleshooting-a-slow-board/)
- Asana users (Apr 2022): boards "hide away so much information" and "you only see a couple of cards on the screen". People "scroll and scroll and scroll in board view" for things a list or search finds faster. Boards suit a few active tasks: "Otherwise, too much scrolling or filtering is needed". Defenders say board use is "position-specific", e.g. IT support tickets for overview. — [Asana forum: People stuck in board view](https://forum.asana.com/t/people-stuck-in-board-view/162119.md)
- Airtable and monday.com users complain that kanban cards are too tall (only 2–3 visible before scrolling) and full of "needless white space". They ask for a compact card option. **[snippet]** — [Airtable community: Kanban cards need to be more compact](https://community.airtable.com/legacy-product-ideas-75/kanban-cards-need-to-be-more-compact-42115); [monday community: Kanban reduce white space](https://community.monday.com/t/kanban-reduce-white-space/12568)
- NN/g: "List view allows for easy sorting and is space efficient". Card view "is visually engaging and creates effective groupings". This is a general card vs list comparison, not a kanban study. — [NN/g video: Card View vs. List View](https://www.nngroup.com/videos/card-view-vs-list-view/)
- Practitioner framing: list view is for someone doing detailed work on items, kanban for someone monitoring flow across a team. **[snippet]** — [KaiNexus blog](https://blog.kainexus.com/customer/kainexus-visual-management-boards)

### Inferences
- Aquila's per-user total of 40–500 specs sits right at or below the vendors' comfort ceiling, which is per *board* and assumes a team. The real problem is per-column density in a narrow panel, not raw count. With roughly 3–6 cards visible per column at ~700px, a To do column of 100+ agent-written specs is effectively a scroll list nobody scans.
- The trend is "one data model, user-chosen layout, sensible default per context". Linear and GitHub both work this way, and both treat triage-like contexts as list-only. That supports keeping the board but making a grouped list the same view with a toggle. It also argues for rendering the "Needs a look" queue as a list, which Aquila already does with its row.
- GitHub's switch of a planning template to Table suggests list or table is seen as the better first experience for planning-heavy use. This is inferred; GitHub gives no rationale.

### Gaps
- I found no controlled study with a per-column card count at which board comprehension breaks down. Thresholds come from performance guidance (300/500/1,000 cards), not usability.
- I found no NN/g article specifically on kanban boards. Only the generic card vs list video exists.
- I didn't verify Notion's per-group card loading limit or default layout. The help page doesn't mention it.
- I found no HN thread with substantive data. The search returned forums only.

## 2. Best practices: Done columns, WIP visibility, swimlanes, sorting, density, collapsing columns

### Takeaway
Hiding Done items older than N days is established practice. Jira has "Hide completed issues older than" on Kanban boards, with a 14-day default reported in community threads. Aquila's Done-7d plus "show all" matches it. Other standard controls: soft WIP limits that highlight but don't block (GitHub), swimlanes as an optional second dimension (Linear, GitHub, Notion), hidden or empty-column toggles (Linear "Show empty groups", hide-column menus), per-column counts (Notion, GitHub), and a card-size setting (Notion S/M/L; users ask for compact cards everywhere). In GitHub, sorting a board disables manual ordering. Linear shares its ordering between board and list.

### Cited Findings
- Jira Kanban boards: the "Hide completed issues older than" setting (Board settings > General) hides issues in the Done status category that haven't been updated within the chosen period. They're hidden, not deleted. **[snippet]** — [Atlassian community: "Hide completed issues older than"](https://community.atlassian.com/t5/Jira-questions/quot-Hide-completed-issues-older-than-quot-setting-on-Jira/qaq-p/843064); [Atlassian KB: Completed issues not hidden on Kanban board](https://confluence.atlassian.com/jirakb/completed-issues-not-hidden-on-kanban-board-969507889.html)
- Scrum boards have no such toggle; sprint end clears them. Team-managed projects need a JQL filter workaround, e.g. resolved in the last week. **[snippet]** — [Atlassian community: Hiding issues resolved for 30 days](https://community.atlassian.com/forums/Jira-questions/Hiding-issues-that-have-been-resolved-for-30-days/qaq-p/2354393); [Atlassian community: Clear Done items from the board](https://community.atlassian.com/t5/Jira-questions/Clear-quot-Done-quot-items-from-the-board/qaq-p/2826698)
- A feature request to apply "hide older than" only to the last column is still open. **[snippet]** — [JSWSERVER-20229](https://jira.atlassian.com/browse/JSWSERVER-20229)
- Linear: for completed *projects*, display options offer "completed in the last week, month, or year", all, or none. I found no equivalent time-window option documented for issues. List views order statuses closest-to-done first, then completed and canceled. **[snippet]** — [Linear docs: Display options](https://linear.app/docs/display-options)
- GitHub Projects column limits: "Setting a limit does not restrict anyone from adding cards that would exceed the column's limit". The count is highlighted when over the limit. Number fields and item counts can be summed at the top of each column. — [GitHub docs: Customizing the board layout](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-board-layout)
- GitHub: boards can be grouped into horizontal sections (swimlanes) by a custom field, and a "Slice by" side panel filters by field value. On sorted boards you can't reorder manually within a column. — [GitHub docs: Customizing the board layout](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-board-layout)
- Linear: swimlanes (sub-grouping by team, cycle, assignee, project, etc.) are described as useful "for high-level overviews". T collapses or expands a swimlane. Columns can be hidden via the column menu; hidden columns appear last and still accept drops. Turning off "Show empty groups" hides empty columns. Board grouping defaults to Status. — [Linear docs: Board layout](https://linear.app/docs/board-layout)
- Notion boards offer small, medium or large card sizes, card previews (cover, content, image), sub-groups, hidden groups, a per-column count, and colored columns (toggleable). — [Notion help: Boards](https://www.notion.com/help/boards)
- Basecamp Card Table treats Done and Not Now as special states kept out of the main flow. Its layout has Triage plus Not Now across the top and working columns below. **[snippet]** — [Parsnip: A Better Kanban Board](https://parsnip.io/post/better-kanban-board); [37signals: New in Basecamp: Card Tables](https://updates.37signals.com/post/new-in-basecamp-card-tables)
- Adobe Workfront users say a collapsed card that shows only the title makes it hard to tell at a glance whether a task is blocked or in progress. **[snippet]** — [Adobe Experience League community](https://experienceleaguecommunities.adobe.com/adobe-workfront-23/collapsed-view-of-tasks-in-kanban-board-does-not-offer-enough-info-141602)

### Inferences
- Aquila's Done-7d plus "show all" is in line with Jira's mechanism. Jira's community default is reportedly 14 days, which I couldn't confirm officially. A per-user setting (7/14/30 days) costs little.
- For a solo user, a soft WIP indicator on In progress (count highlighted above N, never blocking) follows the GitHub pattern. With many parallel agent sessions it may be more useful as "N specs in progress with no live session".
- Swimlanes by project in the all-projects view fit Linear and GitHub practice. In a ~700px panel, though, swimlanes × 3 columns make cells tiny. Collapsible project lanes (Linear's T) or project grouping in list mode are more realistic.
- Compact cards are the most-requested board fix across tools. Aquila's card (ID, title, progress bar, status dot, evidence badges, flag line) is information-rich. A compact density that keeps the status dot and progress bar but drops badges and the flag line would raise the cards visible per column. The Workfront complaint warns against dropping state signals entirely.
- Sorting within columns should be explicit and shared with list mode, as in Linear. Sensible defaults: To do by flagged first, then most recently created or updated; In progress by last session activity; Done by completion time, newest first.

### Gaps
- I couldn't confirm the official default value of Jira's "hide completed" window (community says 14 days).
- I didn't confirm whether Linear has an issue-level "completed in last N" display option in late 2026. The docs snippet only shows it for projects.
- I found no research-backed card-density numbers, only user requests.

## 3. Kanban for individual developers; attention/triage-first layouts vs overview boards

### Takeaway
I found no rigorous usability research on personal kanban for individual developers. WIP-limit evidence is theory and vendor examples, built for team flow. In shipped products, triage and attention queues (Linear Triage and Inbox, Basecamp Card Table's Triage area) are **lists with keyboard actions, outside the normal board**. That supports Aquila's "Needs a look" row and suggests making that queue, not the full board, the thing the user lands on.

### Cited Findings
- Linear Triage is an inbox to "review, update, and prioritize issues before they are added to your team's workflow". It has single-key actions (1 accept, 2 decline, 3 or MM duplicate, H snooze). It is "considered to be outside the normal workflow", so its issues are excluded from all views by default. — [Linear docs: Triage](https://linear.app/docs/triage)
- Linear: board layout is not available in Triage or Inbox. — [Linear docs: Board layout](https://linear.app/docs/board-layout)
- Basecamp Card Table puts Triage as its own area, separate from the working columns. On mobile the Triage expands while working columns collapse. — [37signals dev: Bringing Card Table to the small screen](https://dev.37signals.com/bringing-card-table-to-the-small-screen/)
- WIP-limit evidence is mostly theory and examples: PMI says throughput declines once WIP exceeds capacity (queueing theory). An AWS Builder post's worked example (WIP 1 vs 2) shows shorter cycle time at the same throughput, but it's hypothetical. Planview suggests personal WIP limits only when one person is consistently overloaded. **[snippet]** — [PMI Disciplined Agile: Controlling WIP](https://www.pmi.org/disciplined-agile/developer/practice-controlling-work-in-process); [AWS Builder Center](https://builder.aws.com/content/2dveduWCfZSKjXnTnw1P8wVUY2V/how-wip-limits-help-you-get-more-done-using-kanban); [Planview](https://planview.com/?p=22147)
- Asana community: board is "position-specific". Lists are better "to filter, sort or see custom field entries at a glance". — [Asana forum](https://forum.asana.com/t/people-stuck-in-board-view/162119.md)

### Inferences
- In Aquila the agents do the work, and the user mostly needs to see what requires a decision: failed or blocked sessions, specs ticked but unverified, reports to read. That is a triage job. The "Needs a look" row is the most valuable part of the design and should stay pinned and prominent. If it holds more than about 5 items it needs its own scroll or a "show all" link, so it doesn't push the columns below the fold in a narrow panel.
- WIP limits matter less for one human directing agents than for a team. What carries over is awareness of concurrency: how many specs are in progress, and which have no live session.

### Gaps
- I found no academic or NN/g study of personal kanban effectiveness or of triage-first vs board-first landing views.
- I didn't fetch GitHub's notifications or inbox docs; the triage-first evidence here rests on Linear and Basecamp.

## 4. Adapting to a narrow side panel (~700px)

### Takeaway
Shipped patterns for narrow kanban are: (a) horizontal scroll or swipe between full-width columns (Syncfusion, KanbanFlow); (b) expand one area and collapse the others into a strip (Basecamp Card Table mobile, 2023); (c) fluid column widths with a minimum (DHTMLX); (d) breakpoint-triggered "mobile mode" (Syncfusion, under 480px). I found no documented "list fallback" in a kanban component, but Linear and GitHub's same-view layout toggle amounts to one. At ~700px, three columns of about 220px each do fit, so the issue is vertical density and column length, not column count.

### Cited Findings
- Basecamp mobile Card Table (Feb 2023): "The real estate available on a phone is simply too small to show the Triage and in-flight columns at the same time." It ships with Triage expanded and in-flight columns collapsed into a bottom strip. Tapping or dragging over headers toggles them, even mid-drag. "the Done column shouldn't be sticky when the in-flight columns are collapsed". A separate per-column screen was considered and rejected to keep one spatial screen. — [37signals dev](https://dev.37signals.com/bringing-card-table-to-the-small-screen/)
- Syncfusion Kanban mobile: swipe left or right between columns, tap and hold to drag. A mobile mode applies under 480px. Elsewhere it shows column scrolling when columns exceed the screen and adjusts column widths to the parent container. **[snippet]** — [Syncfusion Blazor Kanban responsive mode](https://blazor.syncfusion.com/documentation/kanban/responsive-mode); [Syncfusion ASP.NET Core Kanban responsive](https://help.syncfusion.com/aspnet-core/kanban/responsive)
- KanbanFlow mobile: swipe columns; rotate to landscape to see more than one. **[snippet]** — [KanbanFlow mobile app](https://kanbanflow.com/mobile-app)
- DHTMLX Kanban: fluid columns via `flex-grow: 1` with a minimum column-width variable. **[snippet]** — [DHTMLX adaptive columns sample](https://dhtmlx.com/docs/products/samples/kanban/adaptive-columns-807qbp9v/)
- Linear: hidden columns collapse to the end of the board and still accept drops. Empty groups can be hidden. — [Linear docs: Board layout](https://linear.app/docs/board-layout)

### Inferences
- At ~700px: keep three columns but let Done collapse to a narrow vertical strip (title plus count), Linear-style hidden column or Basecamp's non-sticky Done. That frees width for To do and In progress, and the "show all" toggle expands it.
- Below about 520px of usable width, or when the user prefers it, switch to a grouped list (sections To do / In progress / Done with counts and collapsible headers) rather than horizontal swipe. Swipe hides two-thirds of the state and is a touch idiom; a desktop side panel has a keyboard and trackpad. This is inferred, not sourced; no source documents a list fallback.
- Full-window mode is where swimlanes by project and comfortable density make sense. Default density could follow width: compact in the panel, comfortable full-window.

### Gaps
- I didn't find documentation of desktop apps that show a kanban in a narrow side panel (for example IDE sidebars for GitHub Projects or Jira). Evidence here comes from mobile adaptations and component libraries.

## Verdict and recommended improvements (synthesis for the report writer)
- **Verdict:** The board is a reasonable *overview* and fits users' mental model of spec status, but it is risky as the only default for 40–500 specs in a 700px panel. Industry practice is one view with a board/list toggle (Linear, GitHub); defaults are drifting toward table/list for planning (GitHub, Nov 2025); triage queues are lists (Linear); and users report board scroll fatigue beyond a handful of active items (Asana). Aquila's "Needs a look" row and Done-7d already match best practice.
- **Improvements, each tied to the evidence above:**
  1. Board and grouped list as two layouts of one view sharing sort and filter, with a shortcut toggle (Linear Cmd+B). Remember the choice per user and per scope (one project vs all).
  2. Auto-pick by width (inference): board at ≥ ~600px, grouped list below.
  3. Collapsible Done column (strip with count); Done window configurable at 7/14/30 days (Jira).
  4. Cap and scroll the "Needs a look" row, with a "show all" link. Optionally offer quick actions with single keys (Linear Triage).
  5. Per-column counts in headers (Notion, GitHub), plus a soft over-limit highlight on In progress (GitHub) or an "in progress, no live session" count.
  6. Compact card density (Notion S/M/L; Airtable and monday requests). Keep the status dot and progress bar in compact mode (Workfront complaint).
  7. Explicit within-column sort (Linear / GitHub), with sensible defaults per column.
  8. In the all-projects full-window view, offer collapsible project swimlanes (Linear T). In the panel, prefer a project grouping in list mode.
  9. Virtualize or "load more" long To do columns. Vendors cite 300–500 cards as where boards degrade (Jira, Trello).
