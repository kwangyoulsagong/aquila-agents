# How AI-coding and dev-planning tools link specs to work and surface "what needs attention" (as of Dec 2026)

## Kiro (AWS): spec-driven development, task execution, first UI

### Takeaway
A Kiro spec is three Markdown files: requirements, design and tasks. tasks.md becomes a dependency graph that the agent runs in "waves", and the UI shows each task's status (in progress, then completed) in real time. The spec documents themselves (with a Review button for inline comments) are the main surface. Traceability runs task → requirement number. It is mostly a "spec-first" tool, not "spec-anchored".

### Cited Findings
- A spec has three phases: requirements (or a bug analysis), design and tasks. requirements.md holds user stories and acceptance criteria. bugfix.md records current, expected and unchanged behavior. design.md covers architecture, sequence diagrams, data flow, error handling and test strategy. tasks.md is an implementation plan of "trackable tasks with clear outcomes" — [Kiro docs: Specs](https://kiro.dev/docs/specs/)
- Kiro builds a dependency graph from tasks.md and groups tasks into waves. "Waves execute sequentially; tasks within a wave execute concurrently." Tasks can run one at a time or all at once, and "run all" is what triggers parallel waves — [Kiro docs: Specs](https://kiro.dev/docs/specs/)
- In the IDE, CLI and Web, the task execution UI "displays real-time status updates": tasks move to in-progress, then completed. On mobile, the spec view shows requirements.md, design.md and tasks.md — [Kiro docs: Specs](https://kiro.dev/docs/specs/)
- A floating Review button on the requirement, design and bugfix documents opens Markdown Review. You comment on specific passages and send all the comments to the agent at once — [Kiro docs: Specs](https://kiro.dev/docs/specs/)
- Requirements are user stories with GIVEN/WHEN/THEN acceptance criteria, and "tasks trace back to requirement numbers". Kiro's memory bank is called "steering". Böckeler classifies Kiro as mostly spec-first (article dated 15 Oct 2025) — [Böckeler, martinfowler.com](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Steering setup analyzes the codebase and generates structure.md, tech.md and product.md. You "can modify the specification files and regenerate the implementation plan without losing your entire conversation history" (July 2025, older) — [Kiro blog: From chat to specs](https://kiro.dev/blog/from-chat-to-specs-deep-dive/)
- Kiro turned a small bug into "4 user stories with 16 acceptance criteria", which Böckeler called "a sledgehammer to crack a nut" — [Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Some HN developers reported that SDD slowed development (Aug 2025) — [InfoQ](https://infoq.com/news/2025/08/aws-kiro-spec-driven-agent). An HN mirror quotes a commenter whose spec produced "massive task lists (12+ tasks with 4+ sub-tasks each)" (mirror only, not verified against the original thread) — [hn.svelte.dev mirror](https://hn.svelte.dev/item/45610996)
- Drift anecdote: someone edits tasks.md directly to unblock themselves, nobody re-syncs, and two weeks later the spec describes a design the code no longer follows — [DEV: Kiro review 2026](https://dev.to/pickuma/amazon-kiro-review-awss-spec-driven-agentic-ide-in-2026-4f48)
- AWS Builder Center recommends specs for complex features that span several services or carry expensive regression risk, and not for rapid experimentation — [AWS Builder Center](https://builder.aws.com/content/3IFTNGaJovHzkkmqhZQpOFqDWLu/spec-driven-development-with-kiro-under-pressure)

### Inferences
- Kiro's attention surface is spec-centric: you open a spec and see its tasks with status. Requirement-number traceability (task → R#) is the pattern closest to the FE-REQ-030 IDs in this app's notes graph.
- Wave/dependency status per task maps directly onto "to-do nodes with status dots" in a graph.

### Gaps
- Could not confirm from the fetched pages whether Kiro uses EARS notation; the docs page did not mention it.
- No source found for a cross-spec dashboard in Kiro (a "progress across all specs" view). The UI looks per-spec.

## GitHub Spec Kit, Copilot coding agent / Mission Control

### Takeaway
Spec Kit is a command-driven pipeline (constitution → specify → plan → tasks → implement, now plus a "converge" loop) that writes Markdown artifacts, with each spec on its own branch. Copilot coding agent ties work to GitHub objects: issue → copilot/ branch → draft PR → session log. Its attention surfaces are the agents panel, the repo Agents tab and "mission control".

### Cited Findings
- The current README lists the skills `/speckit-constitution`, `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement` and `/speckit-converge`, the last repeated with implement until it reports `Converged`. Bug artifacts go under `.specify/bugs/<slug>/` and assessments under `.specify/assessments/<slug>/` — [github/spec-kit](https://github.com/github/spec-kit)
- Spec Kit creates many Markdown files per spec and gives each spec its own branch, which suggests a lifetime tied to a change request rather than a feature. Böckeler: "I'd rather review code than all these markdown files". Agents ignored research notes and created duplicate classes — [Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Tessl is the only tool reviewed that explicitly aims to be spec-anchored or spec-as-source. Generated code carries a "GENERATED FROM SPEC - DO NOT EDIT" header, mapping one spec to one file — [Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Assigning an issue to Copilot makes it react with 👀, create a `copilot/` branch, open a draft PR linked to the issue and start a session. Later comments on the issue are not seen by the agent, so you steer through PR comments — [GitHub docs: use cloud agent](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/use-cloud-agent-on-github); [GitHub docs: track sessions](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/track-copilot-sessions)
- Session logs open from the PR timeline event "Copilot started work… → View session" — [GitHub docs: coding agent logs](https://docs.github.com/en/copilot/using-github-copilot/coding-agent/using-the-copilot-coding-agent-logs)
- The agents panel is available on every github.com page and lists running and past sessions (Aug 2025) — [GitHub blog: Agents panel](https://github.blog/news-insights/product-news/agents-panel-launch-copilot-coding-agent-tasks-anywhere-on-github/)
- Mission control lets you assign tasks across repos, pick a custom agent, watch real-time logs, steer mid-run (pause, refine, restart) and jump to the resulting PRs — [GitHub changelog, Oct 2025](https://github.blog/changelog/2025-10-28-a-mission-control-to-assign-steer-and-track-copilot-coding-agent-tasks/); [GitHub blog: orchestrate with mission control](https://github.blog/ai-and-ml/github-copilot/how-to-orchestrate-agents-using-mission-control/)
- A repository "Agents" tab gives a mission-control style view inside the repo (Jan 2026, public preview) — [GitHub changelog](https://github.blog/changelog/2026-01-26-introducing-the-agents-tab-in-your-repository)

### Inferences
- On GitHub the spec is the issue body, and the review artifact is the PR. Attention is "sessions running or done → PR to review". The session log hangs off the PR, not off the spec.
- Spec Kit has no built-in dashboard. Its "progress" is the tasks file plus the branch.

### Gaps
- Did not fetch Spec Kit's task-format docs (T001 IDs, [P] parallel markers), so those details are unverified here.
- Copilot Workspace's status (sunset or merged into the coding agent) was not confirmed in this pass.

## Cursor, Claude Code, Codex, Conductor (agent-session hubs)

### Takeaway
The session/agent hubs converge on one model: a sidebar list of parallel agent threads, each in its own worktree or branch, with a review/diff pane and notifications for "needs input" and "done". Specs and plans live in files (CLAUDE.md, rules, plan mode) rather than as linked first-class objects. Claude Code exposes attention states through hook events.

### Cited Findings
- Cursor 3 (2 Apr 2026) added a separate Agents Window beside the IDE — [Medium: Cursor 3](https://medium.com/@tentenco/cursor-3-ships-an-agent-first-interface-heres-what-it-actually-changes-1f2bf8f383e2); [DEV: Cursor 3 review](https://dev.to/jangwook_kim_e31e7291ad98/cursor-3-review-background-agents-and-the-agent-first-ide-7me)
- Cursor changelog: "Run isolated tasks in the background across different branches. When you're ready to test changes, move any branch into your local foreground with one click" — [Cursor changelog](https://www.cursor.com/changelog)
- Agents Window review uses file-level diffs (stage, unstage, revert) through a Review button and diff tab, not per-change Approve/Undo (staff forum answer, not official docs) — [Cursor forum](https://forum.cursor.com/t/when-using-agents-window-should-approve-undo-diffs-be-visible-and-actionable-in-the-files-tab-and-other-questions/160526)
- User-reported noise (Oct–Nov 2026): a "Keep all changes" bar that keeps coming back, a multi-repo view that no longer splits by repo, and the Agent Review toggle missing in Agents Window — [Cursor forum: agents-window tag](https://forum.cursor.com/tag/agents-window/378); [forum thread](https://forum.cursor.com/t/agent-review-toggle-not-visible-in-agents-window-modes-settings/169461)
- Claude Code hook events relevant to attention: `Notification`, `Stop` ("When Claude finishes responding"), `SubagentStop`, `SessionStart`, `UserPromptSubmit`, `PostToolUse`, `TaskCreated`, `TaskCompleted` ("When a task is being marked as completed") and `TeammateIdle` — [Claude Code hooks docs](https://code.claude.com/docs/en/hooks)
- Notification matchers include `permission_prompt`, `idle_prompt`, `elicitation_dialog`, `agent_needs_input`, `agent_completed` and `auth_*`. The docs give a hook that returns `terminalSequence` (OSC 777) to fire a desktop notification "when Claude Code needs attention" — [Claude Code hooks docs](https://code.claude.com/docs/en/hooks)
- The Codex app is a desktop app for running threads in parallel with built-in worktrees, automations and Git, with one project per codebase in one window — [Codex app docs](https://developers.openai.com/codex/app)
- The current Codex docs page shows a sidebar with "Pinned / Projects / Recents", a pinned "Review pull request" item, a "Turn plan mode on" option, "Set a goal to keep pursuing", and Notifications and Scheduled tasks sections (details not described) — [Codex features](https://learn.chatgpt.com/docs/features)
- Third-party (Feb 2026, unconfirmed in official docs): finished automations drop findings into an inbox-style triage area and auto-archive runs with nothing to report — [DEV: Codex mac app](https://dev.to/sivarampg/openais-new-codex-mac-app-is-an-agent-command-center-and-its-lighting-up-the-devtool-wars-3aek)
- Conductor gives each task its own workspace, branch, files, terminal, diff and review path. The flow is: review one diff at a time, check status, open a PR, then merge or archive. It now supports Codex and Cursor as well as Claude Code (vendor docs) — [Conductor docs: parallel agents](https://www.conductor.build/docs/core/parallel-agents); [Conductor: run parallel Claude Codes](https://www.conductor.build/workflows/run-parallel-claude-codes)
- Conductor's own comparison says Claude Code has native `claude --worktree`, and Conductor adds a sidebar, setup/run scripts, diff review and a PR flow — [Conductor vs Claude Code](https://conductor.build/compare/claude-code)

### Inferences
- The shared attention model is three session states: needs input (permission or idle), done (needs review), and running. Diff review is the next action after "done". Aquila already gets these from Claude hooks (`permission_prompt`, `idle_prompt`, `Stop`), and `TaskCreated`/`TaskCompleted` could feed to-do nodes.
- None of these hubs links a session to a requirement ID natively. That linkage is an open niche for a notes graph.

### Gaps
- Did not verify Devin, Factory, Sourcegraph Amp or Zed specifics in this pass (tool-call budget). No sourced claims on them.
- Codex's official docs did not describe status indicators or the review pane in detail.

## Linear and GitHub: default landing views, how docs link to work

### Takeaway
Linear's attention surfaces are the Inbox (now with a Priority tab, Sept 2026), My Issues (with "Focus" grouping) and Reviews/Diffs (PR review inside Linear, with counts "waiting for you / ready to merge"). The default home view is configurable: Linear Agent, Inbox or the Diffs inbox. GitHub's agent surfaces sit on top of issue → PR links.

### Cited Findings
- Priority inbox (3 Sept 2026) adds a Priority tab that separates notifications needing attention from those that can wait. "Linear selects what appears in Priority by default", and you can customize it by source or filter. The example given is a review blocking a release. The same release has Linear Agent linking PRs to their source issues — [Linear changelog](https://linear.app/changelog/2026-09-03-priority-inbox)
- My Issues has tabs for assigned, created, subscribed and recent activity. Default grouping is "Focus", which orders assigned issues by what you'd likely work on first, starting with urgent issues and then issues with SLAs — [Linear docs: My issues](https://linear.app/docs/my-issues)
- Triage is a separate team inbox, excluded from all views by default. Triage Intelligence routes issues, and Triage Automations let Linear Agent act on them (Business/Enterprise) — [Linear docs: Triage](https://linear.app/docs/triage.md)
- The default home view can be switched from Linear Agent to Inbox and others (Apr 2026). The Diffs inbox became a home-view option (Jul 2026) — [Linear changelog page 2](https://linear.app/changelog/page/2) (search snippet; individual entries not fetched)
- Linear Diffs is "Linear's fast and focused review experience" (mobile, 5 Nov 2026). It shows what needs review in the inbox, filters Reviews by the project, team and priority of linked issues, and covers approvals, change requests, checks, conflicts and merge status. Reviews tab counts show reviews "waiting for you or ready to merge". Coding agents can re-run failed GitHub Actions, and Codex appears as a reviewer — [Linear changelog: Mobile diffs](https://linear.app/changelog/2026-11-04-mobile-diffs)
- Linear integrations exist for the Codex agent (Dec 2025) and the Cursor agent (Aug 2025) — [Linear: Codex agent](https://linear.app/changelog/2025-12-04-openai-codex-agent); [Linear: Cursor agent](https://linear.app/changelog/2025-08-21-cursor-agent)

### Inferences
- The industry pattern for the default landing view is an inbox/priority list of items needing *you* (reviews, blocked items, mentions), with a personal work list a click away. Linear deliberately ranks the list (Focus, Priority) instead of showing everything.
- Linear moving code review (Diffs) next to issues shows the issue ↔ PR ↔ review link becoming one surface.

### Gaps
- Did not fetch GitHub docs on issue-closing keywords or Projects default views, so those are unsourced here.
- How Linear Docs/Project documents link to issues (spec ↔ issue) was not researched in this pass.

## Spec drift and requirement IDs in code or commits

### Takeaway
Spec drift is widely recognized but mostly handled by hand or by emerging research tools. Practitioners check specs against code at completion, not continuously. Proposed detection includes deterministic structural gates, flagging PRs that change code without a spec update, semantic AI diffs, and tracing acceptance criteria to tests.

### Cited Findings
- "Spec-Driven Development as Prescribed and as Practiced" (Agarwal, Singhal, Macvean, Vasilescu, Breaux; arXiv Aug 2026, v5 Nov 2026) draws on Reddit analysis, 21 interviews (8 tool makers) and 266 repos from SpecMine (470,795 spec files across 73,030 repos). Specs include implementation details that may make them decay faster. SDD is used selectively (mainly new features). Agents become more reliable, but planning and review costs rise. "Tool-specific record structures shape what people and agents see." Specs are checked against code "mainly when changes were complete, not continuously" — [arXiv 2608.25202](https://arxiv.org/abs/2608.25202)
- Böckeler: the maintenance strategy is "often left vague or totally open". Spec-as-source risks combining MDD's inflexibility with LLM non-determinism — [Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- A spec-anchored, drift-enforced architecture: regeneration creates new chances to diverge, and passing tests don't prove spec/code agreement — [arXiv 2606.27045](https://arxiv.org/pdf/2606.27045)
- Practitioner guidance: flag a PR that changes a module's code without a spec update, require PRs to link the spec entries they touch, and turn acceptance criteria into tests linked to spec clauses — [Glukhov: keeping specs, tests and code in sync](https://glukhov.org/app-architecture/testing-architecture/specs-tests-code-traceability-ai-development/)
- Structural drift (orphaned code, undeclared dependencies) can be caught by a commit-time gate, but behavioral drift usually can't. Who decides the sync direction (fix the spec or fix the code) is an open question — [Specs Rot Too](https://lipingtababa.github.io/harness-engineering-playbook/en/chapters/02f-spec-decay.html); [levelup: sync direction](https://levelup.gitconnected.com/spec-and-code-drift-who-decides-the-sync-direction-the-masking-diff-and-the-divergence-register-dd1d0de74f0b) (paywalled, snippet only)
- Agents write code that assumes the stale spec is right, and that code is then reviewed by another agent reading the same stale spec — [DEV: Your AI spec is already stale](https://dev.to/t3chn/your-ai-spec-is-already-stale-3h0a)

### Inferences
- A cheap, useful drift signal for Aquila: a requirement ID (e.g. FE-REQ-030) whose linked files changed in commits or sessions after the note's last edit. This mirrors the "code changed without a spec update" heuristic.
- Since practitioners verify at completion, the natural moment to surface "spec may be stale" is when a session finishes (Stop) or a task completes.

### Gaps
- No mainstream product found that tracks requirement IDs in commits as a first-class feature, though the search was limited. Kiro's task → requirement-number links are the closest.

## User feedback: what works, what's noise

### Takeaway
What works: structure for larger features, clarifying intent before delegating, parallel sessions with clear "needs input / review" states. What's noise: heavyweight spec ceremony for small changes, verbose Markdown to review, bloated task lists, flaky review bars, and specs going stale.

### Cited Findings
- Planning and review costs went up, but agent behavior became more reliable. SDD is used selectively — [arXiv 2608.25202](https://arxiv.org/abs/2608.25202)
- Böckeler found the overhead and Markdown review burden too high ("sledgehammer to crack a nut") — [Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Kiro: overkill for small tweaks, "especially with re-generating tasks" — [DEV: Kiro the good, bad and ugly](https://dev.to/fikuri/kiro-the-good-bad-and-ugly-part-in-my-personal-experience-1neh). Product Hunt reviewers like the added structure — [Product Hunt: Kiro](https://www.producthunt.com/products/kiro?page=2)
- Cursor background agents can introduce subtle bugs or miss edge cases (one reviewer) — [DEV: Cursor 3 review](https://dev.to/jangwook_kim_e31e7291ad98/cursor-3-review-background-agents-and-the-agent-first-ide-7me). Review-UI regressions reported in the forum — [Cursor forum](https://forum.cursor.com/tag/agents-window/378)
- Conductor's UI is "clean and relatively straightforward", with useful checkpoints — [madewithlove](https://madewithlove.com/blog/conductor-running-multiple-ai-coding-agents-in-parallel.md)

### Inferences
- The default view should lead with a short, ranked "needs you" list (permission or idle sessions, finished sessions with diffs to review, possibly stale specs). Full specs and graphs should sit behind that list rather than in front of it, which matches Linear's Priority/Focus and the agent hubs' session lists.
- Avoid making every to-do or acceptance criterion a top-level item. Task-list bloat is a repeated complaint.

### Gaps
- No direct Reddit (r/ClaudeAI, r/cursor, r/ExperiencedDevs) threads were fetched. Reddit sentiment comes only through the arXiv study's summary.
