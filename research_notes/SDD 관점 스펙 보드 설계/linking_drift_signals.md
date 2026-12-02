# Linking and drift/attention signals for a local "spec board" (as of Dec 2026)

Scope: how existing tools link a spec/requirement/issue to the work done on it, how they detect drift or stale status, and which of those signals a local, serverless desktop app (Aquila Agents) can compute from what it already has: Claude Code transcripts and hooks, Codex rollouts, git, spec note files with frontmatter and checklists, and agent reports.

Rating scale used below:
- **Reliability**: *Explicit* means a human or agent wrote the link on purpose (an ID, a magic word, a frontmatter field). *Structural* means it follows mechanically from data (a hash mismatch, a file edited in session X). *Inferred* means it is a heuristic or an IR/LLM guess.
- **Local cost**: *Low* is a file or git read or regex. *Med* is parsing transcripts or walking git history per spec. *High* is embeddings or LLM calls.

## 1. Issue/requirement to code linking conventions (IDs in branches and commits, magic words, PR links)

### Takeaway
Every mainstream tracker links work to an issue through **an ID written into a branch name, commit message or PR text**, sometimes with a verb that also drives a status change. The links are explicit and cheap to parse, but only as complete as people's discipline. Each tool also has narrow rules: Jira's key format, GitHub's default-branch-only closing, Linear's per-team rules. A local app can copy the pattern: regex for spec IDs like `FE-REQ-030` in branch names, commit subjects and bodies, worktree names, and agent prompts.

