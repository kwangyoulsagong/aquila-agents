# SDD tools for AI coding agents: artifacts, lifecycle, status/progress display (as of Dec 2026)

Research date: 2026-12-02. About 18 tool calls. Primary sources were preferred. Third-party skill registries and mirrors (tessl.io/registry, skills.sh) are flagged where used.

## 1. GitHub Spec Kit: artifacts, lifecycle, status view

### Takeaway
Spec Kit writes per-feature folders `specs/NNN-slug/` (spec, plan, research, data-model, contracts, quickstart, tasks) under a project constitution, with one git branch per feature. Progress lives only in markdown: `- [ ] T001 [P] [US1]` task checkboxes plus review checklists, and there is no status command or dashboard. In 1.0 (Oct 2026) the closing step is `/speckit-converge`, which you repeat until it reports `Converged`. `taskstoissues` turns tasks into GitHub issues.

### Cited Findings
- Commands in the current README (hyphen naming): `/speckit-constitution`, `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-converge`. The README says to repeat implement + converge until convergence reports `Converged`. — [github/spec-kit README](https://github.com/github/spec-kit)
- A news item on the repo mentions "Spec Kit 1.0" and an expanded toolkit (dated Oct 16, 2026). Prerequisites are Python 3.11+ and uv. — [github/spec-kit](https://github.com/github/spec-kit)
- Optional extensions (`specify extension add bug|assess`) add more commands and folders:
  - The bug extension writes `.specify/bugs/<slug>/` and ends with a verdict of `verified` / `partial` / `failed`.
  - The assess extension writes `.specify/assessments/<slug>/decision.md` with `go` / `needs-clarification` / `kill`.
  - Spec Kit also has hooks before and after commands, presets, workflows, bundles and catalogs. — [README](https://raw.githubusercontent.com/github/spec-kit/main/README.md)
- Older docs use the dot naming `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.analyze`. Böckeler's Oct 2025 article uses `/specify`, `/plan`, `/tasks`. The naming changed over time, so treat the old names as legacy. — [spec-driven.md](https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md); [Fowler/Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- **Files:**
  - `memory/constitution.md` holds the nine articles.
  - `specs/[branch-name]/` (e.g. `specs/003-chat-system/`) contains `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `tasks.md`.
  - Optional `implementation-details/`.
  - (The repo listing also shows `.specify/memory`. The README doesn't say so, but the constitution is probably at `.specify/memory/constitution.md` in newer layouts.) — [spec-driven.md](https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md); [repo](https://github.com/github/spec-kit)
- **Numbering and branches:** specify scans the existing specs for the next number (001, 002, …, more digits as needed) and creates a semantic branch automatically, e.g. `003-chat-system`. — [spec-driven.md](https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md)
- **Ambiguity markers:** `[NEEDS CLARIFICATION: question]`.
- **Review checklists:**
  - Requirement completeness: no markers remain, requirements are testable, success criteria are measurable.
  - Plan "Phase -1 gates": Simplicity (≤3 projects), Anti-Abstraction, Integration-First.
  - Failed gates must be justified in a "Complexity Tracking" section. — [spec-driven.md](https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md)
- **Task format:**
  - `[ID] [P?] [Story] Description`, e.g. `- [ ] T012 [P] [US1] Create [Entity1] model in src/models/[entity1].py`.
  - Phases: Setup → Foundational (blocking) → one phase per user story in priority order (P1, P2…), each with Goal, Independent Test and a Checkpoint → Polish.
  - The template defines no status field beyond the checkbox. — [tasks-template.md](https://raw.githubusercontent.com/github/spec-kit/main/templates/tasks-template.md)
- **Status in files:** Böckeler notes heavy use of checklists inside the files (user clarifications, constitution violations, research tasks, execution status) acting as a "definition of done", but "the AI interprets them, so compliance isn't guaranteed." — [Fowler/Böckeler, Oct 2025](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- **`/speckit.taskstoissues`:**
  - Parses T-IDs, phases and [P] markers from tasks.md and creates dependency-ordered GitHub issues via the GitHub MCP server or `gh issue create`.
  - Only works when `origin` is GitHub.
  - Newer versions match task IDs to avoid duplicates.
  - There is an optional `after_taskstoissues` hook in `.specify/extensions.yml`.
  - Mostly verified from mirrors and community skill copies, not the official repo. — [tessl mirror of spec-kit skill](https://tessl.io/registry/tessl-labs/spec-kit/0.6.4/files/skills/speckit-09-taskstoissues/SKILL.md); [gitcode copy of template](https://gitcode.com/m0_59527332/spec-kit/blob/main/templates/commands/taskstoissues.md)

### Inferences
- A board can derive Spec Kit status from the filesystem:
  - Which artifacts exist (spec only, plan, tasks).
  - Remaining `[NEEDS CLARIFICATION` markers.
  - Checked vs total `- [ ] T###` lines, per phase and per `[USn]`.
  - The branch name matching the folder name.
- `T###` and `US#` IDs are stable keys for linking tasks to sessions and commits.

### Gaps
- I could not confirm from the 1.0 README whether `/speckit-clarify`, `/speckit-analyze` and `/speckit-checklist` are still core commands.
- I found no official description of what `converge` writes to disk.
- I found no Spec Kit CLI status or dashboard command. None appears in the README.

## 2. Amazon Kiro: how it shows task progress and spec state

### Takeaway
Kiro (now 1.0, across IDE, CLI, Web and Mobile) keeps `requirements.md` (or `bugfix.md`), `design.md` and `tasks.md` per spec, gated phase by phase. Its task execution interface shows each task as in-progress or completed in real time, with "Start task" links and "Run all tasks", which runs tasks in dependency waves. It also has Markdown Review for commenting on specs.

### Cited Findings
- **Files:** each spec has requirements.md (or bugfix.md: current, expected and unchanged behaviour), design.md (architecture, sequence diagrams, data flow, error handling, testing strategy) and tasks.md ("discrete, trackable" tasks). — [kiro.dev/docs/specs](https://kiro.dev/docs/specs/) (page updated Nov 15, 2026)
- **Phases:** Requirements (or Bug Analysis) → Design → Tasks.
  - Feature specs come in Requirements-First and Design-First variants.
  - "Quick Spec" generates all three "in one pass without approval gates".
  - A floating **Review** button opens Markdown Review, where you comment on exact passages and send the comments to the agent. — [kiro.dev/docs/specs](https://kiro.dev/docs/specs/)
- **Task status:** the "task execution interface for tasks.md" shows real-time status, and tasks are "updated as in-progress or completed". You can run tasks individually or all at once. — [kiro.dev/docs/specs](https://kiro.dev/docs/specs/)
- **Run all tasks:** builds a dependency graph and runs waves. "Waves execute sequentially; tasks within a wave execute concurrently." — [kiro.dev/docs/specs](https://kiro.dev/docs/specs/)
- **Mobile:** the spec view shows the three files. The capability table lists Quick Spec, Analyze Requirements, and Correctness (property-based testing). — [kiro.dev/docs/specs](https://kiro.dev/docs/specs/)
- **UI details from Oct 2025 (older):**
  - Steering files are product.md, tech.md and structure.md.
  - requirements.md holds user stories with GIVEN/WHEN/THEN acceptance criteria.
  - tasks.md tasks link back to requirement numbers.
  - The UI shows a "Task in progress" indicator and a "View changes" button per task. — [Fowler/Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- **How you start a task (sources differ by UI version):**
  - A workshop: "Open the task list and click Start task… status changes to Task in progress". — [AWS UG workshop](https://awsugbne.github.io/kiro-workshop-feb26/executing/running-tasks)
  - The Kiro guide: a "Start Task" link above each task. — [Kiro learn-by-playing](https://kiro.dev/docs/guides/learn-by-playing/05-using-specs-for-complex-work/)

### Inferences
- Kiro's model is a good reference for a board: per-task inline actions (Start, View changes), status per task (not started, in progress, done), phase approval gates, and a run-all wave view.

### Gaps
- I could not fetch the Kiro concepts page (404), so I could not confirm EARS details, requirement ID format or the steering and hooks paths in current docs. EARS and `.kiro/specs/<name>/` are widely reported but were not verified in this pass.
- How Kiro persists in-progress state (inside tasks.md or in IDE state) is undocumented in what I read.

## 3. OpenSpec, BMAD, Tessl, cc-sdd, Agent OS, Traycer and others

### Takeaway
The options split three ways:
- **OpenSpec (v2):** the most "board-ready". It separates `openspec/specs/` (source of truth) from `openspec/changes/<id>/` (proposal, delta specs, design, tasks), archives merged changes to dated folders, and ships `list`, `status`, `view` and `validate` CLIs with JSON output.
- **BMAD:** a real state machine in `sprint-status.yaml` (backlog → ready-for-dev → in-progress → review → done).
- **cc-sdd:** Kiro-style specs for Claude Code and Codex, plus a `spec.json` phase/approval file and a status skill that counts checkboxes.

### Cited Findings: OpenSpec
- **Layout:**
  - `openspec/specs/` holds the truth, organized by domain such as `auth/`.
  - `openspec/changes/<name>/` holds a change, with optional `.openspec.yaml`.
  - `openspec/changes/archive/YYYY-MM-DD-<name>/` holds archived changes.
  - Also `openspec/config.yaml` and `openspec/schemas/<name>/`. — [docs/cli.md](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/cli.md)
- **Change contents:** `proposal.md`, `specs/` (delta specs), `design.md`, `tasks.md`. — [OpenSpec README](https://github.com/Fission-AI/OpenSpec)
- **Delta sections:** `## ADDED Requirements` (appended), `## MODIFIED Requirements` (replaces), `## REMOVED Requirements` (deleted), `## Purpose` (seeds a new spec). RENAMED is not documented on that page.
  - Requirements are `### Requirement:` headings with RFC 2119 MUST/SHALL/SHOULD/MAY wording.
  - Each requirement has `#### Scenario:` blocks in GIVEN/WHEN/THEN. — [docs/concepts.md](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md)
- **Artifact dependency graph:** proposal → (specs, design) → tasks. "Dependencies are enablers, not gates." — [concepts.md](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md)
- **tasks.md:** `- [ ]` checkboxes with hierarchical numbering (1.1, 1.2). — [concepts.md](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md)
- **States:** there is no formal state model, only active (`changes/`) vs archived (`changes/archive/`). — [concepts.md](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md)
- **CLI status features:**
  - `openspec list` (changes or `--specs`, `--json`) prints rows with name, a status such as "No tasks", and age.
  - `openspec view` is an interactive terminal dashboard.
  - `openspec status --change <id>` prints "Progress: 2/4 artifacts complete" and an artifact checklist: `[x]` done, `[ ]` ready, `[-]` blocked, `[~]` skipped.
    - Its JSON has `isPlanningComplete`, `isComplete`, and `artifacts[]` with `status`, `requires` and `missingDeps`.
    - `isPlanningComplete` "does not report whether implementation tasks are complete."
  - `validate --archived` fails if any tasks.md box is unticked in an archived change.
  - `archive` validates, merges deltas into specs, moves the folder, and rolls back on failure. — [docs/cli.md](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/cli.md)
- **Agent skills (v2):**
  - Default profile: `/openspec-explore`, `/openspec-propose`, `/openspec-apply-change`, `/openspec-archive-change`.
  - The expanded profile adds new, continue, ff, verify, bulk-archive and onboard.
  - Codex uses `$openspec-propose`. v1.x used `/opsx:*`.
  - The README demo shows tasks being ticked ("✓ 1.1 Add theme context provider") and a dashboard screenshot.
  - Node 22.20+ is required. — [OpenSpec README](https://github.com/Fission-AI/OpenSpec)

### Cited Findings: BMAD Method
- **Story lifecycle in `sprint-status.yaml`:** backlog → ready-for-dev (a story file exists) → in-progress → review → done. "drafted" is a legacy alias.
  - Sprint-planning generates the file and will not downgrade statuses.
  - dev-story moves stories to review, and code-review moves them to done.
  - Synthesized from search results, mostly mirrors. — [BMAD sprint-status skill (tessl mirror)](https://tessl.io/registry/skills/github/bmad-code-org/BMAD-METHOD/bmad-sprint-status); [BMAD phase 4 (mintlify)](https://www.mintlify.com/bmad-code-org/BMAD-METHOD/workflows/phase-4-implementation); [docs.bmad-method.org](https://docs.bmad-method.org/explanation/sprint-planning/)
- **Two sources of truth drifted:** in v6.0.0-alpha.13, code-review marked the story file done while `sprint-status.yaml` still said "review" (reported Dec 2, 2025, fixed by PR #1028 on Dec 6, 2025). — [BMAD issue #1015](https://github.com/bmad-code-org/BMAD-METHOD/issues/1015)
- **Older BMAD v4:** story DoD checklist and review-story task. — [unpkg bmad-method 4.35.0](https://app.unpkg.com/bmad-method@4.35.0/files/bmad-core/checklists/story-dod-checklist.md)

### Cited Findings: cc-sdd (Kiro-style SDD for Claude Code, Codex and others)
- **v3.0 skills:**
  - `/kiro-discovery` writes `brief.md` and `roadmap.md`.
  - `/kiro-spec-init`, `-requirements`, `-design` and `-tasks` cover the phases.
  - `/kiro-impl` runs approved tasks with per-task review subagents and records task state so work can resume.
  - Also `/kiro-spec-batch`, `/kiro-steering` and `/kiro-validate-gap`. — [gotalab/cc-sdd](https://github.com/gotalab/cc-sdd)
- **Files and agents:**
  - requirements.md is in EARS format.
  - design.md uses Mermaid and has a File Structure Plan.
  - tasks.md tasks carry `_Boundary:_` and `_Depends:_` annotations.
  - Claude Code and Codex are stable. Cursor, Copilot, Devin, OpenCode, Gemini CLI and Antigravity are beta. — [gotalab/cc-sdd](https://github.com/gotalab/cc-sdd)
- **`kiro-spec-status` skill:**
  - Reads `{KIRO_DIR}/specs/<name>/spec.json` for phase and approval status, plus brief, requirements, design and tasks.
  - Counts requirements and acceptance criteria.
  - Counts tasks by parsing `- [x]` vs `- [ ]`.
  - Reports current phase, completion % per phase, task breakdown, boundary context, revalidation watchlist, next actions and blockers. — [kiro-spec-status (tessl mirror)](https://tessl.io/registry/skills/github/gotalab/cc-sdd/kiro-spec-status)

### Cited Findings: Tessl
- **Oct 2025 framework:**
  - Files: `.tessl/framework`, KNOWLEDGE.md, AGENTS.md, and `*.spec.md` files with `@generate` / `@test` tags and an API section.
  - Generated code is marked "GENERATED FROM SPEC - DO NOT EDIT", one spec per code file.
  - Commands: `tessl document --code` (reverse-engineers a spec) and `tessl build`. The CLI also runs as an MCP server.
  - Böckeler describes no status mechanism. — [Fowler/Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- **Launch:** the Spec Registry launched in open beta with 10,000+ library-usage specs, and the Framework in closed beta. — [Tessl blog](https://tessl.io/blog/tessl-launches-spec-driven-framework-and-registry/)
- **2026:** a third-party review says that as of Jan 29, 2026 Tessl repositioned toward a versioned skills registry (`tessl install`), with a Snyk security score per skill from March 2026. I could not confirm this from official sources. — [codemyspec Tessl review](https://codemyspec.com/blog/tessl-review); [rywalker](https://rywalker.com/research/tessl)

### Cited Findings: Agent OS (Builder Methods)
- **Current docs:** shape-spec runs in plan mode and saves to a dated folder under `agent-os/specs/` (plan, scope and decisions, references, standards). — [shape-spec](https://buildermethods.com/agent-os/shape-spec)
- **v2 (older):**
  - `planning/requirements.md` plus `visuals/`, starting from `agent-os/product/roadmap.md`. — [v2 shape-spec](https://buildermethods.com/agent-os/v2/shape-spec)
  - `tasks.md` groups tasks by specialty (DB, API, UI, testing), TDD-ordered. — [create-spec](https://buildermethods.com/agent-os/create-spec)

### Cited Findings: Traycer
- **Plan Mode:** file-level plans.
- **Phase Mode:** multiple phases, each with objectives, deliverables and file changes, run sequentially.
- **Verification:** each phase is checked against its plan, and fix suggestions come back as UI comments.
- Plans are handed off to Cursor, Claude Code, Cline or Copilot. — [Traycer phases docs](https://docs.traycer.ai/tasks/phases); [Traycer blog](https://traycer.ai/blog/build-with-intent-ship-with-confidence)

### Inferences
- **Status mechanisms in use:**
  - **Task checkboxes:** Spec Kit, Kiro, OpenSpec, cc-sdd, Agent OS.
  - **Folder-based states:** OpenSpec active vs archive. Nobody uses folders for todo / in-progress / done.
  - **YAML/JSON status fields:** BMAD `sprint-status.yaml`, cc-sdd `spec.json`, OpenSpec `.openspec.yaml` (flags only).
  - **IDs:** Spec Kit T001/US1/P1, OpenSpec 1.1 numbering, Kiro requirement numbers.
- **Links to the outside world:** only Spec Kit (issues via taskstoissues) and branch naming (Spec Kit) link specs to GitHub. None of the tools I read links specs to agent sessions, commits or PRs. That is an open niche for a session-hosting app.
- BMAD's sync bug shows the risk of keeping status in two places. A board should pick one source of truth or derive status from the files.

### Gaps
- Not researched within the call budget: Claude Code plan mode and community spec slash commands, Cursor plans (`.cursor/plans` location unconfirmed), Windsurf, Augment, Factory, Devin. I make no claims about them.
- BMAD's official docs page redirected, and the tessl mirror is now 410, so I did not verify the exact `sprint-status.yaml` schema and story file fields (Status line, Dev Agent Record) from primary sources.

## 4. Criticisms and limitations

### Takeaway
The recurring complaints are spec drift (prose diverges silently from code), too much verbose markdown to review, one heavyweight workflow forced on every problem size, and agents ignoring the spec anyway.

### Cited Findings
- **Review burden and verbosity:**
  - Spec Kit produced verbose, repetitive files that were "tedious to review".
  - Kiro turned a small bug into 4 user stories with 16 acceptance criteria.
  - Böckeler would "rather review code than all these markdown files"; SDD tools need "a very good spec review experience".
  - Spec-as-source is reminiscent of model-driven development, with added non-determinism. — [Fowler/Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- **Agents ignore specs:** an agent ignored notes about existing classes and generated duplicates.
- **Spec lifetime unclear:** branch-per-spec in Spec Kit implies a spec lives for one change, not the feature's lifetime. — [Fowler/Böckeler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- **Drift:** the spec may be discarded or left to drift once code passes tests. — [arXiv 2602.00180](https://arxiv.org/html/2602.00180v1)
- **Drift is the same old docs problem:** keeping specs in sync is the same challenge as docs and READMEs. — [DZone, Jul 2026](https://dzone.com/articles/spec-driven-development)
- **Prose drifts silently:** "nothing fails when they diverge", and teams skip updates because re-running approval is slow. — [DEV: prose-spec drift trap](https://dev.to/tmfrisinger/spec-driven-development-is-the-prose-spec-drift-trap-reborn-4p99); [DEV: stale spec](https://dev.to/kunalsharda/spec-driven-development-with-ai-is-real-now-the-stale-spec-is-the-part-nobody-fixed-2001)
- **Fuzzy term:** self-identification "leads to a lot of drift and a lot of fuzziness in the name". — [Thoughtworks podcast](https://www.thoughtworks.com/en-gb/insights/podcasts/technology-podcasts/what-is-spec-driven-development)

### Inferences
- **For a spec board:**
  - Make review cheap: diff and summary views, comment-to-agent as in Kiro's Markdown Review.
  - Show drift signals: spec last modified vs code commits, unticked boxes in merged or archived work, leftover clarification markers.
  - Support small and large flows: quick-spec vs full gates.

### Gaps
- I found no quantitative study of SDD adoption or of drift rates.
