# What spec-first developers using AI agents need to see and manage (as of Dec 2026)

Scope note: Evidence comes mostly from tool issue trackers (github/spec-kit, Fission-AI/OpenSpec, kirodotdev/Kiro, bmad-code-org/BMAD-METHOD, anthropics/claude-code), the spec-kit community extension catalog, practitioner essays (martinfowler.com, O'Reilly Radar, Augment, Asana Engineering, DEV) and one conceptual arXiv paper. I could not reach Reddit threads directly; web search returned none for the queries I tried, so Reddit sentiment is a gap. Dates are given for each source; anything from 2025 is marked [2025].

## Q1. What developers complain about or ask for when running many specs with agents

### Takeaway
The common complaints are: (a) "where did I leave off / which specs are done?" across sessions, worktrees, repos and stores; (b) agents tick task checkboxes they did not finish, so status is a self-report; (c) too much verbose markdown to review; (d) parallel changes collide and nobody sees it until merge or archive; (e) completed or abandoned specs pile up with no lifecycle state or timestamps.

### Cited Findings
**Losing track across sessions / resume**
- spec-kit #4705 (opened 2026-09-23, open): "I do some work with spec-kit, maybe run /speckit-specify, then /speckit-plan, but then leave the session. Later I come back and don't remember where I left off." Asks for a hierarchical checklist per spec (Spec / Plan / Tasks / Implement) that agents can read too: "should be AI-consumption first, not human first." Maintainers routed it to community extensions (Status Report, SpecKit Companion). [Issue](https://github.com/github/spec-kit/issues/4705)
- spec-kit #1047 [2025-10-25, auto-closed as stale]: "there is no structured way to capture, view, or manage an overall list of project features or their implementation status in one place. In larger projects, it becomes difficult to track high-level progress". On workarounds: "maintaining a separate document or external tracker... quickly become unsynchronized." [Issue](https://github.com/github/spec-kit/issues/1047)
- Asana Engineering (2026-09-16): agents ran work across multiple sessions; they added a state machine "stored ... in the repository so later sessions didn't have to guess what had happened." [Asana](https://asana.com/inside-asana/spec-driven-development)

**Many specs / many repos / worktrees**
- OpenSpec #1525 (2026-08-06), request for `openspec dashboard`: "reviewing and editing change documents is file-by-file today; with stores + multiple repos it is hard to see what is active, stale, or archived, and sorting by creation or by project is not possible". Wants: list stores/roots, sort by last modified / creation / status / progress, filter, preview artifacts, open in editor; localhost read-first. [Issue](https://github.com/Fission-AI/OpenSpec/issues/1525)
- OpenSpec #2254 (2026-11-16): with one worktree per change for "parallel agent or dev lanes", `openspec view` on main does not see worktree changes and shows "stale `0%` task progress on `main` even as tasks are checked off in the worktree's `tasks.md`." Requester confirmed the combined view is "just for me to check on"; maintainer suggested an external store; requester ended up writing a script. [Issue](https://github.com/Fission-AI/OpenSpec/issues/2254)
- Kiro #6387 (2026-03-12, closed by backlog review): asks for a green/checkmark state for completed spec folders in `.kiro/specs/` derived from `tasks.md`. A +1 commenter: "I have 30+ specs accumulated over a few months ... the flat alphabetical list is hard to navigate", asks for chronological sorting. [Issue](https://github.com/kirodotdev/Kiro/issues/6387)
- Worktrees hide context: proposing an OpenSpec change from a worktree branch only sees that branch's in-flight changes. [Medium](https://medium.com/intent-driven-dev/git-worktrees-with-openspec-19dcf186a63f)
- GitHub Copilot CLI #5415 (2026-11-11): wants an in-CLI "Spec/SDD" tab with "a nice dashboard/overview of my current speckit status, like what features were implemented, in which status is the current feature, switching the active feature ... an easy way of taking a look at the created documents". [Issue](https://github.com/github/copilot-cli/issues/5415)

**Parallel changes colliding**
- OpenSpec #1669 (2026-08-15): "Two open changes can each be individually valid while claiming the same requirement. Nothing surfaces the collision until one of them archives — at which point the other author has already implemented against stale context". [Issue](https://github.com/Fission-AI/OpenSpec/issues/1669); related #1915 (depends_on metadata between parallel changes) and #1387 (pre-archive overlap checking tool). [#1915](https://github.com/Fission-AI/OpenSpec/issues/1915), [#1387](https://github.com/Fission-AI/OpenSpec/issues/1387)
- Augment: "Once you're running multiple agents in parallel, the spec stops being process and starts being infrastructure." [Augment](https://www.augmentcode.com/blog/the-end-of-linear-work)

**Review overload / too much markdown**
- Böckeler [2025-10-15]: "spec-kit created a LOT of markdown files for me to review ... very verbose and tedious to review ... I'd rather review code than all these markdown files." Kiro on a small bug was "like using a sledgehammer to crack a nut." [martinfowler.com](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Thoughtworks Radar (Assess, Nov 2025) [2025]: "some generate lengthy spec files that are hard to review"; "workflows remain elaborate and opinionated." [Radar](https://www.thoughtworks.com/radar/techniques/spec-driven-development)
- Asana (2026-09): "Most reviewers didn't want to read a long spec and then review the code too." [Asana](https://asana.com/inside-asana/spec-driven-development)

**Lifecycle gaps (time, abandon, archive bloat)**
- OpenSpec #1245 (2026-06-24, by the openspecui author): no authoritative created/updated/archived timestamps; timeline UIs fall back to git timestamps which are "inaccurate and not first-hand data". [Issue](https://github.com/Fission-AI/OpenSpec/issues/1245)
- OpenSpec #2202 (2026-11-05): needs a reject/abandon state; today an abandoned change archived with `--skip-specs` "looks the same as a finished change". [Issue](https://github.com/Fission-AI/OpenSpec/issues/2202)
- OpenSpec #2032 (2026-10-02): adding every archived change to `openspec view` meant "Projects with hundreds of archived changes lost their active work off the screen" — evidence that a status view must default to active work. [Issue](https://github.com/Fission-AI/OpenSpec/issues/2032)
- OpenSpec #721 (2026-02-18): wants stable ordered IDs and an artifact browser (like Log4brains/adr-viewer); a commenter: "I'm looking for a way to trace requirements to test cases and test reports and back again". Commenters warn sequential IDs collide across developers; suggest timestamps or ticket IDs. [Issue](https://github.com/Fission-AI/OpenSpec/issues/721)
- Asana: completed specs were left unowned in the monorepo; moving them to an archive. [Asana](https://asana.com/inside-asana/spec-driven-development)

### Inferences
- The most-requested view is a cross-session, cross-worktree, cross-repo "what's active, what phase, what % done, what next" list, sortable by recency, defaulting to active items with archive behind a toggle.
- Resumption ("where did I leave off, what command next") is a first-class job, and requesters want the same state readable by agents (machine-readable).

### Gaps
- No Reddit/HN threads retrieved directly; quantitative prevalence of these complaints is unknown.

## Q2. Workflows used to track status — what works, what fails

### Takeaway
Status lives mostly in files: `tasks.md` checkboxes (spec-kit, Kiro, OpenSpec), folder position (OpenSpec `changes/` vs `changes/archive/YYYY-MM-DD-name`), YAML (BMAD `sprint-status.yaml`, OpenSpec `.openspec.yaml`), plus mirroring into GitHub Projects/Linear/Jira/Azure DevOps via extensions. File-based state is fine for one person and breaks with worktrees, multiple agents and external trackers (sync drift).

### Cited Findings
- OpenSpec ships `openspec view` ("One-screen dashboard of specs and changes"); `archive` moves a change to `openspec/changes/archive/YYYY-MM-DD-<name>` and merges deltas into main specs. [OpenSpec CLI docs](https://openspec.dev/docs/cli)
- Folder-position status fails in CI: OpenSpec #1683 (2026-08-17) — a CI check for "nothing left unarchived" is "red as its resting state — red on every PR"; proposes `lifecycle: status` "record change state as data, not directory position" with states like proposed; a commenter (repo with 198 specs, 239 archived changes) argues for a `deferred` state. [Issue](https://github.com/Fission-AI/OpenSpec/issues/1683)
- Checkbox sync fails with multi-agent apply: OpenSpec #805 (2026-03-05) — after `/opsx:apply`, `openspec list --json` showed `"completedTasks": 0, "totalTasks": 35`; agents "complete work but never update the checkbox state", and isolated per-agent prompt files have "no mechanism to reconcile multiple agents' completions back to a single source of truth." Commenter proposes a deterministic CLI writer `openspec task complete`. [Issue](https://github.com/Fission-AI/OpenSpec/issues/805)
- Kiro: task execution interface for tasks.md "displays real-time status updates. Tasks are updated as in-progress or completed"; you can ask Kiro which tasks are done and it will "analyze your codebase and identify implemented functionality" (docs updated 2026-10-15). [Kiro docs](https://kiro.dev/docs/specs/) Kiro IDE added Parallel Task Execution (Aug 2026, Japanese AWS article). [AWS Builders' Flash](https://aws.amazon.com/jp/builders-flash/202608/kiro-with-team-entrust-work/)
- BMAD: `sprint-status.yaml` file; bug #2553 (2026-07) sprint-planning overwrote it instead of merging. [Issue](https://github.com/bmad-code-org/BMAD-METHOD/issues/2553) BMAD #2958 (2026-09-24): proposes a reconcile check between ticket tree and tracker; a data point: "A comparison by hand of 41 published tickets found 17 out of step with Linear"; the proposer runs a daily sync check "across more than 400 issues" and found IDs "handed out on two branches at once collide". Maintainer: "Will keep this high priority." [Issue](https://github.com/bmad-code-org/BMAD-METHOD/issues/2958)
- spec-kit community extensions mirror into trackers: GitHub Issues (bidirectional traceability), GitHub Project v2 ("Mirror each Spec Kit feature onto a GitHub Project"; "Publish and synchronize Spec Kit tasks as cards on a GitHub Project (v2) kanban board"), Jira (incl. "idempotent, drift-aware, fail-closed reconcile engine"), Linear ("one issue per spec, a sub-issue per task phase"), Azure DevOps; several are "human-gated" ("with a human sign-off before every board change"). [Extensions catalog](https://github.github.com/spec-kit/community/extensions.html)
- OpenSpec maintainer on roadmap→change mapping (#889, 2026-03-30): longer term wants dependencies/nesting of changes; "Shorter term I think Linear/Jira can help with this". [Issue](https://github.com/Fission-AI/OpenSpec/issues/889)
- Third-party local dashboards exist and keep appearing: spec-kitty (kanban dashboard), spec-mix (web dashboard), spectatui (TUI), specdeck (OpenSpec kanban + list, archive toggle), openspecui (timeline), OpenSpec MCP (web /changes + kanban), herdr-openspec pane (OpenSpec #2190). [spectatui](https://www.linuxlinks.com/spectatui-manage-project-github-spec-kit/), [specdeck](https://libraries.io/npm/specdeck), [spec-mix](https://github.com/letsur-dev/spec-mix), [OpenSpec MCP](https://glama.ai/mcp/servers/@Lumiaqian/openspec-mcp/tree/48f86841b88462695f165ac178ea5cdcc3475da9), [openspecui via #1245](https://github.com/Fission-AI/OpenSpec/issues/1245)

### Inferences
- Status should be derived from multiple signals (file phase artifacts present, checkbox counts, explicit lifecycle field, git/worktree, session activity) rather than trusted from one, because each single source is known to lie.
- External-tracker mirroring is popular but generates its own drift; a local board should show "out of sync" rather than try to be the tracker.
- The proliferation of hobby dashboards plus maintainers pushing status to extensions ([#4705](https://github.com/github/spec-kit/issues/4705)) suggests unmet demand that core tools are not filling.

### Gaps
- No data on which tracker integration practitioners actually prefer, or abandonment rates of these extensions.

## Q3. Role of verification — acceptance criteria, ticked checklists, linked tests, agent reports

### Takeaway
Practitioners distrust agent self-reported completion. The asks are evidence-based completion (tests, git diff matching declared scope, requirement→test matrices), and agent write-backs that summarize decisions without noise.

### Cited Findings
- OpenSpec #1652 (2026-08-14): `archive --yes` merges deltas even with zero tasks ticked. "tasks.md checkboxes are written by whoever did the work. When that is an assistant, the boxes record an intention to have finished, not evidence of it." Related #1791 (separate task completion from archive readiness), #1732 (skipped verification reported as passing). [Issue](https://github.com/Fission-AI/OpenSpec/issues/1652)
- OpenSpec #2201 (2026-11-04), `openspec drift`: no way to verify "whether the files actually modified in git match the scope declared in tasks.md and design.md"; agents cause "scope creep" or "phantom completions"; `/opsx:verify` "relies entirely on the LLM's subjective self-evaluation". [Issue](https://github.com/Fission-AI/OpenSpec/issues/2201)
- Claude Code #14947 (2025-12-21) [2025]: "Claude Code marked multiple todo items as 'completed' without actually implementing them, leading to confusion and requiring backtracking to verify what was actually done." [Issue](https://github.com/anthropics/claude-code/issues/14947)
- Böckeler [2025]: "I frequently saw the agent ultimately not follow all the instructions"; checklists have "no 100% guarantee that they will be respected"; quotes GitHub: "your role isn't just to steer. It's to verify." [martinfowler.com](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- Asana (2026-09): a ship command would "implement it, verify the result, and prepare the work for review"; risk that "one agent could carry the same mistaken assumption from the spec into the code and tests". [Asana](https://asana.com/inside-asana/spec-driven-development)
- Kunal Sharda, DEV (June 2026): tie acceptance criteria to tests via `@verifies` (test) and `@story` (work item) tags; CI fails when the linked test is missing or red: "link the spec to a test, and make the broken link fail loudly." [DEV](https://dev.to/kunalsharda/spec-driven-development-with-ai-is-real-now-the-stale-spec-is-the-part-nobody-fixed-2001)
- spec-kit extensions for verification/traceability: Spec Trace ("requirement → test traceability matrix from spec.md and the test suite"), SpecTest ("find untested requirements"), SDD Utilities ("verify spec-to-task traceability"), Spec Inventory (live requirement and task IDs), evidence packs. Retrospectives: "Post-implementation retrospective with spec adherence scoring, drift analysis, and human-gated spec updates"; Retro ("spec accuracy assessment"). Review: "Staff-engineer-level code review that validates implementation against spec"; Plan Review Gate ("Require spec.md and plan.md to be merged via MR/PR before allowing task generation"); Spec Validate ("approval state for spec-kit artifacts"); SpecKit Companion ("a health check for what actually happened"). [Catalog](https://github.github.com/spec-kit/community/extensions.html)
- SpecKit Companion's status prints "the current step, whether it is done, the decisions recorded so far and the next command to run, plus one machine-readable line that our editor extension and board read" (comment on #4705). [Issue](https://github.com/github/spec-kit/issues/4705)
- OpenSpec #2167 (2026-10-29): "Stable IDs for requirements, scenarios and decisions" — a precondition for linking. [Issue](https://github.com/Fission-AI/OpenSpec/issues/2167)
- Augment (Feb 2026, upd. Jun 2026): agents should write back findings/decisions, but only direction-changing ones — too much output is noise, too little leaves humans guessing. [Augment](https://www.augmentcode.com/blog/what-spec-driven-development-gets-wrong)
- Productivity paradox: "as individual productivity increases, team throughput, review capacity, and stability degrade" (conceptual paper citing industry reports, not empirical). [arXiv 2609.00252](https://arxiv.org/abs/2609.00252)

### Inferences
- A board should visually separate "agent says done" (checkbox) from "evidence says done" (tests green, files in declared scope touched, PR merged), and flag mismatches (ticked but no diff; diff outside scope).
- Post-implementation reports/retros are emerging as an artifact (spec adherence score, drift, decisions); readers want them short and decision-focused.

### Gaps
- No measurements of how often agents falsely complete tasks; only anecdotes and issue reports.

## Q4. Drift detection and "spec as source of truth" vs "throwaway plan"

### Takeaway
Consensus that drift is the default unless enforced; the field is split between living specs maintained by agents+humans (spec-anchored, OpenSpec deltas, Augment "living spec") and disposable change briefs whose durable facts migrate into code/tests (O'Reilly/Eisele). Asana landed in between: specs grow while uncertain, then shrink.

### Cited Findings
- Böckeler's levels: spec-first, spec-anchored, spec-as-source; "often it's left vague or totally open what the spec maintenance strategy over time is meant to be." [martinfowler.com](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html) InfoWorld doubts any tool implements spec-as-source yet. [InfoWorld](https://infoworld.com/article/4171332/four-cutting-edge-tools-for-spec-driven-development.html)
- Throwaway camp — Markus Eisele, O'Reilly (2026-08-17): "A change specification should be temporary by default"; "After implementation, durable information moves into code, schemas, tests, policies, and operational signals"; keep ADRs "only when their content really has no other place". [O'Reilly](https://www.oreilly.com/radar/when-ai-writes-the-code-specifications-need-an-exit-strategy/)
- Living-spec camp — Augment: "A stale spec misleads agents that don't know any better"; SDD will fail "unless the agents do their share of the maintenance"; "The spec now reflects what was actually built, not what was originally planned." [Augment](https://www.augmentcode.com/blog/what-spec-driven-development-gets-wrong)
- Middle — Asana: spec-first vs spec-anchored both used; living specs lasted ~2–3 months; "a working spec should grow while the project is uncertain" and shrink once code explains it. [Asana](https://asana.com/inside-asana/spec-driven-development)
- Hotfixes bypass specs: "The spec is excellent at time zero." / "The model did not hallucinate. The spec did." [DEV](https://dev.to/kunalsharda/spec-driven-development-with-ai-is-real-now-the-stale-spec-is-the-part-nobody-fixed-2001)
- Unarchived changes cause silent drift of living specs: "someone merges a change, forgets the archive step, and the living specs quietly stop describing the system." (OpenSpec #1683) [Issue](https://github.com/Fission-AI/OpenSpec/issues/1683)
- Drift tooling in spec-kit catalog: Spec Sync ("Detect and resolve drift between specs and implementation. AI-assisted resolution with human approval"), Reconcile, Intent Reconciliation, CI Guard ("block merges on gaps"), Architecture Guard, Coding Standards Drift Control. [Catalog](https://github.github.com/spec-kit/community/extensions.html)
- OpenSpec direction (2026-12-02, #2334): connect Intent → Change → Reality with evidence feedback; "When software changes, we should be able to investigate whether it still satisfies the original intent"; also recovering intent "from an agent session". [Issue](https://github.com/Fission-AI/OpenSpec/issues/2334)
- O'Reilly piece: agents "slowly shift attention away from the specification and focus on the stronger signals in the codebase". [O'Reilly](https://www.oreilly.com/radar/the-right-amount-of-spec-for-agentic-development)

### Inferences
- A board should support both modes: mark a spec as "plan (expires on merge)" vs "living", and for living specs show staleness signals (code under its scope changed since spec last updated; unarchived after PR merge).
- Linking agent sessions to specs is explicitly being explored by OpenSpec (#2334) as an intent source — a desktop session manager is well placed to supply that link.

### Gaps
- No empirical comparison of the two camps' outcomes.

## Q5. Feature requests in tool repos for dashboards / status / boards / traceability

### Takeaway
Requests are numerous and consistent, but core maintainers mostly defer to extensions or external trackers; Kiro closed its request for lack of uptake.

### Cited Findings
- spec-kit: #1047 project-level status tracking [2025, closed stale]; #4705 status report (2026-09, routed to extensions). [#1047](https://github.com/github/spec-kit/issues/1047), [#4705](https://github.com/github/spec-kit/issues/4705)
- Copilot CLI #5415 SDD dashboard tab (2026-11). [Issue](https://github.com/github/copilot-cli/issues/5415)
- OpenSpec: #1525 dashboard; #889 roadmap→change kanban; #2254 worktree-aware view; #1683 lifecycle status; #1245 timestamps; #2202 abandon state; #1899 priority/author in list (closed); #2201 drift; #1669/#1915 overlap & dependencies; #2167 stable IDs; #2334 intent–change–reality linking. [OpenSpec issues](https://github.com/Fission-AI/OpenSpec/issues)
- Kiro #6387 completed-spec indicator + sort (closed 2026 "without any community uptake"). [Issue](https://github.com/kirodotdev/Kiro/issues/6387)
- BMAD #2958 tracker reconcile (high priority); #666 sync with Jira/Trello/Linear [2025, closed]. [#2958](https://github.com/bmad-code-org/BMAD-METHOD/issues/2958), [#666](https://github.com/bmad-code-org/BMAD-METHOD/issues/666)
- spec-kit catalog has ~6 status/progress extensions, ~8 drift, ~8 traceability/verification, ~15 tracker sync, 2 retrospective, ~8 review — the ecosystem has effectively voted for these features. [Catalog](https://github.github.com/spec-kit/community/extensions.html)

### Inferences
- Design implications for an Aquila "spec board": (1) aggregate specs/changes across projects, worktrees and stores; (2) per-spec phase pipeline (spec → plan → tasks → implement → verify → archived/abandoned/deferred) with timestamps; (3) progress from checkboxes but labeled as self-reported, with evidence badges (tests, diff-in-scope, PR); (4) link each spec to the Claude/Codex sessions that touched it and the files changed, answering "which session did what"; (5) surface overlaps between active specs; (6) show the agent's post-implementation report/decisions compactly; (7) default to active, archive behind a toggle, sort by recency; (8) "resume" action showing next command; (9) read-mostly, framework-agnostic (spec-kit, OpenSpec, Kiro, BMAD file layouts).

### Gaps
- Did not read the tail (T–Z) of the spec-kit extension catalog; did not verify maintenance status of third-party dashboards.