### Cited Findings
- **Jira Smart Commits.** The syntax is `<ignored text> <ISSUE_KEY> <ignored text> #<COMMAND> <args>`. Commands are `#comment`, `#time` and `#transition` (for example `#resolve`). The key must use the default format of two or more uppercase letters, a hyphen and a number; custom key formats are not supported. A command must stay on one line. The committer's email must match exactly one Jira user. A failed command does not fail the commit (sometimes silently), and a force-push or squash can re-run commands and create duplicates. — [Atlassian: Process work items with Smart Commits](https://support.atlassian.com/jira-software-cloud/docs/process-issues-with-smart-commits/)
- **Linear: branch name.** Putting the issue ID in the branch name links the PR. Linear offers "Copy git branch name" (Cmd/Ctrl+Shift+.) to produce the canonical name. — [Linear docs: GitHub integration](https://linear.app/docs/github)
- **Linear: magic words, three classes.**
  - *Closing* ("close", "fixes", "resolve", "implements"…) moves the issue to the "On PR or commit merge" status.
  - *Non-closing* ("ref", "part of", "contributes to") moves it through other statuses but not to merge/Done.
  - *Relation* ("relates to") links with no status change.
  - Magic words in PR comments do not create links. — [Linear docs](https://linear.app/docs/github)
- **Linear: commit-driven status.** By default a commit with a magic word moves the issue to In Progress on push and to Done when it reaches the default branch. Rules are per team and per target branch (for example, merge to `staging` → QA). When several PRs are linked, the status changes only after the last one reaches the state. "skip"/"ignore ENG-123" stops a link, but an ID in the branch name can re-link it. — [Linear docs](https://linear.app/docs/github)
- **GitHub closing keywords.** The keywords are close/closes/closed, fix/fixes/fixed, resolve/resolves/resolved. Case-insensitive and colon forms (`Closes: #10`) work.
  - They are honored **only when the PR targets the default branch**. On any other branch no link is made and the merge does nothing.
  - A keyword in a commit message closes the issue when the commit reaches the default branch, but the PR is not listed as a linked PR.
  - A keyword link can't be removed from the sidebar; you have to edit the description. — [GitHub Docs: Linking a PR to an issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)

### Inferences
- **ID-in-branch / ID-in-commit regex.** *Explicit*, *Low* cost. Precision is high when IDs have a distinctive shape like `FE-REQ-030`. Recall depends on habit, and agent-made commits often leave the ID out unless they are told to include it. Aquila can raise recall without a server: put the spec ID in the worktree/branch name it creates for a spec, or in the first prompt it sends.
- **Verb classes (closing / non-closing / relation).** Linear's three-way split is worth copying for local commit parsing. "implements FE-REQ-030" is evidence the spec is done; "ref FE-REQ-030" is only evidence of activity.
- **Merged to default branch.** "Commit containing the ID reached the default branch" (`git branch --contains` or `git merge-base --is-ancestor`) is the local equivalent of GitHub/Linear "merged → Done". *Structural*, *Low–Med* cost.
- **Same failure modes locally.** Squash merges and rebases can lose or duplicate ID-bearing commits, so a local scanner should dedupe by spec ID plus patch-id, not by SHA.

### Gaps
- No published precision/recall figures were found for how often developers actually include issue keys in commits (adoption rate). No source quantified Smart Commit or magic-word compliance.

## 2. Suspect links, fingerprints and coverage (Doorstop, Jama, Polarion, Codebeamer)

### Takeaway
Requirements tools flag a **"suspect link"** when an upstream item changes after a downstream item was linked or reviewed. Doorstop does this with **content fingerprints** stored on each link. Jama/Codebeamer do it with admin-configured "fields that trigger suspect". Clearing is always a deliberate human act (review or clear). This is the most directly reusable drift mechanism for a file-based spec board: hash the spec body and store the hash at the moment work started or was last verified.

### Cited Findings
- **Doorstop fingerprint.** Each item has a fingerprint computed from its UID, its `text` and `ref` values, and the UIDs of its links. Extended attributes can be added by config. `active`, `derived`, `normative`, `level` and `header` do not count. It is SHA256 encoded as URL-safe Base64. — [Doorstop docs: Item reference](https://doorstop.readthedocs.io/en/latest/reference/item.html)
- **Doorstop `reviewed` field.** It stores the fingerprint at last review. Doorstop "will use this to detect unreviewed changes to an item by comparing the current item fingerprint to the last reviewed fingerprint." You set it with `doorstop review`, not by hand. — [Doorstop docs: Item reference](https://doorstop.readthedocs.io/en/latest/reference/item.html)
- **Doorstop link fingerprint.** Each link stores the parent's fingerprint; it "is used by Doorstop to detect when a parent item is changed… since such change may also affect its children." — [Doorstop docs: Item reference](https://doorstop.readthedocs.io/en/latest/reference/item.html)
- **Doorstop validation output.** "When the fingerprint of a parent item changes, the link is reported as suspect during validation", for example `WARNING: LLT: LLT005: suspect link: REQ001`. "An item has unreviewed changes" is also a warning. `doorstop clear LLT005 [REQ002 …]` clears suspect links, all of them or only those to the parents you list. — [Doorstop docs: Validation](https://doorstop.readthedocs.io/en/latest/cli/validation.html)
- **Jama suspect links.** They appear "when changes were made to upstream items", meaning the item "might no longer be correct or complete". Only certain fields trigger them, as configured by the org admin per item type. Clearing is manual (Clear / Clear All) after you decide there is no impact or make the fix. — [Jama: Clear suspect links](https://help.jamasoftware.com/en/manage-content/coverage-and-traceability/relationships/clear-suspect-links.html); [Jama: Find suspect links](https://help.jamasoftware.com/en/reference/quick-find/find-suspect-links.html)
- **Jama display issue.** A support article says the UI will not necessarily show all of a project's suspect links, and suggests a custom filter. — [Jama support: Not all suspect links are displayed](https://support.jamasoftware.com/hc/en-us/articles/34383432239373-Not-All-Suspect-Links-are-Displayed)
- **Codebeamer.** It propagates suspects; a per-field "Omit Suspected when changing" property keeps irrelevant field edits from raising the flag. — [PTC Codebeamer: Propagate Suspects reference](https://support.ptc.com/help/codebeamer/r3.0/en/codebeamer/user_guide/ug_propogate_suspects_reference.html)
- **Polarion-connected tools.** Practitioners ask for a way to stop irrelevant Polarion field changes from raising suspects in PTC Modeler. This is noise from status or metadata edits. — [PTC Community thread](https://community.ptc.com/systems-software-engineering-15/edit-attributes-for-suspecting-regarding-the-ptc-modeler-polarion-oslc-integration-142971)
- **LemonTree.Connect.** It marks Enterprise Architect links "suspected" when the imported Polarion element is updated. — [LieberLieber: suspected elements in EA](https://help.lieberlieber.com/Polarion/suspected-elements-in-ea/)
- **IBM ELM.** It has a comparable "link validity" concept. — [IBM docs: Link validity](https://www.ibm.com/docs/SSYMRC_7.2/com.ibm.jazz.vvc.doc/topics/c_linkval.html)

### Inferences
- **Spec edited after work started (fingerprint drift).** *Structural*, *Low* cost. Hash only the normative body of the spec note: requirements and acceptance criteria, excluding frontmatter `status` and checkbox state. This is the Doorstop/Codebeamer lesson that status edits must not raise suspects.
  - Store the hash when a session first touches the spec, and again when status moves to done or verified.
  - If the current hash differs from the hash at done, the spec is "suspect: changed after implementation".
  - Clearing is a one-click "re-verified" action that rewrites the stored hash. Store it in app state or a frontmatter field such as `reviewed:`; do not write to the user's CLI config.
- **Coverage.** Requirements tools commonly report coverage, for example tests per requirement. A local analogue is "spec has ≥1 linked commit / session / test file mentioning its ID". The Jama pages fetched did not state formulas, so treat this as a design choice, not a cited standard.

### Gaps
- Siemens' own Polarion documentation on suspect links was not reached; Polarion behavior is cited only through connected tools.
- No source gave a quantitative false-positive rate for suspect flags.

## 3. Spec Kit / Kiro / OpenSpec / BMAD: checkboxes, status fields and archive steps as status signals

### Takeaway
SDD frameworks keep progress **in the files themselves**:
- Spec Kit and OpenSpec use `tasks.md` checkboxes.
- Kiro uses a task UI over `tasks.md`.
- BMAD uses a story `Status:` field plus `sprint-status.yaml`.
- OpenSpec "archive" moves a change folder into a dated `archive/` folder.

**Agents are instructed to tick tasks and move story status themselves**, so these signals are explicit but agent-written. Documented sync bugs show they can disagree with each other (story file vs sprint file, tasks vs code).

### Cited Findings
- **Spec Kit `/implement`.** Step 8: "For completed tasks, make sure to mark the task off as [X] in the tasks file." Done-when: "All tasks in tasks.md completed and marked `[X]`." — [spec-kit templates/commands/implement.md](https://github.com/github/spec-kit/blob/main/templates/commands/implement.md)
- **Spec Kit checklist gate.**
  - Before implementing, it counts `- [ ]` and `- [x]` in each `checklists/` file and prints a PASS/FAIL table.
  - If anything is unchecked it asks "Some checklists have unchecked items. Do you want to proceed with implementation anyway? (yes/no)".
  - The gate is read-only ("do NOT modify checklist files or markers").
  - For custom checklists, `[x]` "does NOT mean implementation work is complete". — [spec-kit implement.md](https://github.com/github/spec-kit/blob/main/templates/commands/implement.md)
- **OpenSpec layout.** Each change gets `openspec/changes/<name>/` with `proposal.md`, `specs/` (requirements with WHEN/THEN scenarios under headings like "## ADDED Requirements"), `design.md` and `tasks.md` (an "implementation checklist"). The apply step prints ticked tasks and "All tasks complete!". — [OpenSpec README](https://github.com/Fission-AI/OpenSpec)
- **OpenSpec archive and verify.** `/openspec-archive-change` moves the change to `openspec/changes/archive/YYYY-MM-DD-<name>/` and updates the main specs. There is also a bulk-archive skill and an `openspec-verify-change` skill; the README does not say what verify checks. — [OpenSpec README](https://github.com/Fission-AI/OpenSpec)
- **Kiro task UI.** Kiro's task execution interface for `tasks.md` "displays real-time status updates"; tasks are marked "as in-progress or completed". The docs don't say whether status is written back into the file. — [Kiro docs: Specs](https://kiro.dev/docs/specs/)
- **Kiro update and sync.** An "Update tasks" action marks finished work, and asking Kiro in spec chat makes it "automatically mark completed tasks". "Sync Files" on tasks.md creates new tasks for changed requirements, and "Refine" on design.md updates the design and the task list. These are from Kiro best-practices pages surfaced by search, one on an alpha subdomain. — [Kiro: Specs best practices](https://kiro.dev/docs/specs/best-practices/); [alpha mirror](https://alpha.us-east-2.kiro.adc.aws.dev/docs/specs/best-practices/)
- **Kiro drift (third-party).** Kiro lets developers manually request spec updates after code changes but does not automatically reconcile specs during execution. — [Augment: Living specs vs static specs](https://www.augmentcode.com/guides/living-specs-vs-static-specs) (vendor content). Hand edits to tasks.md without a re-sync cause drift. — [Verdent guide](https://www.verdent.ai/guides/agents/kiro-spec-driven-development)
- **BMAD statuses.** Story statuses are `backlog, ready-for-dev, in-progress, review, done` (plus legacy `drafted`). Sprint planning never downgrades a status ("don't change done to ready-for-dev"). — [BMAD sprint-status skill](https://tessl.io/registry/skills/github/bmad-code-org/BMAD-METHOD/bmad-sprint-status); [BMAD sprint-planning skill](https://tessl.io/registry/skills/github/bmad-code-org/BMAD-METHOD/bmad-sprint-planning); [BMAD docs: Sprint Planning](https://docs.bmad-method.org/explanation/sprint-planning/)
- **BMAD v4 handoff.** The dev agent sets "Ready for Review". The reviewer sets "Done" if all checklist items are approved, otherwise keeps "Review". — [bmad-core review-story.md (v4.35)](https://app.unpkg.com/bmad-method-mcp@4.35.0/files/bmad-core/tasks/review-story.md); [story-dod-checklist](https://app.unpkg.com/bmad-method@4.35.0/files/bmad-core/checklists/story-dod-checklist.md)
- **BMAD sync bug.** In v6 alpha.13, code-review marked the story "done" in the story file but did not update `sprint-status.yaml`. I found no confirmation of a fix. — [BMAD-METHOD issue #1015](https://github.com/bmad-code-org/BMAD-METHOD/issues/1015)

### Inferences
- **Checklist ratio (`[x]` / total).** *Explicit (agent-written)*, *Low* cost. It is a strong progress signal but not proof: Spec Kit itself says a ticked checklist item ≠ implementation done. Keep **tasks** (work) separate from **checklists** (quality gates) when parsing.
- **Contradiction signals.** These are cheap and high-value because both sides are explicit fields:
  - status=`done` (or the note sits in the `done/` folder) but there are unchecked boxes;
  - all boxes ticked but status is still `in-progress`;
  - the frontmatter status disagrees with the folder (`specs/in-progress/` vs `status: done`). This is the local analogue of BMAD's story-file vs sprint-status.yaml drift.
- **Archive/move as an event.** A file moving from `in-progress/` to `done/` (seen via git history or FS watch) is the OpenSpec-archive equivalent and timestamps completion. *Structural*, *Low* cost.
- **No-downgrade rule.** BMAD's rule is a useful guard if Aquila ever auto-suggests status: never propose moving a spec backward without a drift reason.

### Gaps
- Kiro's on-disk task status format (written back as `- [x]` or not) is unconfirmed.
- Neither OpenSpec's `validate` nor `verify` semantics were documented on the README page fetched.

## 4. Drift detection between spec and code, and stale-spec detection

### Takeaway
Approaches range from:
- **inactivity timers** (GitHub stale bot: 60 days → stale, +7 → close; any update resets it);
- **structural drift checkers** (spec-drift crate, drift gates);
- **IR/LLM traceability link recovery**, accurate enough to rank candidates (~80% F1 on doc-to-code in one 2025 study) but not to assert links.

The literature and practitioners agree that structural checks catch orphaned or undeclared things, not behavioral mismatch. Behavioral drift needs tests (executable specs) or LLM judgment.

### Cited Findings
- **GitHub `actions/stale`.** `days-before-stale` defaults to 60 and `days-before-close` to 7. Activity is the issue's `updated_at`; "any updates made, or any comments added" reset the counter. Exempt labels are configurable. — [actions/stale README](https://github.com/actions/stale)
- **`spec-drift` (Rust crate).** It checks Markdown docs, examples, tests and CI commands against the codebase. It emits SARIF, supports a baseline file so only new drift fails, and generates a "correction prompt" for an AI to fix the drift. — [docs.rs: spec-drift 0.2.0](https://docs.rs/crate/spec-drift/0.2.0)
- **"Spec Growth Engine" framework (2026).** It names silent spec-code drift as a main failure mode and proposes a drift gate that blocks merges. Commentary notes such gates catch structural drift (orphaned code, undeclared dependencies) but not behavioral drift. — [Cryptonomist summary](https://en.cryptonomist.ch/2026/08/15/ai-assisted-software-development-failure/); [Level Up / gitconnected](https://levelup.gitconnected.com/spec-and-code-drift-who-decides-the-sync-direction-the-masking-diff-and-the-divergence-register-dd1d0de74f0b) (secondary sources; paper not read)
- **ContextCov (arXiv 2603.00822).** It defines "Context Drift" (agents deviating from AGENTS.md/CLAUDE.md) and turns instructions into enforceable checks. — [arXiv 2603.00822](https://arxiv.org/html/2603.00822v1)
- **Practitioner view: last verified vs last edited.** Agents speed up spec staleness, and a spec should be judged by when it was last *verified*, not last edited. — [DEV: "Your AI spec is already stale"](https://dev.to/t3chn/your-ai-spec-is-already-stale-3h0a); [HackerNoon: AI velocity paradox](https://hackernoon.com/the-ai-velocity-paradox-faster-code-more-specification-drift)
- **Practitioner view: tests as the binding.** Keep specs, tests and code in sync by using tests as the binding between spec and code. — [DEV: Keeping specs, tests and code in sync](https://dev.to/rosgluk/keeping-specs-tests-and-code-in-sync-in-ai-development-jm4)
- **LLM doc-to-code traceability (Alor, Khatoonabadi, Shihab, 2025).** It compares LLMs against TF-IDF, BM25 and CodeBERT; the best LLM reaches F1 around 79–80% on two projects. — [arXiv 2506.16440](https://arxiv.org/html/2506.16440v1)
- **Vocabulary mismatch.** It is a core limitation of requirement-to-code TLR; one paper proposes LLM data augmentation plus an aligned encoder because labels are scarce. — [arXiv 2509.20149](https://arxiv.org/html/2509.20149v2)
- **LiSSA (KIT).** A RAG-based generic TLR approach. The authors say further research is needed before RAG-based approaches are practical. — [KIT publication](https://publikationen.bibliothek.kit.edu/1000179816/164563088)
- **Further work (2026).** TraceLLM ([arXiv 2602.01253](https://arxiv.org/html/2602.01253)), R2Code (cost-aware req-to-code, [arXiv 2604.22432](https://arxiv.org/html/2604.22432)) and single- vs multi-agent req-to-code TLR ([arXiv 2611.09162](https://arxiv.org/pdf/2611.09162)). Their numbers were not verified here.

### Inferences
Candidate local stale/drift signals, with reliability and cost:

| Signal | How to compute locally | Reliability | Cost |
|---|---|---|---|
| **Idle in-progress** | status=in-progress and no linked session, commit or edit for N days (stale-bot style; N configurable, e.g. 7–14 for agent work rather than 60) | Structural | Low |
| **Work done, status unchanged** | linked sessions/commits exist after the last status change, all tasks ticked, yet status ≠ done | Structural plus explicit | Low–Med |
| **Status done, checklist incomplete** | frontmatter/folder says done, `- [ ]` remains | Explicit contradiction | Low |
| **Spec edited after implementation** | body hash at done ≠ current hash, or spec file mtime/commit is newer than the last linked implementation commit (Doorstop-style suspect) | Structural | Low |
| **Code touched after done** | files that linked sessions edited are later changed by unlinked commits | Structural, noisy | Med |
| **Unlinked sessions/commits** | sessions in the project's cwd/branch with no spec ID, offered as "possibly related to…" via filename/@path overlap with spec-mentioned paths | Inferred | Med |
| **LLM spec-vs-diff verification** | on demand, ask Claude/Codex whether the diff satisfies the acceptance criteria | Inferred (~80% F1 class) | High; keep it opt-in, never automatic |

- Treat IR/LLM links as **suggestions requiring confirmation**, never as status changes. That fits the literature's measured accuracy.

### Gaps
- No empirical source on what N-day threshold suits agent-driven work.
- The Spec Growth Engine paper itself was not read.

## 5. Agent session logs as provenance (which session implemented this)

### Takeaway
Provenance options, from weakest to strongest:
1. the `Co-Authored-By` trailer: free text, present on only some commits;
2. a session-ID trailer added by a git hook;
3. git notes (Git AI), which survive rebase and squash;
4. Cursor's **Agent Trace** RFC (Jan 2026, v0.1.0), a JSON record mapping file line ranges plus content hashes to a conversation URL and contributor type.

Claude Code hooks expose `session_id`, `transcript_path` and `cwd`, enough for Aquila to build a local (session → files → spec) index without any server. OpenTelemetry GenAI's `gen_ai.conversation.id` is the standard name for a session key but is still in Development status.

### Cited Findings
- **Claude Code hook input.** Common fields are `session_id`, `prompt_id`, `transcript_path`, `cwd`, `permission_mode`, `effort`, `hook_event_name` (plus `agent_id`/`agent_type` in subagents). Tool events add `tool_name`, `tool_input` and `tool_use_id`.
  - `transcript_path` is "written asynchronously, so it may lag the current turn"; Stop/SubagentStop should use `last_assistant_message`.
  - SessionStart matchers: `startup/resume/clear/compact/fork`. SessionEnd matchers: `clear/resume/logout/prompt_input_exit/other`, with a 1.5 s default budget. — [Claude Code docs: Hooks](https://code.claude.com/docs/en/hooks)
- **Transcript files and hook caveats.** Transcripts are JSONL under `~/.claude/projects/`, and the schema is not formally documented and changes between releases. — [spool-memory transcript.rs docs](https://docs.rs/spool-memory/0.1.1/src/spool/distill/transcript.rs.html). One report says the transcript file can already be deleted when a SessionEnd hook runs (v2.1.63, macOS). — [claudeissues mirror of issue](https://claudeissues.com/issue/30217-sessionend-hook-transcript-file-deleted-before-hook-can-read-it). Claude Code may also exit without waiting for SessionEnd hooks. — [anthropics/claude-code#41577](https://github.com/anthropics/claude-code/issues/41577)
- **Claude Code default attribution.** It adds a `Co-authored-by:` trailer to commits it writes, and cloud/Remote Control sessions also append a claude.ai session link. — [SSD Nodes: Claude Code commit attribution](https://www.ssdnodes.com/learn/claude-code-commit-attribution) (secondary)
- **Critiques of `Co-Authored-By`.** It is a human-identity trailer, freeform, with no cryptographic binding. In one audit only 66 of 121 AI-trailered commits carried it. — [DEV: Co-Authored-By is not enough](https://dev.to/piiiico/co-authored-by-is-not-enough-1nee); [Google AI forum audit of 569 commits](https://discuss.ai.google.dev/t/we-audited-569-git-commits-from-ai-assisted-research-claude-code-cursor-here-is-what-git-will-get-wrong-as-gemini-enters-the-same-workflows/195924). An `Assisted-by` trailer is proposed instead. — [Apache RAI: Authored-by tags](https://rai.apache.org/authored-by-tags.html); [fluxcd commit-assisted-by skill](https://tessl.io/registry/skills/github/fluxcd/agent-skills/commit-assisted-by)
- **Session-ID trailer.** A `prepare-commit-msg` hook adds an `Agent-Session:` trailer with the Claude Code session ID. Resume only works on the same host because logs are local. — [Scrapbox post (JP)](https://scrapbox.io/rebuild-kitashirakawa/AI%E3%82%A8%E3%83%BC%E3%82%B8%E3%82%A7%E3%83%B3%E3%83%88%E3%81%AE%E3%82%BB%E3%83%83%E3%82%B7%E3%83%A7%E3%83%B3ID%E3%82%92commit_message%E3%81%AB%E6%AE%8B%E3%81%99git_hook%E3%82%92%E4%BD%9C%E3%81%A3%E3%81%A6%E3%82%82%E3%82%89%E3%81%A3%E3%81%9F)
- **IETF draft.** Draft-morrison treats a `Drafted-With` trailer as informational, not a verified identity. — [IETF draft-morrison-identity-attributed-commits](https://datatracker.ietf.org/doc/draft-morrison-identity-attributed-commits/)
- **Git AI.** It stores AI authorship in **git notes** and moves attributions through squash, rebase, cherry-pick and amend. — [git-ai (GitHub)](https://github.com/esafak/git-ai)
- **Agent Trace: record schema.**
  - Required fields: `version`, `id`, `timestamp`, `files`. Optional: `vcs` {type git/jj/hg/svn, `revision` = commit SHA}, `tool`, `metadata`.
  - Each file has `path` and `conversations[]`. Each conversation has a `url`, a `contributor` (type human/ai/mixed/unknown, optional `model_id`), `ranges[]` (`start_line`/`end_line` at the recorded revision, optional `content_hash` such as `murmur3:…` so attribution follows moved code) and an optional `related[]` (sessions/prompts).
  - Storage is unspecified: local files, git notes or a DB. — [agent-trace.dev](https://agent-trace.dev/); [cursor/agent-trace](https://github.com/cursor/agent-trace)
- **Agent Trace: status and backing.** v0.1.0 RFC from January 2026 under CC BY 4.0. Backers include Cognition, Cloudflare, Vercel, Google Jules, Amp and OpenCode. — [InfoQ](https://www.infoq.com/news/2026/02/agent-trace-cursor); [Cognition blog](https://cognition.ai/blog/agent-trace); [Thoughtworks Radar](https://www.thoughtworks.com/radar/platforms/agent-trace)
- **OpenTelemetry GenAI.** `gen_ai.conversation.id` is "the unique identifier for a conversation (session, thread), used to store and correlate messages". Agent spans cover `create_agent`/`invoke_agent`. The conventions are in Development status. — [OTel GenAI attribute registry](https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/); [OTel GenAI agent spans](https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-agent-spans/)

### Inferences
- **Session → files.** Built from Edit/Write/MultiEdit `tool_input` in Claude transcripts and `apply_patch` headers in Codex rollouts. *Structural*, *Med* cost (incremental JSONL tailing). This is the strongest local "who implemented this" evidence, stronger than commit trailers, because it exists even when nothing is committed.
- **Session → spec.** The link is explicit when the prompt contains the spec ID or an `@specs/.../FE-REQ-030.md` mention, or when the session edited the spec file itself (ticked boxes or changed status). It is inferred when the session's edited files overlap paths named in the spec. Rank explicit first.
- **Session ↔ commit.** Join on time window plus branch/cwd/worktree plus file overlap. It becomes *Structural* if Aquila (with user opt-in, inside its own spawned sessions only) asks agents to add a `Spec:` / `Agent-Session:` trailer. AGENTS.md rule 6 forbids touching the user's global git or CLI config, so any hook must be per-session or per-repo and user-confirmed.
- **Storage format.** Agent Trace's shape (file ranges + content_hash + conversation url) is a reasonable local storage format to borrow. It is still an RFC, so treat it as optional, not a dependency.
- **Transcript robustness.** Because the schema is undocumented and SessionEnd is unreliable, index transcripts incrementally (PostToolUse hook or FS watch), not only at session end.

### Gaps
- The PostToolUse input schema for Edit/Write (`tool_input.file_path`) was not confirmed from the official page; the fetched section was truncated.
- The Codex rollout format was not researched here; no official schema source was found.
- No community tool was found that specifically maps Claude Code transcripts to requirement IDs.
