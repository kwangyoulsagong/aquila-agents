# Spec board interactions: detail view, attention row, drag status change, agent handoff (as of Dec 2026)

Design under evaluation: a side panel (~700px) with a 400px detail drawer (at most 90%) over the board's right side; a "Needs a look" row with "Later"; drag, Alt+←/→ or a fix button MOVES the spec file between status folders, followed by an Undo notice; "Handle with Claude" opens a Claude tab with the context pasted but not sent.

Legend: (fetched) = read on the page itself; (snippet) = only from a search-result snippet or a search tool's summary, not verified on the page.

## Q1. Detail patterns: drawer, peek, split, modal or full page; keyboard while the panel is open

### Takeaway
The big tools agree on a layered model. A list or board opens items in a non-modal side panel by default, so the list stays usable. A centered modal or full page is for deep reading or editing. Keyboard tools let you look at the next item without closing the panel. In Aquila the drawer covers the board's right side in a ~700px panel, so the board behind it is mostly hidden. That makes it work more like a modal than a side peek. It needs j/k (or ↑/↓) to step through cards while open, Esc to close, focus returned to the card, and a way to "open as full note" for deep work.

### Cited Findings
- Notion: Table, Board, List and Timeline layouts open pages in **side peek by default**, and the view "continues to be interactive on the left". Gallery and Calendar default to **center peek** ("a focused, center modal"). **Full page** is a third option. Each database view sets its own default under Layout → "Open pages in". (fetched) — [Notion Help: Views, filters & sorts](https://www.notion.com/help/views-filters-and-sorts)
- Notion has no global setting for this. Each database's default is changed separately. (snippet) — [MakeUseOf](https://www.makeuseof.com/change-notion-side-peek-setting/)
- A user complaint: at some window widths the Notion desktop app hides the sidebar when side peek opens, so the layout shifts. (snippet, blog opinion) — [nerdymomocat: my annoyances with Notion](https://nerdymomocat.github.io/posts/my-annoyances-with-notion)
- Guides say side peek keeps the database visible while full page replaces the view. Center peek suits focused reading because pages sliding in from the side "can interrupt your focus". Which one is better is called personal preference. (snippet, secondary guides) — [bullet.so](https://bullet.so/blog/how-to-open-center-peek-notion/); [MakeUseOf](https://www.makeuseof.com/change-notion-side-peek-setting/)
- Linear Peek: press Space to open the preview and Space again to close it, or **hold** Space to peek until you let go. Peek is on by default in many issue views, the Inbox and project lists. A "quick look" variant also works from the Cmd/Ctrl+K menu. (snippet: the docs page returned 404 to the fetcher, so this comes from the search summary of linear.app/docs/peek) — [Linear Docs: Peek preview](https://linear.app/docs/peek)
- Linear Inbox: **J/K or the arrow keys** move through notifications in both the list and the single-notification view. Esc clears quick search. (fetched) — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- GitHub Projects board docs cover dragging one or many items between columns and say "if you drag an item to a new group, the value of that group is applied". The page says nothing about side-panel keyboard behaviour. (fetched) — [GitHub Docs: Customizing the board layout](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-board-layout)
- Atlassian: after a move, **focus should return to the original trigger** where possible. If the trigger no longer exists, use a sensible nearby element. (fetched) — [Atlassian Pragmatic DnD: Accessibility guidelines](https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines/)

### Inferences
- A 400px drawer inside a ~700px panel hides about 57% of the board, and up to 90% when narrow. That is a center-peek or modal experience, not side peek. Two ways to handle it: (a) at narrow widths, make the drawer replace the board entirely with a clear "← Board" back control and j/k paging, which is honest about being a modal; or (b) at wide widths, show a true split with the board still clickable and the selected card highlighted. Notion avoids the half-covered middle by making the mode explicit for each view.
- Quick review needs: j/k or ↑/↓ to change the selected card while the drawer stays open (as in Linear Inbox), Esc to close, focus back on the card that opened it, and the selected card scrolled into view and highlighted on the board.
- Deep work should leave the drawer. "Open note" is the full-page step, matching Notion's full page. Having peek → note → graph neighbourhood as three explicit levels fits the industry model.
- The drawer carries many sections: flag, fix, stage strip, checkboxes, sessions, files, same-ID docs and three actions. For quick review, put the flag, fix and stage strip first, and collapse or put below the fold the files and same-ID docs. This is design inference; I found no source measuring drawer density.

### Gaps
- No primary study (NN/g or vendor research) compares drawer and modal for issue review. The Notion sentiment comes from blogs. NN/g's drawer article was not fetched.
- The Linear Peek docs could not be fetched directly (404), so whether j/k works *while peek is open* on issue lists is unconfirmed.
- Jira, Height and Asana detail views were not researched within the tool-call budget.

## Q2. Triage and attention lists: keeping "Needs a look" from becoming noise

### Takeaway
Mature triage surfaces give every item a small, fixed set of exit actions, each with a single key. They include **snooze until a time *or* new activity**, keep "done" or dismissed items findable, and use rules to keep items out of the list in the first place. Aquila's "Later" is a snooze with no explicit end. Without a return condition and a visible "hidden (n)" count, it can hide real problems for good.

### Cited Findings
- Linear Triage actions with single keys: **Accept (1)**, **Decline (2)** (sets a Canceled status, optional comment), **Duplicate (3 / MM)**, **Snooze (H)**. Snooze "hides the issue until a time you choose **or new activity appears, whichever comes first**". Snoozed issues are hidden from others by default, and a View Options toggle shows them. (fetched) — [Linear Docs: Triage](https://linear.app/docs/triage)
- Linear keeps noise down with **Triage rules** (automatic actions on entry, run top to bottom, conflicts shown), Triage Intelligence (suggested properties, duplicate detection) and Triage responsibility (a rotation that skips people who are away). Priority can also be made required before an issue leaves Triage. (fetched) — [Linear Docs: Triage](https://linear.app/docs/triage)
- Linear Inbox: Snooze (H) hides a notification "until the selected time". U toggles read, Backspace deletes, Shift+Backspace deletes all read. J/K moves through items. (fetched) — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- GitHub notifications: **Done** removes an item from the inbox but keeps it 3 months, reviewable via `is:done`. **Save for later** keeps it indefinitely. **Unsubscribe** stops updates, but you're re-notified on a mention or review request. Default filters plus up to 15 custom query filters. (fetched) — [GitHub Docs: Managing notifications from your inbox](https://docs.github.com/en/subscriptions-and-notifications/how-tos/viewing-and-triaging-notifications/managing-notifications-from-your-inbox)
- NN/g: routine warnings and confirmations teach people to click through without reading ("the boy who cried wolf"). Frequent interruptions make people pay less attention to later warnings. (fetched, about confirmation dialogs; applies by analogy to attention badges) — [NN/g: Confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/)

### Inferences
- "Later" should behave like Linear snooze. Hide until **the spec changes** (file mtime, a new checkbox ticked, a new session touches it) **or** a chosen time, whichever comes first. A "Later" with no condition becomes "never".
- Show a quiet "n hidden" link in the row so hidden flags stay discoverable, like GitHub's `is:done` or Linear's View Options toggle for snoozed items.
- Each flag in the row should have one primary exit: the fix action (e.g. "Move to Done") plus Later. With a keyboard the row could use the drawer's j/k plus a single key for the fix, like Linear's 1/2/3/H.
- Empty state: when nothing is flagged, say so positively ("All specs look fine") or collapse the row, rather than leaving an empty band. A row that is always full trains people to ignore it (NN/g's habituation point). Cap the row, e.g. the top 3 by severity plus "+n more", so it doesn't push the board down.
- Rules: let flags that are "expected", such as a spec in done/ that still has open checkboxes the user decided not to do, be marked "this is fine" for good. That is different from Later, which is temporary. GitHub separates Done (finished) from Save for later (temporary), and Linear separates Decline from Snooze.

### Gaps
- I found no published thresholds or research on how many items an attention row can show before people ignore it.
- I didn't find a vendor's "0 checks / all clear" empty-state guidance. The empty-state advice above is inference.

## Q3. Drag-and-drop status change that moves files: accessibility, undo vs confirm, git, file-backed kanban precedents

### Takeaway
Aquila covers the basics: drag plus Alt+←/→ plus a fix button, and an Undo notice instead of a confirmation. That matches WCAG 2.5.7 and NN/g, with two caveats. The keyboard shortcut alone does not satisfy 2.5.7: a visible click or tap control, such as a "Move to…" menu, is required. Atlassian also advises against arrow-key-only movement in favour of buttons or menus with live-region announcements. Moving files into folders on drag has direct precedents (Obsidian "Kanban Base", "Bases Kanban Companion"), but most file-backed boards change a frontmatter status instead, because it is less disruptive. Git records a move as a delete plus an add and infers the rename (≥50% similarity by default). A pure move (no content change in the same commit) keeps `git log --follow` working.

### Cited Findings
- **WCAG 2.5.7 Dragging Movements (AA):** anything done by dragging must also be possible with a single pointer without dragging, unless dragging is essential. Its kanban example: select a card, then press an arrow *button* to move it. **"Achieving keyboard equivalence for a dragging operation does not automatically meet this success criterion"**, so a clickable or tappable control is needed too. The alternative can't rely on path gestures such as swipes. (fetched) — [W3C Understanding SC 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- **Atlassian Pragmatic DnD accessibility guidelines:** every drag outcome needs a non-drag way to do it, through a **More (…) button with a menu of movement outcomes**. Button names should include the item's name. **Avoid arrow-key controls**: they are hard to use without seeing the interface, can force JAWS users to switch modes, and take a lot of code. Announce moves in a **live region** naming the item and its old and new position. **Restore focus** to the trigger, or to a sensible nearby element if the trigger has gone. (fetched) — [Atlassian: Pragmatic DnD Accessibility guidelines](https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines/)
- Atlassian design guidance: make the whole card draggable, unless it has other interactive parts. Then only a drag handle should be draggable. (snippet) — [Atlassian: Pragmatic DnD design guidelines](https://atlassian.design/components/pragmatic-drag-and-drop/design-guidelines)
- Jira bug tickets describe the keyboard pattern they expect for board cards: Space to lift and drop, arrows to move, Esc to cancel. (snippet; bug tickets, not formal guidance) — [JRASERVER-73585](https://jira.atlassian.com/browse/JRASERVER-73585)
- **NN/g:** use confirmation dialogs sparingly, for serious or irreversible consequences. "Go to great lengths to provide undo". Confirming routine actions adds friction and trains people to click through. Weigh how severe and how frequent the action is. (fetched) — [NN/g: Confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/)
- **Obsidian file-backed boards:**
  - "Kanban Base" groups notes by parent folder. "Moving a card between columns **physically moves the file** to that folder — Obsidian handles link updates automatically." The page doesn't mention confirmation or undo. (fetched) — [Obsidian plugin: Kanban Base](https://community.obsidian.md/plugins/kanban-base)
  - "Bases Kanban Companion" maps status columns to folders, e.g. it moves a note to Tasks/Archive when its status becomes Done. It deliberately skips a startup scan that would move existing notes. (snippet) — [Obsidian plugin: Bases Kanban Companion](https://community.obsidian.md/plugins/bases-kanban-companion)
  - Most other board plugins (Simple Kanban, Kanban Status Updater, Property Kanban) **change a frontmatter `status` property** and leave the file where it is. (snippet) — [Simple Kanban](https://community.obsidian.md/plugins/simple-kanban); [Kanban Status Updater](https://community.obsidian.md/plugins/kanban-status-updater)
  - The original Obsidian Kanban plugin is "markdown-backed": the board is a markdown file, and its README does not describe moving files. (fetched) — [mgmeyers/obsidian-kanban](https://github.com/mgmeyers/obsidian-kanban)
- **Backlog.md** (a git and markdown task board aimed at AI agents) keeps one markdown file per task. It has archive/completed folders and an archive command **with confirmation prompts**. (snippet) — [MrLesk/Backlog.md](https://github.com/MrLesk/Backlog.md); [DEV walkthrough](https://dev.to/thedavestack/transform-project-management-with-git-and-ai-backlogmd-28d0)
- **Git:** git stores no rename records. It detects a rename when more than 50% of the content is unchanged (the default, adjustable with `-M`), and `git mv` is the same as mv + rm + add. (snippet) — [halyph: git content similarity](https://halyph.github.io/blog/2026/2026-01-31-git-content-similarity). `git log --follow` follows renames, but a git mailing-list thread says a rename *plus* a content change in the same commit can break following, and the fix is to split them into separate commits. (snippet) — [lore.kernel.org thread](https://lore.kernel.org/all/xmqqr30qflk9.fsf@gitster.mtv.corp.google.com/T/). GitHub's UI shows commit history across renames and moves. (snippet) — [GitHub changelog 2022-06-06](https://github.blog/changelog/2022-06-06-view-commit-history-across-file-renames-and-moves/)

### Inferences
- **Undo instead of confirm is the right default** for moving a status folder: it's frequent, reversible and expected (NN/g). Two exceptions are worth a confirmation or a disabled drop: (1) the target path already exists (name clash), and (2) the file has unsaved edits open in a tab or is being edited by a running agent session. In those cases the move is not cleanly undoable.
- Undo must be truly reversible. If the user also accepts "fix relative links", Undo should revert the link rewrites too, or the notice should say what Undo won't revert. Keep Undo available beyond the toast (e.g. in the drawer or with Cmd+Z) for slow users. WCAG 2.2.1 (timing) thinking applies, but I did not cite it.
- **2.5.7 compliance:** Alt+←/→ alone is not enough. The drawer's fix button covers only the *suggested* move. Add a visible "Move to ▸ (in-progress / done / …)" menu on the card (⋯) and in the drawer, following Atlassian's pattern. Announce "Moved 'X' from in-progress to done" in an aria-live region, and keep focus on the moved card in its new column.
- **Git hygiene:** do the move as a pure rename (no content edits). Write any relative-link fixes as a *separate* step the user can see, so `git log --follow` and rename detection keep working. Say in the notice that git will show it as a rename (or delete + add if it's also edited). If the repo is git-tracked, consider `git mv` so the rename is staged together, though git treats the two the same anyway.
- **Folder-as-status is a real but minority pattern.** Frontmatter status is the more common file-backed approach because it doesn't touch paths, links or git history. Since Aquila's spec convention is folder-based (specs/in-progress → specs/done), keeping folders is defensible, but surface the side effect: e.g. show "moves file → specs/done/" on hover over the drop column, and put the file path in the Undo notice.
- External links (other docs, agent prompts, open tabs) pointing to the old path break silently. That makes the "fix relative links" offer important, and open editor tabs or sessions should follow the rename.

### Gaps
- I found no documentation of undo or confirmation behaviour in Obsidian folder-moving kanban plugins, and no issue threads about accidental moves.
- VS Code kanban extensions (file-backed) were not researched within the budget.
- I didn't verify how Notion handles drag-to-status undo (it's database-backed, not file-backed, so it matters less).
- GitHub's engineering post on accessible sortable lists ([github.blog](https://github.blog/engineering/user-experience/exploring-the-challenges-in-creating-an-accessible-sortable-list-drag-and-drop/)) and the Primer drag-and-drop pattern ([primer.style](https://primer.style/accessibility/patterns/drag-and-drop)) turned up in search but were not read.

## Q4. "Handle with Claude"-style handoff buttons: what context they pass, and user reactions

### Takeaway
Commercial handoffs (GitHub "Assign to Copilot", Linear agent delegation) start the agent **right away and in the background**. They pass the issue plus optional extra instructions, repo and base branch, custom agent, and workspace or team guidance, and they keep the item visible to the human who delegated. Aquila's "paste but don't send" is more conservative and lets people check the prompt first. That is defensible for a local CLI that runs with the user's permissions, but it should show what will be pasted and record the handoff on the spec.

### Cited Findings
- GitHub (Sept 2025 changelog): when assigning an issue to Copilot coding agent you can pick the **repository**, a **starting/base branch**, and give **additional instructions** for more context. (snippet) — [GitHub changelog 2025-09-23](https://github.blog/changelog/2025-09-23-pick-the-repository-and-base-branch-when-assigning-issues-to-copilot)
- The assignment dialog has a "Custom agent" dropdown. Since Dec 2025, REST and GraphQL can assign issues to Copilot with target repo, base branch, custom instructions and custom agent. (snippet) — [GitHub changelog 2025-12-03](https://github.blog/changelog/2025-12-03-assign-issues-to-copilot-using-the-api/)
- Copilot "will start working on the task in the background" once a session starts. Issues are one of several entry points. (fetched) — [GitHub Docs: Assign Copilot to an issue](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/assign-copilot-to-an-issue)
- GitHub: "Logs do not replace your own review and testing"; "Review and test the output before using it in production." Copilot can open one PR per task. (fetched) — [GitHub Docs: About coding agent](https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent)
- A user report: a custom agent's behaviour was overridden by the coding-agent system prompt. (snippet, community report, unconfirmed) — [GitHub Community discussion #173575](https://github.com/orgs/community/discussions/173575)
- Linear: delegate "by assigning the issue to the agent", or @mention it in a comment or description. Agents automatically receive workspace and team **guidance** (team guidance wins). Delegated issues stay in the delegator's My issues view, so they "maintain visibility and control". Agent work can be filtered by Delegate. The page doesn't specify what other issue context is passed. (fetched) — [Linear Docs: Agents in Linear](https://linear.app/docs/agents-in-linear)

### Inferences
- Aquila's paste-but-don't-send matches the review-first stance (GitHub tells you to review output, and Linear keeps the human visible), while giving more control at the *input* step than Copilot or Linear do. Keep it, but (a) show a preview of the pasted text, or at least its sections (spec path, flag, open checkboxes, changed files), on hover or as an expandable "What Claude gets"; and (b) link the new session back to the spec so it shows under "sessions that worked on it", like Linear's Delegate filter.
- Equivalents of GitHub's optional fields that would help: choose the project directory or worktree, and an optional one-line extra instruction before opening.
- Pass a **file path reference** (`@specs/in-progress/X.md`) rather than pasting the whole spec, to keep the prompt small. Paste only the flag and what's left. This is inference; no source compares the two.

### Gaps
- I found no first-party or forum data on how users react to "draft-not-sent" versus "auto-start" handoffs. Devin and Linear→agent integrations (e.g. which issue fields Devin or Cursor receive) were not researched within the tool-call budget.
- I didn't look for HN or Reddit sentiment on "Assign to Copilot".
