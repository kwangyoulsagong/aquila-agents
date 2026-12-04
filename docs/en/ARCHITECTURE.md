# Architecture

> 한국어: [../ko/ARCHITECTURE.md](../ko/ARCHITECTURE.md)

```
┌──────── Renderer (src/, React, FSD) ──────┐        ┌──────────── Main (electron/, Node) ─────────────┐
│ app/      entry, global styles            │  IPC   │ main.ts       window + IPC handlers              │
│ pages/    workspace (state hook, shortcuts)│◀──────▶│ config.ts     ~/.aquila/config.json              │
│ widgets/  sidebar, session-tabs,          │preload │ sessions.ts   one node-pty per session           │
│           split-view, changes-panel,      │        │ accounts.ts   account status, ~/.claude-* dir,   │
│           command-palette                 │  .ts   │               zsh function (explicit click)      │
│ features/ switch-account, switch-language,│        │ hooks.ts      127.0.0.1:<port> hook receiver     │
│           open-session, setup-account,    │        │               + ~/.aquila/claude-hooks.json       │
│           manage-projects, next-waiting,  │
│           first-run, guide                │        │ git.ts        git status/diff, watch, stage/revert│
│ entities/ session (xterm, status), project│        │ state.ts      ~/.aquila/state.json (tabs, layout)│
│                                           │        │               + scrollback/ (T21)                │
│                                           │        │ codex.ts      codex session id per tab (T21)     │
│           diff                            │        │ worktrees.ts  git worktree add / reuse / remove  │
│           open-in-worktree                │        │ menu.ts       native context menus               │
│                                           │        │ appMenu.ts    macOS menu bar (T47)               │
│                                           │        │ notify.ts     notifications, reminder, Dock badge│
│                                           │        │ status/       OSC 7501 parser + status tracker   │
│                                           │        │ output.ts     output batching + flow control     │
│                                           │        │ power.ts      power profile: battery/heat (T9)   │
│           usage-gauge                     │        │ usage.ts      5h / weekly usage per account (T30)│
│                                           │        │ context.ts    context use per tab (T31)          │
│                                           │        │ figma.ts      Figma MCP args + whoami (T32)      │
│           trends                          │        │ news.ts       CLI releases + AI news feeds (T35) │
│           preview                         │        │ preview.ts    dev server, preview view, pick(T33)│
│           run-slot                        │        │ runs.ts       run slot: dev server / watcher(T60)│
│                                           │        │ detect.ts     CLI checks, first-run state (T17)  │
│                                           │        │ guide.ts      tour offered once (T23)            │
│                                           │        │ releaseNotes  last version shown (T27)           │
│                                           │        │ updater.ts    update check/install (T27, T20)    │
│                                           │        │ history.ts    past sessions, read-only (T11)     │
│                                           │        │ terminalHelpers.ts clipboard paths, last reply   │
│                                           │        │ remote/       ssh + tmux, reconnect, host check  │
│                                           │        │ platform/     shells, spawn, git, kills (T19)    │
│                                           │        │ smoke.ts      npm run smoke self-check           │
│ shared/   api (types · IPC · bridge), i18n│        │                                                 │
└───────────────────────────────────────────┘        └─────────────────────────────────────────────────┘
                                                              │ spawns (login + interactive zsh)
                                                              ▼
                              claude --settings ~/.aquila/claude-hooks.json  |  codex  |  $SHELL
```

## FSD rules (renderer)

- Layers: `app → pages → widgets → features → entities → shared`. Import **only from layers below**.
- Other slices only through their public index: `@/entities/session` (yes), `@/entities/session/ui/TerminalView` (no).
- Slices on the same layer don't import each other. Use the `@/` alias between slices.
- Enforced by ESLint (`eslint.config.mjs`) — `npm run lint` fails on a violation.
- `shared/api/types.ts` and `shared/i18n/dictionary.ts` are also compiled into the main process: keep them dependency-free.

## Session lifecycle

1. Renderer calls `createSession(projectId, kind)`.
2. Main spawns `$SHELL -l -i -c "<cmd>; exec $SHELL -l -i"` in the project dir, so the user's PATH/fnm/aliases work
   and the tab drops to a shell when the agent exits. The spawn goes through `electron/platform/` (T19): sessions.ts
   builds the command as an argv (`SessionCommand`: program + args, resume-failure marker, setup script) and the
   platform layer writes it in the shell's syntax. macOS: the login shell as above. Windows: pwsh 7 > Windows
   PowerShell 5.1 > Git Bash > CMD (`-NoLogo -NoExit -EncodedCommand`, `bash -l -i -c`, `cmd /S /K`); a folder under
   `\\wsl.localhost\<distro>\…` runs `wsl.exe -d <distro> --cd <linux path> -- bash -lic "…; exec bash -l -i"` and its
   git runs as `wsl.exe … -e git`. Claude in WSL gets no `--settings`/account dir/Figma config (log in inside the
   distro) and falls back to output activity like a remote tab. Kills go through `KillQueue` (one at a time, 50 ms
   apart on Windows; an exited pty is never killed); quit on Windows also `taskkill /T`s each session's tree.
3. Env per session: `AQUILA_TAB_ID`, `AQUILA_PORT`, and — for Claude sessions on the **personal** account —
   `CLAUDE_CONFIG_DIR=~/.claude-personal` (same as the `claude-personal` shell function). The **shared** account leaves
   it unset (plain `claude`): Claude keys its keychain entry off this variable, so it must not be set to `~/.claude`.
   With a project **port base** (T26), also `PORT` and `AQUILA_PORT_BASE` = base + 10 × the worktree's position in
   `git worktree list` (main = 0), so parallel dev servers in different worktrees don't collide.
4. pty output → `electron/output.ts` batches it (one message per 16 ms frame or 64 KB; 200 ms while the session is
   off screen, from `session:visible`; 1 s off screen in power-saver mode — `electron/power.ts`, see `ENERGY.md`) → `session:data` → `terminalBus` → the xterm for that id (buffered until mounted).
   **Flow control:** the renderer sends `session:ack` once xterm has written a batch; main pauses the pty at 5
   unacknowledged batches and resumes at 2, so a flood (`yes`) never queues megabytes and Ctrl+C stays instant
   (smoke checks it). A renderer reload resets the counts. Output buffered before a terminal mounts is acked on arrival.
5. Hidden sessions stay mounted (`hidden`), so scrollback survives; xterm skips painting hidden ones. WebGL
   (`lib/gpuPool.ts`): terminals on screen always have it; hidden ones keep it up to 12 in all, the least recently seen
   dropping to the DOM renderer first (Chromium keeps ~16 live contexts per page and drops the oldest, while the DOM
   renderer costs more memory: dropping WebGL from every hidden terminal measured +125 MB with 15 sessions). A lost
   context falls back to DOM (after 3 losses that terminal stays on DOM). The scrollbar shows only with scrollback. Resizes are coalesced per frame and refit only when
   cols/rows change. Scrollback: 10,000 rows for shells, 5,000 for Claude/Codex (`model/terminal.ts`). xterm 6.x.

## Split view

- `widgets/split-view/model/layout.ts`: a binary tree of panes (max 4), pure functions + tests. Each pane holds one
  session or none (empty pane → open actions). The layout is **global**, so panes can mix projects.
- Terminals are not children of panes: every session is mounted once in a flat list and absolutely positioned over
  its pane's rect. Re-splitting never remounts xterm; the host resize triggers a refit.
- The focused pane's session is the active one. Focusing a pane from another project switches the sidebar/tabs to it.
  Selecting a project focuses a pane that already shows it, otherwise the focused pane takes that project's last session.
- Tabs are draggable (`shared/lib/sessionDrag.ts`); dropping on a pane edge splits, on the middle replaces.
- A full tab bar scrolls; the tabs out of view gather in "⌄ N" pinned at its right end (a menu of them). A tab's account
  badge shows only when it isn't the project's own account.
- Terminals sit in their own stacking context (`.c-pane__term { isolation: isolate }`): xterm's layers (link canvas,
  IME helpers, scrollbar) stay under the overlays (Figma chips, find bar, jump button). With the find bar open the
  chips move under it.
- The tab-bar panel toggles open one right panel at a time (the others close); ⌥-click opens it beside them. Panels
  opened from inside another (a note from the graph, the preview from Run) still open beside it; `usePanelFit` still
  closes the oldest when the window can't hold them. An open panel's toggle keeps its label in a narrow bar.
- The ⌄ beside + opens the + menu (tab kinds, split right / down, resume a past session, worktrees) — the same menu as
  right-clicking +. "What is this?" lives in the sidebar footer (it was in the Specs and editor heads). Figma MCP sits in
  a titled, boxed "Integrations" section of project settings (`DialogGroup title`).

## Changes panel

- ⌘⇧G (or the ± button in the tab bar) toggles `widgets/changes-panel` on the right, for the selected project.
- Main (`git.ts`, `git:changes`): `git status --porcelain=v1 -b -z` → branch, ahead/behind, files (status letter
  M A D R C U ?); `git diff --no-color HEAD` (falls back to `git diff` before the first commit) plus up to 20
  untracked files as new-file diffs (`--no-index /dev/null`). Output capped at 400 KB, cut at a line end. Read-only,
  `GIT_OPTIONAL_LOCKS=0` so it never fights the agent for `index.lock`.
- Renderer: `entities/diff` parses the diff into files/lines with old/new line numbers and hunk indexes (`parseDiff`,
  tested) and renders `.c-diff` unified or side by side (`toSplitRows`). Clicking a file scrolls to it; j/k move between files.
- Refresh (T25): while the panel is open main keeps one recursive `fs.watch` on the tree (`TreeWatcher`: 400 ms debounce,
  2 s max wait, `.git/` internals and `node_modules` ignored) and sends `git:changed`; the renderer also refreshes on
  window focus and every 45 s as a safety net. Each refresh runs `git status`; the diff is only recomputed when a
  fingerprint (status + HEAD + mtime/size of changed files) changed. The bar shows "git working tree · updated n s ago".
- Since session start: `SessionManager` records HEAD when a session spawns (`startHeadOf`); scope "Since session start"
  diffs against it (`git diff <base>` + untracked), so committed work shows too.
- Review loop: clicking a line opens a comment; "Paste comments" builds one prompt (`file:line`, quoted code, comment)
  and pastes it into the focused session through xterm's `paste` (`entities/session` → `pasteIntoSession`, bracketed paste
  when the CLI asked for it). Nothing is sent — the user presses Enter. "Commit message" / "PR description" paste fixed prompts.
- Stage / revert (`git:action`): file stage/unstage/revert, and hunk stage/revert for a plain modified file with nothing
  staged (the hunk is a patch against HEAD, `git apply [--cached|-R]`). Reverts are confirmed and backed up first: tracked
  state to a `git stash` entry (`stash create` + `stash store`, the tree is not touched), untracked files to the Trash.

## Command palette

- ⌘K toggles `widgets/command-palette` (`.c-palette` on a native `<dialog>`, near the top). It lists open sessions
  (most urgent first: waiting > error > done > working > idle), then projects (sidebar order), then actions.
- Actions: open Claude / Codex / shell, new Claude in worktree, split right / down, changes panel, close session, switch language. The
  workspace passes a handler only for actions that apply right now (no project → no open actions, no session → no close).
- `shared/lib/fuzzy.ts` (tested): the query's characters must appear in order, case-insensitive; word starts
  (incl. camelCase) and consecutive runs score higher, gaps cost a little. A project also matches on group · path,
  ranked below label matches. Matched letters are highlighted.
- ↑↓ (or ⌃N/⌃P) pick, Enter runs, Esc / backdrop closes. Keys are ignored during IME composition (Korean input).
  The command runs on the next frame, after the dialog has closed and returned focus, so the terminal it shows
  takes the keyboard.

## Session history

- ⌘Y (or ⌘K → "Session history") opens `widgets/history-panel`: a wide `Modal` — search, filter (All / Favorites /
  Claude / Codex), past sessions grouped by the folder they ran in (most recent group first), and the selected one's
  detail: actions, meta (agent + account, times, project, folder, branch, messages, id with Copy) and the start of the
  conversation.
- Main (`history.ts`, `HistoryIndex`, read-only): Claude `<configDir>/projects/*/<id>.jsonl` for every account (a dir
  shared by two accounts is read once; `subagents/` folders skipped); codex `threads` of the newest
  `~/.codex/state_<n>.sqlite` via `node:sqlite` with `readOnly: true`, rollout files under `sessions/YYYY/MM/DD/` for
  the text and for sessions the database doesn't have, names from `session_index.jsonl`; archived threads are left out.
  Grouping uses the `cwd` inside the transcript. Parsed files are cached by mtime + size (first scan of ~160 sessions /
  630 MB ≈ 1.7 s, reopening ≈ 10 ms). Kept per session: user + assistant text (no tool calls/results, thinking,
  slash-command wrappers, injected context, sidechains), capped at ~200k characters for search and the preview.
- Title: our name › the CLI's name (Claude `/rename`, codex thread name) › Claude's ai-title › the first message.
  Search: the renderer matches title / first message / folder / branch / id as typed; main's `history:search` adds
  full-text hits (substring, case-insensitive) with a snippet, shown when the hit is only in the conversation.
- Resume (↵ or the button, `features/resume-session` → `history:resume`): main looks the id up in its own index, picks
  the project whose folder (deepest) or `<repo>-wt/…` worktree holds the cwd, and opens a new tab with
  `claude --resume <id>` (the account whose config dir holds it) or `codex resume <id>`; a cwd other than the project
  dir becomes the tab's worktree (so a relaunch restores it there). A folder that isn't a project is added first
  ("Add project and resume"). A missing folder is an error.
- Names and favorites: `~/.aquila/history.json` (`history:set-meta`). Export: save dialog → Markdown of the whole
  conversation, re-read from disk. Claude's `cleanupPeriodDays` (`<configDir>/settings.json`, default 30) is shown in
  the footer, and a session within 7 days of deletion (mtime + period) gets an orange note.
- **Nothing under `~/.claude*` or `~/.codex` is written, renamed or deleted** (a test snapshots the fixture dirs).

## Worktree sessions

- "Open in worktree…" (right-click the tab bar's **+**, or the ⌘K palette) opens `features/open-in-worktree`:
  a dialog with a branch field (local branches suggested), a line saying what will happen and where, and the agent
  (Claude / Codex / Shell, default = the project's default agent).
- Existing worktrees (T38): the **+** menu has a "Worktrees" submenu (branch → Claude / Codex / Shell, read with
  `worktree:info` when the menu opens), and ⌘K lists "Claude · <branch>" etc. for the current project's linked
  worktrees (read when the palette opens). Both go through `session:create-worktree`, which reuses the worktree.
- Main (`worktrees.ts`, `session:create-worktree`): validates the name with `git check-ref-format --branch`, then
  reuses the worktree that already has the branch checked out (`git worktree list --porcelain`, incl. the main one),
  otherwise `git worktree add <repo>-wt/<branch>` next to the main worktree — checking out the branch if it exists,
  else `-b` from the project's **default branch** (T26; when it names a commit) or its current HEAD. Git's own error
  is shown in the dialog. A new worktree gets the files listed in the repo's **`.worktreeinclude`** (gitignore
  syntax) copied from the main worktree — only those that are also ignored by git (`git ls-files --others --ignored
  --directory --exclude-from=.worktreeinclude`, filtered with `git check-ignore`), never overwriting. A worktree made by this call runs the project's **setup script**
  once, visibly, in the session's login shell before the agent starts (the agent starts even if it fails).
- The session (`SessionInfo.worktree = { path, branch }`) spawns with that cwd. The tab shows the branch
  (`.c-tab__branch`, path in the tooltip), as do the pane head, the palette label and the notification title.
- The changes panel follows the focused session: for a worktree session it shows that worktree (main resolves the
  path from the live session id, never from a renderer-supplied path).
- `worktree:info` gives the dialog the repo root, the current branch, local branches and existing worktrees (read-only).
- **Cleanup** ("Clean up worktrees…" in the **+** menu and ⌘K): `worktree:candidates` lists the linked worktrees
  (not locked, folder present, with a branch) with `merged` (`git merge-base --is-ancestor <branch> <base>`, base =
  default branch or HEAD), `clean` (`git status --porcelain` empty) and `open` (a live or dormant tab runs there).
  Merged + clean + not open are suggested; any clean, closed one can be removed. Remove asks once more, then
  `worktree:remove` runs plain `git worktree remove` — **never `--force`**; main re-checks that the path is a linked
  worktree of the project and not open in a tab. The branch is kept.

## Restore on relaunch

- Main keeps `~/.aquila/state.json` (version 2) = the open tabs in tab order (`{ key, projectId, kind, account?, worktree?,
  claudeSessionId?, codexSessionId? }`) and the split layout (pane tree with tab **keys** in its leaves + the focused
  pane's index), rewritten on every create / exit / Claude or codex session change / layout change (temp file + rename),
  so a crash keeps them too. `key` is a uuid that stays with the tab across launches. It's read once at startup, before
  any session exists; quitting kills the ptys without overwriting it. The renderer starts sending its layout
  (`layout:save`) only after it restored, so the saved one isn't overwritten first. Smoke never reads or writes it.
- Claude tabs start with `--session-id <uuid>` we generate. The `SessionStart` hook posts Claude's stdin JSON to
  the hook receiver (`POST /hook`), so the saved id follows `/clear` and resumes.
- After the config loads, the renderer calls `restoreSessions()` (once per launch): Claude → `claude --resume <id>`
  if `<configDir>/projects/*/<id>.jsonl` exists (Claude writes it only after the first message), otherwise a new
  session; codex → `codex resume <id>` with the captured id, otherwise a new codex (a T4 `version: 1` file:
  `codex resume --last`); shell → fresh shell under its saved output (cold restore). Tabs of removed projects are
  dropped; a removed account falls back to the project's account. Worktree tabs reopen in their worktree, or are
  dropped if its folder is gone.
- **Visible first:** only the tabs in the saved layout's panes are spawned (no layout: the first tab of the first
  project). The others come back `dormant` (`SessionInfo.dormant`, no pty, no xterm) and keep their place in
  state.json; the renderer calls `startSession(id)` the first time one is on screen and main spawns it under the same
  id. The renderer rebuilds the layout with `fromSaved` (unknown sessions leave their pane empty); if nothing in it is
  left, the first spawned tab goes in the focused pane.
- **Scrollback:** each terminal snapshots its normal buffer as plain text (`entities/session/lib/snapshot.ts`: wrapped
  rows joined, last 2,000 lines) every 10 s when it changed (30 s in power-saver mode) and on unload →
  `session:scrollback` → `~/.aquila/scrollback/<key>.txt` (512 KB cap, tail kept). Plain text on purpose: replaying raw
  escape sequences from the middle of a TUI draws garbage. Closing a tab deletes its file; files of tabs no longer
  saved are pruned at restore.
- **Cold restore:** main writes the saved text into the stream before the session's own output — dimmed, control
  characters stripped, ending with a banner "Previous output · <time> · read-only". Shells always get it. A resumed
  Claude / codex doesn't (the CLI shows its own transcript), but its command is `<resume> || printf '\e]7501;aquila-resume-failed\a'`:
  that marker within 20 s of the spawn (the OSC scanner sees it) shows the saved text with "Couldn't resume the session",
  and the tab drops to its shell in that dir as usual.
- **Codex session ids** (`codex.ts`, read-only): codex writes `~/.codex/sessions/YYYY/MM/DD/rollout-<time>-<id>.jsonl`
  on the first prompt; its first line is `session_meta` with `id` and `cwd`. After Enter in a codex tab that doesn't
  know its id, main reads the heads of rollouts started since that tab spawned (1.5 s and 6 s later) and gives each new
  one to the tab with the same cwd where Enter was typed closest to its start, skipping ids other tabs own.

## Terminal helpers (T28)

`features/terminal-helpers/` draws a `TermOverlay` over each session's terminal (rendered next to `TerminalView` in
split view). It gets the xterm instance through `useTerminal(id)` (`entities/session`, a registry `TerminalView` fills),
so the terminal stays owned by the entity.

- **⌘V with files / an image:** a capture `paste` listener on xterm's root runs before xterm's own. When the clipboard
  carries files, `clipboard:paths` (main, `electron/terminalHelpers.ts`) returns Finder-copied paths as they are, or
  saves the image as `$TMPDIR/aquila-paste/paste-<time>.png` (pruned after a day). The paths are shell-escaped and pasted
  like typed text (bracketed paste), so Claude/Codex attach the image. Plain text paste is untouched.
- **Drop files:** `dragover`/`drop` on the terminal (not tab drags) → `webUtils.getPathForFile` → same escaped paths.
- **Copy last response** (⇧⌘C, palette, right-click): `session:last-reply` reads the tail (4 MB) of the tab's
  transcript — Claude `<configDir>/projects/*/<session id>.jsonl`, Codex `rollout-…-<id>.jsonl` — and returns the text
  of the last assistant message (Claude's text blocks of that message joined; tools and thinking left out). Read-only.
- **Jump to bottom:** xterm 6 already holds the view while you're scrolled up; the overlay watches `viewportY < baseY`
  and shows a button ("New output" once something arrived).
- **Quick select** (⇧⌘E): URLs, paths (`a/b.ts:12`, `~/x`, `README.md`) and commit hashes in the visible rows
  (wrapped rows joined; wide characters mapped to their cells) get home-row labels, nearest to the bottom first; equal
  texts share one. Typing a label copies it, ⇧+label types it into the session, Esc closes. Keys are read by `code`, so
  the Korean input source doesn't matter.
- Electron 45 has no `clipboard` module in the preload: `copyText` goes through `clipboard:write` in main.

## Find + safe paste (T40)

- `features/terminal-search`: ⌘F (Windows Ctrl+Shift+F, `find` in the shortcut map) or ⌘K → "Find in terminal" opens
  a `TermFind` bar over the focused session (`openFind` store, one bar at a time). `@xterm/addon-search` is imported
  and loaded only while the bar is open; matches are decorations in `--color-terminal-match(-active)`. Enter / ⇧Enter
  next / previous, Esc closes, clears the highlights and gives the terminal its keyboard back.
- `entities/session/lib/paste.ts`: `safePaste(term, text)` strips C0 (except tab, LF, CR), DEL and C1 before
  `term.paste`, so a pasted `ESC[201~` can't end bracketed paste early. Every paste goes through it: ⌘V (a capture
  listener on xterm's root runs before xterm's own handler; files are left to the terminal helpers), dropped paths,
  quick select, `pasteIntoSession` (panels) and the Figma chips. Smoke checks both in the real app.

## Remote sessions (T29)

A project can live on an SSH host: `project.remote = { alias, claudeConfigDir? }`, and `project.path` is then the
folder **on the host** (`~/…` = the remote home). Added from the sidebar's **+** → "SSH host…" (`RemoteProjectDialog`:
host with suggestions from `~/.ssh/config` (`remote:hosts`, `electron/remote/hosts.ts`, `Host` names without wildcards,
simple `Include`s), folder, name, group, optional `CLAUDE_CONFIG_DIR` on the host). Project settings edit the same fields.

- **Spawn** (`electron/remote/ssh.ts`, pure and tested, incl. a run of the generated script under `sh` with a fake tmux):
  `ssh -t -o ServerAliveInterval=20 -o ServerAliveCountMax=3 -o ConnectTimeout=15 <alias> -- 'exec "$SHELL" -l -c <script>'`
  — ssh runs its command without a login, so PATH from `~/.profile` (a tmux in `~/.local/bin`) would be missing. The script
  checks for tmux (exit 127 with a message if missing), writes our `~/.aquila/tmux.conf` (the only file we write on the
  host: no status bar, no alternate screen so output scrolls into xterm, `allow-passthrough on`, OSC 52), `cd`s into the
  folder and `exec tmux -L aquila -f ~/.aquila/tmux.conf new-session -A -s aq-<tab key> -c "$PWD" '<inner>'`. Our own
  tmux server (`-L aquila`) never touches the user's. `<inner>` = `exec "$SHELL" -l -i -c '<agent>; exec "$SHELL" -l -i'`
  (same as local: the agent in a login shell, then the shell), with `export CLAUDE_CONFIG_DIR=…` first for Claude when set.
  Claude starts with `--session-id` / `--resume`, codex with `resume <id>` — the plain names on the host's PATH.
- **One tmux session per tab**, named after the stable tab key. `-A` attaches when it exists, so a reconnect and an
  app relaunch both reattach to the running agent (tmux then ignores the command and folder). Closing a tab runs
  `ssh -o BatchMode=yes <alias> tmux -L aquila kill-session -t aq-<key>`; quitting the app doesn't, so relaunch reattaches.
- **Reconnect** (`electron/remote/reconnect.ts`, tested with a manual clock): ssh exit 255 (its own failure: connect
  refused, keepalive timeout) keeps the tab and retries after 3 → 6 → 12 → 60 s, then every 60 s. ssh counts as
  connected after staying up 2.5 s (it prints its own errors, so output alone doesn't mean connected); that resets the
  backoff. After 3 failed attempts the state is `lost` but it keeps trying. Any other exit code is the session ending
  (the agent and shell exited, or no tmux). The pty is replaced per attempt; the xterm, tab and status stay.
  States go to the renderer on `session:connection` (`connecting | connected | reconnecting | lost` + `retryAt`).
- **UI:** a host badge with a connection dot on the tab and pane head (`HostBadge`, `entities/project`), the host badge
  instead of the account badge in the sidebar, and while `lost` a banner over the terminal (`features/remote-connection`:
  countdown, "Reconnect now" → `remote:reconnect`, "the agent keeps running in tmux on the host").
- **Status:** remote Claude has no hooks (they post to 127.0.0.1 on this Mac) and tmux drops unknown OSC sequences, so
  OSC 7501 doesn't reach us (passthrough only forwards sequences the program wraps itself). Remote tabs use the output
  activity heuristic, shown as estimated.
- **Check host** (`remote:check`, `electron/remote/check.ts`): `ssh -o BatchMode=yes` runs one probe in the remote login
  shell: `uname -sm`, `command -v` + version of claude / codex / tmux / git, Claude login (`<dir>/.credentials.json` or
  `oauthAccount` in `.claude.json`), the package manager (for the install hint) and systemd-logind
  `KillUserProcesses` (+ linger). Install commands are only shown, with Copy. A host that needs a password or a new host
  key fails here with ssh's message; the session itself is a real pty and can ask.
- Uses the user's `~/.ssh/config` and ssh-agent; nothing secret is stored. Local-only (refused with one message by
  main, hidden in the UI): worktrees, preview, "Open in", copy last response, port base, setup script, the local
  account switch.
- **Shared connection (T36):** every ssh — tabs, kill, panels — adds `ControlMaster=auto`, `ControlPath=~/.aquila/ssh/%C`,
  `ControlPersist=120` (`MUX_OPTIONS`), so panels ride one master per host and a host that asked a tab for a password
  works for them too. main creates `~/.aquila/ssh` (0700) at startup — ssh exits 255 when the dir is missing.
  `electron/remote/exec.ts` runs a POSIX `sh` script on the host (`BatchMode`, login shell → `sh -c`, stdin for input),
  records the round trip in ms, and splits output on a random boundary (`\n<boundary> <name>\n`), dropping login noise.
- **Changes panel over SSH (T36, `electron/remote/git.ts`):** one round trip per refresh — status, HEAD, name-status since
  a base, the diff and up to 20 untracked diffs, each `head -c`-capped on the host. No watch: the panel polls every 10 s
  (and on focus / ↻) and shows `ssh <host> · … · n ms`. Stage / revert reuse `gitAction` through a `GitRun` that runs
  `git` on the host (patches on stdin); an untracked file is moved to `~/.aquila/trash/<time>/` on the host. A remote
  tab's start commit is read over SSH for "since session start".
- **History over SSH (T36, `electron/remote/history.ts`):** `history:list` stays local (cached remote entries
  included); `history:refresh-remote` lists each remote host's `<CLAUDE_CONFIG_DIR>/projects/*/*.jsonl` and
  `$CODEX_HOME/sessions/**/rollout-*.jsonl` with mtime + size (GNU or BSD `stat`), then fetches only new / changed
  files — their first 256 KB, gzipped, paths on stdin, 64 per round trip. Refs and name/favorite keys carry
  `@<host>`; groups are per host + folder. Resume runs in a remote project on that host whose folder holds the
  session's cwd (or adds one). Export fetches the whole file. Nothing is written on the host.
- **Smoke** (`electron/remote/smoke.ts`): fake `ssh` / `tmux` on PATH run the real script locally: first attempt refused
  → reconnecting → connected; a typed marker comes back; a dropped link (exit 255) → reconnect → output again; closing
  the tab sends `kill-session`.
- **Real host** (opt-in, `electron/remote/realHostSmoke.ts`): `scripts/ssh-test-host/up.sh` starts a Debian container
  (sshd on 127.0.0.1:2222, user `dev`, tmux + git, a repo at `/work/app`, the history fixtures) and writes a key +
  `ssh_config` (`Host aquila-test`) into a temp dir — `~/.ssh` is never touched. Then
  `AQUILA_SMOKE_SSH_HOST=aquila-test AQUILA_SMOKE_SSH_CONFIG=<dir>/ssh_config npm run smoke` runs: Check host → tab
  over ssh + tmux → edits typed in the tab show in Changes and are reverted (stash + `~/.aquila/trash`) → history
  lists the host's transcripts for the project → the host kills the user's sshd (`AQUILA_SMOKE_SSH_DROP`) → reconnect
  into the same tmux session → closing the tab removes it. `down.sh` removes the container.

## Usage gauge (T30)

`electron/usage.ts` + `widgets/usage-gauge`, a band above the sidebar footer. One block per **logged-in local
account** (per config dir, never per session — Claude's statusline `rate_limits` mixes accounts), two meters side by
side: the 5-hour block (with its reset time) and the last 7 days. Labelled "Estimated".

- **Source:** the account's own transcripts, `<configDir>/projects/*/*.jsonl` and `*/<session>/subagents/*.jsonl`,
  read incrementally from a byte offset per file (files untouched for 7 days are skipped). Assistant lines with
  `message.usage`, deduped by message id + request id (Claude writes one line per content block). Read-only.
- **Weight:** input-token equivalents by price ratio: input ×1, output ×5, cache write ×1.25, cache read ×0.1.
- **5-hour block:** starts at the hour of the first message after the previous block ended, lasts 5 h (ccusage's
  rule). No running block → empty, "starts with next message". Weekly is a rolling 7 days (the real reset is unknown).
- **100% mark:** learned. `StopFailure` with `error: rate_limit` from a tab (`SessionManager.claudeAccount`) records
  what that account used then in `~/.aquila/usage-limits.json`. Counted as the 5-hour limit, unless a 5-hour limit is
  known and the block is under 80% of it → the weekly limit. Stored with the account's `userRateLimitTier`
  (or the organization's) from `.claude.json`; a different tier (plan change) drops the limits. Until then the meter
  shows tokens, an outlined empty bar and no percentage.
- **Near (≥ 90%):** one macOS notification per 5-hour block / per day for weekly, and a "New Claude with <other
  account>" button (the other logged-in account with the most room; local projects only).
- **Refresh:** `usage:get` on mount, `usage:changed` pushes: 3 s after each `Stop` hook, every minute while focused,
  every 5 min otherwise, twice as long in power saver. First scan of a busy week ≈ 2 s (async), then ~25 ms.
- Not counted: claude.ai, other machines, remote (SSH) sessions.
- **Live (T30b, `electron/usage-live.ts`):** the real share wins when the CLIs report it; the estimate above stays as
  the fallback. Claude: `claude -p /usage --no-session-persistence` per logged-in account, hidden, with that account's
  `CLAUDE_CONFIG_DIR` (inherited `CLAUDE_CONFIG_DIR` / `CLAUDECODE` / `CLAUDE_CODE_CHILD_SESSION` removed first — an
  inherited one pointed the probe at the other account). Local command: no model call, no quota, ~2 s. "Current
  session: 8% used · resets Nov 20 at 1:30pm (Asia/Seoul)" and "Current week (all models)" → `percent` + `resetsAt`
  (zone from the text; a time alone that passed = tomorrow; no year printed = the next such date). Unreadable → null.
  Codex: the newest `$CODEX_HOME/sessions/YYYY/MM/DD/rollout-*.jsonl` with `rate_limits` (last 512 KB read):
  `primary` / `secondary` `used_percent`, `window_minutes`, `resets_at`; a reset already past reads 0%. One "Codex"
  row, windows labelled by length (300 → 5 hours, 10080 → weekly, else N days), unreported ones hidden.
  Probes run in the background at most every 3 min (`LIVE_EVERY_MS`) on the usual refreshes, never block
  `usage:get`, and push `usage:changed` when done; a rate limit hit asks again. The header says "Live" when every row
  is live, else "Estimated". Includes claude.ai and other machines. Off in smoke / capture.

## Context gauge (T31)

`electron/context.ts` + `entities/session` `ContextGauge`, a 12px ring in each local Claude tab.

- **Source:** Claude's own statusline JSON. The `--settings` file we pass gets a `statusLine` command that writes stdin
  to `~/.aquila/context/$AQUILA_TAB_ID.json` (temp file + `mv`, prints nothing, no-op outside our tabs). Four settings
  files now: http / legacy hooks, each with and without the statusline (`claude-hooks-status.json`,
  `claude-hooks-legacy-status.json`).
- **User's own status line wins:** before spawning, `statusLineSources` + `userHasStatusLine` read (never write)
  `<configDir>/settings.json`, `<cwd>/.claude/settings.json`, `<cwd>/.claude/settings.local.json` and managed settings;
  any `statusLine` there → the plain settings file (ours would replace theirs) and that tab has no gauge.
- **Reading:** `ContextWatcher` clears the folder at launch, `fs.watch`es it, reads a tab's file 250 ms after a burst and
  takes `context_window.used_percentage` (else `current_usage` input + cache tokens ÷ `context_window_size`). Before the
  first message there is nothing to show. Pushes `context:changed` (`{ id, usage | null }`) only when the rounded
  percent or tokens change; `context:get` for a reloaded renderer.
- **Cleared:** tab closed (`SessionManager` `onEnded`) or `SessionEnd` other than `/clear` (Claude quit, the shell
  stays) → file removed, `usage: null`. `/clear` just reports anew.
- **UI:** grey ring; from 60% the number shows and it turns orange, from 85% red. Tooltip: percent, `used of size`
  tokens, and from 60% a /compact hint. Not shown for remote tabs (no hooks there) or smoke.

## Figma MCP (T32)

`electron/figma.ts` + `features/figma` (`FigmaSettings`, slotted into project settings by the workspace page —
features don't import each other).

- **Opt-in per project:** `Project.figma` (local projects only; off = key removed). The block in project settings
  shows only the On/Off switch until it's on.
- **Sessions:** new Claude tabs get `--mcp-config ~/.aquila/mcp/figma.json` (`{ type: "http", url:
  "https://mcp.figma.com/mcp" }`, written when missing) — no `--strict-mcp-config`, so the user's own servers stay.
  Codex tabs get `codex -c 'mcp_servers.figma.url="https://mcp.figma.com/mcp"'` (checked on codex-cli 0.170 with
  `codex -c … mcp list`), so nothing is written to the repo or `~/.codex`. Open tabs keep what they started with.
- **Auth stays in the CLIs:** Claude `/mcp` → figma → Authenticate (per account config dir); Codex
  `codex mcp login figma`.
- **Connect:** `figma:connect(account)` runs a hidden `claude -p` (haiku, `--strict-mcp-config`,
  `--allowedTools mcp__figma__whoami`, `--no-session-persistence`, 90 s timeout) with that account's
  `CLAUDE_CONFIG_DIR`, asks for the raw `whoami` result and parses it defensively: first JSON in the reply, email /
  handle, plans with tier + seat under several key names, anything missing → `unknown`. `NO_FIGMA_TOOL` → `needsAuth`.
  Cached per account in `~/.aquila/figma-profile.json` (`figma:profiles`).
- **Hints, not limits:** "Design to code" needs a Dev or Full seat, "Code Connect" may need Organization — shown as
  tooltips from the cached plan; unknown → "see Figma docs" (`figma:open-docs` opens Figma's MCP docs). No hard-coded
  rate limits.

## Figma prompt chips (T34)

`features/figma` (`FigmaChips`, `model/link.ts`), rendered by `widgets/split-view` over every Claude/Codex terminal of
a project with Figma on — renderer only, no IPC.

- **Trigger:** a capture `paste` listener on the xterm element (never `preventDefault`, so xterm still pastes the link)
  runs `parseFigmaLink`: `figma.com/{design,file,proto,make}/KEY` → design file, `/board/KEY` → FigJam; `node-id` kept.
- **Chips, Design vs Build:** design files get Design = "Compare with app" (`get_screenshot`), "Comments → TODOs"
  (`get_comments`), Build = "Build with our components" (`get_variable_defs` first → our tokens, then
  `get_design_context`), "Get assets" (`download_assets`). FigJam boards get "Flow → screens"
  (`get_figjam`, screens + backend TODOs) and comments. A chip `term.paste`s ` <prompt>` (one line) after the link,
  no Enter. In Claude tabs, compare and implement add a Claude in Chrome pass (`figma.prompt.chromeCheck`): open the
  frame (Dev Mode) and the running app, read Figma's properties panel layer by layer (design-system component + variant, size, spacing…) against the app's component and computed styles, compare on screen, fix what the MCP data missed (states, fonts, images, overflow, widths),
  repeat. Codex has no Chrome tools and gets the MCP-only prompt. Enter in the terminal, a chip or × puts them away. Prompts live in the dictionary (ko / en).
- **Preview:** a pick (T33) in the Designer layout with a Figma link open gets one more line: the frame URL and
  "`get_screenshot` it and compare with the picked element's screenshot" — the agent does the overlay.

## AI trends (T35)

`electron/news.ts` + `widgets/trends`: ✦ at the right end of the sidebar's top band opens the guide's `Modal` with its
own title.
- **Fetch only on demand:** opening the modal fetches when the cache (`~/.aquila/news-cache.json`) is older than
  30 min; ↻ fetches now. No startup fetch, no polling, no badge (nothing to count without a fetch). `net.fetch` with
  `If-None-Match` / `If-Modified-Since` per source (a 304 keeps the parsed items). A failed source keeps its last
  items and is named in the footer. Off in capture runs.
- **Sources:** GitHub's `releases.atom` for claude-code and codex (last 10, ~300 KB each, no API rate limit — the REST
  list with assets was ~10 MB for 30), plus REST `/releases/latest` for codex (its 10 feed entries can all be alphas);
  versions with a `-suffix` are skipped. Claude Code `CHANGELOG.md`, first 64 KB only (`Range`; the cut-off last section
  is dropped). RSS/Atom: OpenAI News, Cursor changelog, GitHub Changelog (Copilot label), Hugging Face blog,
  Antigravity blog, Simon Willison, Latent Space; Hugging Face daily papers (JSON API: papers with a GitHub repo, ≥5
  upvotes, an LLM / agent / code / inference topic, top 10); new GitHub repos (search API, no key: created in the last 7
  days, >200 stars, agent / llm / mcp / claude / codex, top 15 by stars); HN Algolia (`points>100`, last 7 days,
  AI-looking titles only). ~3 MB per fetch (OpenAI and Latent Space ignore `Range`).
  Korea (T63, the Industry tab's Global / Korea switch, `NEWS_REGION`): GeekNews, Naver D2 (first 256 KB), and the
  Kakao, Toss, Woowahan, Daangn and LY tech blogs. GeekNews and the blogs keep AI items only (`AI_TOPIC`, Korean and
  English words). AI타임스 was dropped: mostly business and policy news. Toss ignores `Range`, so its body is read as a
  stream and cut at 64 KB (`readHead`).
- **Technical filter (`electron/newsFilter.ts`):** the Industry tab is for things a developer can apply — releases,
  libraries, APIs, techniques, papers with code — not company news. Deterministic, no LLM: a title matching `BUSINESS`
  (stocks, earnings, funding, valuation, M&A, partnerships, CEOs / hires / resignations, lawsuits, regulation, politics,
  data-center deals; Korean and English) is dropped from every source. `techScore` sums weighted signals over title +
  excerpt + link (github.com / arxiv / huggingface links, Show HN, release / changelog, open source, library / SDK / API
  / CLI / MCP, paper / benchmark / inference, how-to / deep dive / 구축기; topic words count 1). OpenAI News and HN need
  a score ≥3, GeekNews ≥1, the rest 0. The score also picks which 15 a source keeps (most technical, then newest); the
  list itself stays newest first.
  The XML parser is regex-based on purpose (no dependency).
- **My CLIs:** `claude --version` / `codex --version` (the picked binary) vs. the releases: the newer ones (≤5), else
  the latest; 3–5 "Added" lines each (bullets starting with "Added", else the "New Features" section, else the first bullets).
- **Industry:** ≤15 per source, one per link; keyword groups by regex over the whole item body (subagent / multi-agent,
  hook, agent view / background agents, ADE, harness, MCP & skills, context engineering, vibe / agentic coding — each
  with its Korean words), shown under their first group, the rest under "Latest". Titles,
  links and ≤220-character excerpts only. Few items hit the groups; that's the keywords, not a bug.
- **Kept / pruned:** items not seen yet stay 30 days; items already there at an earlier visit (`prevSeenAt`) go after
  7 days — from the list and the cache file. Rows newer than the previous visit get a dot.
- **Open:** `news:open` only opens http(s) links that are in the current state.
- **Summary (opt-in):** a click runs a hidden `claude -p --model haiku --max-turns 1 --no-session-persistence` with the
  current project's account, the prompt on stdin (titles + excerpts only); cached with the state.
- **Smoke / capture:** fixture feeds from `electron/fixtures/news`, a temp cache, fixed versions and the fixtures' date
  (`FIXTURE_NOW`); smoke checks that opening fetches, the rows, the lines, the Industry tab and Esc; capture records the
  `trends` guide item.

## Knowledge graph index (T65)

`electron/graph/` + `entities/note` + `features/graph-sources`. Folders of Markdown (in repos or not) are **sources**
(`~/.aquila/graph/sources.json`); files stay where they are and are never written to.
- **Project folders need no setup (T73):** every local project's folder is a source too (`autoSources`, not stored;
  it follows the project list): every `.md` in it, hidden and build folders skipped, no folder names assumed. Not
  the home folder. Sources may nest (a folder added inside a project, a project inside another): the outer one
  leaves the inner folders out (`withExcludes` → `exclude` in the worker), so each file is indexed once, by the most
  specific source. Project folders can be turned off / get AI (sources.json `auto`), not removed.

- **Lazy:** nothing runs until the renderer first calls a graph API (Settings ▸ Note sources…, later the graph panel).
  `GraphService` (`index.ts`) starts a `worker_thread` (`worker.ts` → `engine.ts`) only while a source is enabled and
  stops it after the last one is turned off. The main process keeps statuses only, never notes.
- **Index:** walk (hidden / build folders skipped) → parse changed `.md` in batches of 50 that yield (`parse.ts`:
  title, headings, `[[links]]`, relative links, `#tags`, frontmatter, URLs, IDs, code-ish words) → `build.ts` makes
  `GraphNode` / `GraphEdge` (types in `shared/api/types.ts`). Kept in `~/.aquila/graph/index.json`; on the next start
  only files whose mtime/size changed are parsed again.
- **Edges:** one per pair, strongest kind wins: explicit (link 1, frontmatter 0.9, tag 0.8) · action (T70) · mention
  (shared ID 0.7, title 0.6, code name 0.5, shared URL 0.4) · suggested (T68). Code names come from the local projects'
  file names and exported symbols (`code.ts`, scanned after the notes).
- **Watch:** one recursive `fs.watch` per enabled source, debounce 400 ms (2 s in power saver). A first index of more
  than 500 files pauses in saver until "Index now".
- Packaged: `dist-electron/electron/graph/**` is unpacked from the asar so the worker file can be started.

## Knowledge graph view (T66)

`widgets/knowledge-graph`: right panel (⌘⇧N, the tab bar's ◉ Graph button) or full window, any project or none.

- **Lazy chunk:** `index.ts` is a `React.lazy` wrapper (+ an error boundary that closes the panel); sigma.js,
  graphology and the layout load on first open. `useGraphData` asks for the status (which starts the T65 index) and
  refetches the snapshot only when its version moves (coalesced to one fetch per 800 ms while indexing).
- **View:** `model/view.ts` filters the snapshot (source, kind, tag, time, min strength; non-notes stay only while a
  kept note links them), search matches labels (the bar lists the top 8 to jump to).
- **Layout:** ForceAtlas2 (`graphology-layout-forceatlas2/iterate.js` over packed arrays, `model/layout.ts`) in a
  fresh module worker per data change (`layout.worker.ts`, `runLayout.ts`); it stops when the picture settles or after
  3 s and is terminated — no worker between runs. Ticks every 100 ms (none in power saver: only the final picture).
  Known nodes keep their place; new ones start next to a neighbour. If the worker can't load, the same loop runs on
  the UI thread in 8 ms slices.
- **Render:** sigma.js v4 (`ui/useGraphRenderer.ts`), redraws on change only. Edges: a plain layer for solid lines
  (explicit / action) and a dashed layer for dashed (mention) and dotted (suggested). Colours are `--color-graph-*`
  read with `getComputedStyle` (again on theme change). Updates wait for sigma's first frame after a rebuild (it
  refuses to repaint items it hasn't drawn). Closing the panel kills sigma, which releases the WebGL context.
- Open (or double-click) on a note → the note editor (T67). `graphOpenNote` (default app, only a `.md` inside an
  enabled source) stays as the editor's ↗ button.

### Around and Map (T72)

The panel has two views; the choice is remembered (`aquila.graph.mode`). Sigma (above) only runs on the **Map**.

- **Around** (default, `ui/FocusView.tsx`): one node in the middle — the note open in the editor while "Follow
  editor" is on (`activeNotePath` from the workspace), else the latest note — and what it links to in columns:
  knowledge (notes, tags, people, decisions) left, work (sessions, to-dos, files, code, trends) right; inner column
  one link away, outer two. Click → that node becomes the centre (a trail with Back / crumbs, ≤ 30 kept);
  ⌘-click / double-click / ⌘↵ opens it; ↑↓←→ move, Enter recentres, ⌫ goes back. Drawn as DOM + one SVG (≤ ~30
  nodes, no WebGL), positions animate with `--motion-medium`.
- **Model** (pure, tested): `model/focus.ts` ranks each column by degree of interest (link strength and count,
  recency, a little degree; Furnas 1986 / van Ham & Perer 2009) and shows 7 (outer: 5) with "+N more"; the outer
  column only pulls from *shown* inner items. `model/ordering.ts` orders the two layers per side to cross as little as
  possible: Barth–Jünger–Mutzel cross count, barycenter sweeps with 15 seeded restarts (exhaustive when the inner
  column has ≤ 7), adjacent swaps (dot's transpose); ties keep the rank order. Rows: each outer item at the median of
  its parents, ≥ 1 row apart (L1 isotonic regression). Seeded by the centre id → same picture every time.
  `model/geometry.ts` turns rows into pixels for three widths (wide: 4 columns; medium: inner 2; narrow: one list,
  no links); labels are measured on a canvas so a link meets a label where its text starts or ends.
- **Map**: the force layout above plus lenses (`model/lenses.ts`): notes a session worked on after their last edit,
  to-dos, unlinked notes, sessions of the last 7 days. A lens is `matches` for the renderer (its answers lit, the rest
  faded). Only hubs (4+ links) carry a label. Clicking a node goes to it in Around. "Colour: Kind | Group" —
  Group runs Louvain (`model/clusters.ts`, deterministic, few ms at 2,000 nodes) and paints the 8 biggest groups
  `--color-graph-group-1…8`, each named in the legend after its best-connected note; switching only repaints.
- **Live sessions:** `session:agent-ids` (main's `agentIds()`, from each tab's `replySource`) maps open local tabs to
  their Claude / Codex conversation; `ui/useLiveSessions.ts` asks again when a tab or a status changes (400 ms
  settle). A matching session node shows the tab's status (dot ring, meta line), "Go to tab" replaces Resume, and
  the Map has an "Open sessions" lens.
- The centre's card is a one-line foot (`GraphFoot`): place, Open / Handle with Claude / Resume / Open link, and
  "Suggested links" (T68) folded away. Filters sit behind one "Filters" toggle (count of active ones on it).
- `window.__graphSettled` is set by both views (`via: 'focus'` for Around) for smoke / capture; perf opens the Map.

## Note editor (T67)

`features/edit-note`: right panel or full window with one note; opened from the graph, ⌘O (quick open over the
index) or a `[[link]]` / backlink. `useGraphData` moved to `entities/note` so the graph and the editor share it.

- **Lazy chunk:** `index.ts` is a `React.lazy` wrapper + error boundary like the graph; CodeMirror 6 is only in that
  chunk. `QuickOpen` is small and reads the snapshot when it opens.
- **Main side:** `electron/graph/note-file.ts`. `note:open` reads a note (path checked by `GraphService.notePath`) and
  watches its folder (not the file: rename-over saves) only while it's open; `note:changed` sends the new text or
  `deleted`. `note:write` writes in place and is refused (`changed`) when the mtime isn't the one the editor read.
  A BOM is split off and put back; bytes that aren't valid UTF-8 open read-only. `note:attach` saves a pasted image
  as `attachments/<note>-<time>.<ext>` next to the note (png/jpg/gif/webp, ≤ 20 MB). Images show inline through the
  `aquila-note://local/<path>` protocol, which serves only image files inside an enabled source (`img-src` allows it);
  `note:open-url` opens a clicked `[text](url)` in the browser (http/https only). Right after a note opens, the watcher
  reads it once more (macOS starts folder watches asynchronously).
- **Byte-for-byte:** the editor keeps the text as read plus every change since, composed into one `ChangeSet`;
  a save applies only those changes to the original string (`model/serialize.ts`), mapping CodeMirror offsets to the
  original's line starts. Untouched lines keep their endings (CRLF, CR, mixed) and trailing spaces; new lines use the
  file's first ending. No Markdown keymap (its Enter renumbers lists): `continueMarkup` continues a list / quote on
  the new line only, and table Tab / Shift-Tab / Enter (`model/tables.ts`) move between cells and add blank rows without
  aligning anything. Key commands step aside while an IME is composing.
- **Live preview** (`model/livePreview.ts`): decorations only. A view plugin hides marks (`#`, `**`, `` ` ``, link
  targets, `[[ ]]`, `>`) except on lines a selection touches and swaps task markers for checkboxes (a click changes
  the one character); a state field replaces each table with a rendered block unless the cursor is in it (a cell click
  puts the cursor there). Frontmatter is shown raw and skipped.
- **Saving:** on blur, ⌘S and 1 s after typing stops — no other timer. Switching notes or closing saves first.
- **On-disk change:** the same bytes (our own save) only update the mtime; no unsaved edits → reload in place
  (only the differing span is replaced, the cursor stays); unsaved edits → banner: Compare (`model/lineDiff.ts` →
  `DiffView`), Keep mine (save over theirs), Reload.
- **Beside it:** outline (ATX headings outside code / frontmatter), backlinks (link / frontmatter edges to the note)
  and unlinked mentions (title edges) from the snapshot; `[[` completion over every note's title, inserting its file
  name (what the index resolves first).

## Link suggestions and rules (T68)

`electron/graph/similar.ts`, `extract.ts`, `rules.ts` (in the index worker) + `features/link-suggestions`.

- **Local similarity (no AI):** `SimilarIndex` keeps TF-IDF word counts per note (stop words, numbers and Korean
  particles dropped). On each snapshot build only notes whose mtime/size changed are scored again (their old pairs
  dropped first): lookup by their heaviest words, cosine ≥ 0.2 with ≥ 2 shared words, top 3 per note → `similar`
  edges (suggested, strength 0.1–0.35, the shared words as the label) — only where nothing else connects the pair.
- **AI extraction (opt-in per source, `GraphSource.ai`):** `Extractor` queues notes of AI sources whose text hash
  changed; after 30 s without changes (never in power saver; "Run now" any time) 4 notes per hidden `claude -p`
  (haiku, one turn, shared account, cwd = tmp) with the notes quoted as data and the known titles. The JSON reply is
  validated (unknown ids dropped, lists capped / trimmed, `related` only titles that resolve). Daily cap 40 notes
  per source; a failure stops automatic runs for that source until "Run now". Kept in `~/.aquila/graph/ai.json`;
  becomes `person:` / `decision:` / `todo:` nodes and `ai` edges (suggested).
- **Decisions (`links.json`):** accept → `accepted` edge (explicit); reject → the pair is dropped unless something
  written connects it. Each accept records its patterns (shared ID → `id:DB`, shared URL → `url:host`); 3 accepts of
  one pattern with no rule and not dismissed → a proposal. An enabled rule adds a `rule` reason (explicit) to every
  edge it covers. All applied in `buildGraph` after the T65 edges.
- **`[[link]]`:** "[[" accepts and asks main to append `[[file name]]` as the note's last line in its own line
  ending (`withLink`; refused for non-UTF-8 notes or a changed mtime) — the only write to a user's file, and only
  on that click.
- **UI:** `LinkSuggestions` lists a node's suggested + found-in-text edges (✓ / [[ / ×, proposals on top) in the
  graph card and in the editor's side column (the page passes it in through `renderLinks`, features don't import
  features). Settings ▸ Link suggestions… (also ⌘K): AI per source with the quota note and today's count, proposals,
  rules (edit / turn off / remove / add).

## Folder settings (T69)

`electron/graph/vault.ts` + `features/vault-settings`. Each source is shaped by a config (`VaultConfig` in
`shared/api/types.ts`); nothing about any repo's format is built in — presets and "Make with Claude" only fill one in.

- **Where:** mine in `~/.aquila/vaults/<sourceId>.json`, or shared as `.aquila-vault.json` in the source folder
  (written only when the user saves as shared; saving shared drops mine). Mine wins while it exists ("Use shared
  settings" deletes it). Every input (file, settings text, Claude's reply) goes through `cleanVault`: patterns must
  compile and not match the empty string, folders stay inside the source, unknown kinds are dropped and reported.
- **Read on change only:** `VaultService` caches per source; the index watcher reports `.aquila-vault.json` changes
  (`vaultFile` from the worker) → reload, re-send link rules, `vault:changed` to the renderer. No extra watcher.
- **Link rules:** `name` / `property` rules go to the worker (`vaultLinks`), compiled once; `buildGraph` adds an
  explicit `rule` edge from a note to the note of the same source named by the match (`DB-12` → `DB-12-login.md`,
  any prefix ending before `-` / space) or whose property has that value (group 1 when the pattern has one). `url`
  rules are validated and kept but not used yet.
- **Views:** `vault:view` asks the worker for the source's notes (`notes`: rel, title, frontmatter, ## headings)
  and groups them by sub-folder or a property (`order`, then select options, then found groups, "none" last).
  Moving a card renames the file into the other folder (refused when the name is taken) or rewrites only the
  property's frontmatter lines (`setProperty`, mtime-checked like an editor save).
- **Editor:** the page passes `VaultNoteTop` (companion tabs + actions) and `VaultNoteSide` (typed properties, views,
  new note) into `NoteEditorPanel` as slots. Actions and property changes come back from main as the note's new
  text and are applied with the editor's `replace` — one minimal edit, saved like typing, other bytes unchanged.
  Claude actions return a prompt + `@path`; the page opens a Claude tab in the note's project and pastes it
  (`pasteWhenReady`, not sent). A missing `[[link]]` gets "Create" (the `newNotes` template; an existing file is opened).
- **Make with Claude:** an outline (folders + counts + sample names, frontmatter keys with common values, common
  `##` headings — never note bodies) and the request, both quoted as data, go to a hidden `claude -p` (sonnet);
  the first JSON object in the reply is validated and shown as a draft. Nothing is saved until Save.

## Spec board (the Specs panel's first view)

`widgets/knowledge-graph` (`model/specs.ts`, `ui/SpecBoardView.tsx`) + `SpecCard` & co. in the design system. The graph
panel is now **Specs**: it opens on a board of specs by status; This week, Around this note and the Map are its other
tabs. Research behind it: `reports/SDD 관점 스펙 보드 설계.md` (spec-driven tools keep status in files but none gathers
it; node-link views only win for neighbours and paths; agent-ticked boxes are self-reports).

- **Specs:** a note in a status folder (`to-do|todo|backlog…`, `in-progress|doing|wip|review…`, `done|completed…`, the
  deepest on its path; `README`/`index`/templates skipped), or a note with an ID (`id:`, else the ID its file name starts
  with) and a status in the same vocabulary. Same source + same ID, not a spec: a document bundled into the card (report,
  checklist, retro) — the inferred shared-ID edges that made the Map a hairball become containment.
- **SDD tools, no setup** (`sddUnit`): a unit of spec-driven work is one card holding all its files — Spec Kit
  `specs/NNN-x/`, Kiro / cc-sdd `.kiro/specs/x/`, OpenSpec `openspec/changes/x/` (`archive/` = done), spec-workflow
  `.spec-workflow/specs/x/`, `.claude/specs/x/`, Agent OS `(.)agent-os/specs/<date-x>/`, BMAD stories
  (`docs/stories/*.story.md`, `_bmad-output/…/story-x(-plan).md`), Cursor `.cursor/plans/*.plan.md`, and any folder with
  `tasks.md` beside `spec|requirements|proposal|plan|design…md`. Column: archive → done; a status folder; a status saying
  under way / done (frontmatter, `**Status**:` or a `## Status` section); else its boxes (none / some / all ticked).
  The index walks those tools' hidden folders only (`electron/graph/sdd.ts`; not `.claude/commands`, templates, scripts).
  `[-]` and `[ ]*` count as open boxes. Unit cards aren't moved.
- **Next task, questions** (index cache v5): each note keeps its first open box (`nextTask`) and its
  `[NEEDS CLARIFICATION]` count. The card shows the next task (the tasks file's first); the detail's "Do the next task"
  pastes only that one for Claude (tick it, touch nothing else). Questions raise `questions` (after `waiting`), are listed
  in the detail, and "Answer the questions" has Claude ask them one by one and write the answers in.
- **Pipeline:** ⌘/⇧-click cards (or right-click → Add to pipeline) to pick specs in order (`SpecCard` `pipeline` number,
  `data-picked`). "Run ⌄" opens a `ChoiceMenu`: **in order on one branch** (one prompt for one Claude tab: finish each —
  tasks, ticks, tests, commit — before the next; the default, like a project's own pipeline skill), **split into
  worktrees** (below), or **at once with subagents** (one Claude tab, a subagent per spec, same branch). The one-tab ways
  paste and wait for Enter; all stop on open questions or when stuck.
- **Worktree runs:** the specs go to the page (`onParallel`); `pages/workspace/model/pipelineRuns.ts` queues them, gives
  each a unique `spec/<slug>` branch (`uniqueBranches`), opens a worktree + Claude tab (`openWorktreeSession(branch, kind,
  projectId)`), pastes once Claude's own screen is up (`CLAUDE_READY`: a setup script may run first) and sends it, at most
  `MAX_PARALLEL` (4) at once. Paths in the prompt are the worktree's (`sourceInProject` + note rel); the main checkout's
  file is only read when not committed yet. A run ends when its turn ends (seen working, then done / idle / stopped),
  errors, or its tab closes (failed if it never worked); no Claude screen within 5 min fails it. When a finished run's
  tab closes, its worktree is removed if clean (`toClean`, `removeWorktree`; the branch stays); "Close tabs and clean up"
  does all finished ones.
- **Evidence:** checkbox counts come from the index (`ParsedNote.tasks`, outside code; index cache v3). Sessions from the
  app part (T70): `changed` session → note = edited, `session` note → session = mentioned; files = what the editing
  sessions changed. Live status from `useLiveSessions`.
- **Flags** (certain only, most urgent first): done with open boxes · all ticked and no file changed (only when a session
  is known) · work finished (an editing session ended, and a report or every box) · all ticked but not done · folder vs
  `status:` · duplicate ID · in progress with no activity for 7 days. A live working / waiting session holds the
  "finished" ones back. Nothing inferred raises a flag or moves a status.
- **Moves:** dragging a card (or ⌥←/→, or the detail's fix) runs `noteFsMove` into the sibling status folder named the
  way that parent already names it (default `to-do` / `in-progress` / `done`), keeping sub-folders; the notice offers
  Undo (move back) and the link fix the explorer uses. Status-only specs aren't moved (their column is their status).
- **Detail:** stages with their evidence, open boxes read from the spec and its first documents (`noteRead`, on demand),
  sessions (Go to tab / Resume), changed files, same-ID documents, Handle with Claude (prompt carries the flag, what is
  left and the last session), Open its neighbourhood (Around, centred there).
- **Comfort (checked by `reports/스펙 보드 사용성 검증.md`):** board and list are two layouts of one view (Segment, remembered in
  `aquila.specs.layout`; until picked, under 640 px wide → list); the detail is a drawer (covers the board when narrow),
  ↑↓ / j k step, Esc closes and focus returns to the card (`data-spec`); a waiting session is the first flag (fix: Go to
  tab); the attention row shows 3 then "+N more"; Later lasts until the spec's last activity changes; right-click a card
  for the moves (dragging is never the only way); the detail always lists the other moves.
- **Evidence beyond the ticks:** `electron/spec-commits.ts` reads each local project's `git log` (180 days, 3,000
  commits, subjects only, cached 30 s) for IDs (`spec:commits`); a spec's commits are those in its project naming its
  ID, and they also count against "all ticked, no file changed". The detail reads the editing Claude sessions'
  transcripts (`historyTranscript`, T59 commands) for test runs (`testRuns`: npm/pnpm/yarn test·check, vitest, jest,
  pytest, go/cargo/dotnet/swift test, rspec, phpunit, make test…) and their outcome.
- **Changed after it was done:** notes carry `bodyKey` (FNV over the body without frontmatter, tick marks or trailing
  spaces). The first time a spec is seen in Done its key is kept (`aquila.specs.doneKeys`, by `<source>:<ID>`); a
  different key later flags it; "Re-checked" takes the new one; leaving Done drops it.
- Smoke (notes): SB-001 all ticked in progress → flagged with its report bundled → Move to Done moves the file → Undo.

## The app in the graph (T70)

`electron/graph/app-nodes.ts` (+ `HandleWithClaude` in `features/edit-note`). Sessions, the files they changed,
trends and apply decisions join the graph as `session` / `file` / `trend` / `apply` nodes with solid `action` edges,
built from data the app already has:

- **History:** the history parsers also collect edited files (Claude `Edit` / `Write` / `MultiEdit` /
  `NotebookEdit`, codex `apply_patch` headers) and `@path.md` mentions in user messages (`@"…"` for paths with
  spaces); `HistoryIndex.work()` returns them from the last scan. No scan of its own.
- **Edges:** note `@`-mentioned in a session → session (`session`) → each changed file (`changed`, ≤40 per session;
  an edited note links to the note itself); a changed file whose name is a code name in the index → that `code` node
  (0.7). Trend → apply decision (`apply`, every record in `~/.aquila/applies`) → the session on the applied worktree
  branch. Only sessions that touched a note or ran an applied trend appear (≤200, local only).
- **When:** `GraphService.snapshot()` merges `AppNodes.graph(nodes)` into the worker's snapshot. `AppNodes` loads
  once and again only after `invalidate()` — Claude hooks `Stop` / `UserPromptSubmit` / `SessionEnd`, an apply
  decided — then `appChanged()` bumps the status version (coalesced 1 s) so an open graph refetches; nothing happens
  before the graph was first asked for.
- **UI:** the view keeps non-notes on a path from a kept note (note → session → file) or from a trend / apply. The
  card: "Handle with Claude" on a note or to-do (its strongest note; a Claude tab in that note's project,
  `note:project`, with the prompt and `@path` pasted, not sent), Resume on a session, Open link on a trend. The
  editor head has the same "Handle with Claude".

## In-app preview (T33)

`electron/preview.ts` + `widgets/preview` (`PreviewPanel`, ⌘⇧P or the ◫ button in the tab bar; local projects only).

- **Dev server:** `.claude/launch.json` (`configurations[].port` / `.url`, parsed defensively) plus `localhost:<port>`
  addresses seen in the project's terminals: `SessionManager` hands raw local output to `DevUrlTracker` (`onOutput`),
  which keeps a 256-char tail per tab (an address split across chunks still matches), strips ANSI (Vite bolds the
  port), normalizes `0.0.0.0` / `127.0.0.1` / `[::1]` to `localhost`, skips our hook port and keeps the last 5 per
  project, newest first. Chunks without `://` cost one `includes`. `preview:targets` / `preview:targets-changed`.
- **Per worktree (T50):** addresses are kept per project + worktree of the tab that printed them, and the panel asks
  for the focused tab's worktree (`previewTargets(projectId, worktree?)`): its own launch.json, its own addresses, its
  own remembered address (`aquila.preview.url.<id>@<path>`), its branch in the panel head. With a port base (T26) the
  worktree's `PORT` range (`portBase + 10 × slot` … `+9`, slot cached per path) decides `preferred`: a seen address
  in it goes first and the panel switches to it once when it appears. Nothing known at all → `localhost:<PORT>` as a
  guess (`orderTargets`).
- **View:** one `WebContentsView` per slot (`app`, `figma`) on the window's `contentView`, partition
  `persist:aquila-preview` (sandboxed, no preload; `window.open` → the browser). The panel's stage div reports its
  rect (ResizeObserver + window resize; the panel is the last column so it only moves with its own size) through
  `preview:set`; null closes the view. Device widths 390 / 768 / 1440: narrower than the stage → centred at 1×, wider →
  `setZoomFactor(stage / width)` so media queries see the preset width (zoom is per origin: reapplied on navigation).
  Width only — no mobile user agent or touch emulation.
- **Native view vs DOM:** the view draws above the page, so the panel hides it (`hidden`) while any `dialog[open]` exists
  (palette, modals, dialogs) and while the last load failed (the stage then shows the error + Retry). A renderer reload
  destroys all views.
- **Select mode:** `preview:pick` runs `PICK_SCRIPT` in the page (`executeJavaScript`, user gesture): a highlight +
  `tag.class W×H` label follow the pointer; the click is swallowed (capture listeners) and Esc / `preview:pick-cancel`
  resolve null. It returns a short unique selector (id, `data-testid`, classes without hashes, `:nth-of-type`, up to 6
  levels), text (200 chars), useful attributes, computed style minus defaults, React component names from the
  `__reactFiber$` chain (+ `_debugSource` on React ≤ 18 dev) or Vue's `__vueParentComponent` (+ `__file`), and the rect.
  Main crops `capturePage(rect × zoom + 8 px)` into `$TMPDIR/aquila-paste/pick-*.png` (pruned after a day).
- **Paste:** the prompt (`buildPickPrompt`, localized labels) is pasted into the focused Claude/Codex tab, then the
  image path as a second paste (a paste that is only an image path is what the CLIs attach), and the terminal gets
  focus. Nothing is sent. No agent tab focused → the text + path go to the clipboard.
- **Designer:** projects with Figma on get a Designer toggle: a Figma link field and a second view under the app
  (log in to Figma inside it once; the partition keeps it).
- Smoke loads a page with a fake React fiber and checks selector, component chain, style, screenshot and cancel;
  capture composites the native views into its frames (`withViews`) and serves a demo shop from web-shop's launch.json.

## Run slot (T60)

- Tab bar ▶ Run (⌘⇧R, or ⌘K "Show run panel") opens `features/run-slot` on the right for local projects. It follows the
  focused tab's worktree, like the preview: each worktree has its own runs and `PORT`.
- Commands: the project's `runCommands` (settings → "Run commands", one per line, `name: command`); none → the `dev`
  script when the folder's `package.json` has one, run with the package manager of `packageManager` or the lockfile
  (`pnpm dev`, `yarn dev`, `bun run dev`, else `npm run dev`). Several commands → one row each with its dot; the
  selected one's log shows below.
- Main (`runs.ts`, `RunManager`): `$SHELL -l -c <command>` spawned `detached` (its own process group) in the project dir
  or worktree, with `PORT` / `AQUILA_PORT_BASE` as its tabs get them and `FORCE_COLOR=1`. Output (stdout + stderr, a
  pipe, not a pty) is kept as a 256 KB tail (`run:log`) and sent in 50 ms batches (`run:data`); the log pane is a
  read-only xterm (`convertEol`).
- State: `running` → `exited` (exit 0 / stopped) or `error` (non-zero exit, or an output line with `Error`,
  `EADDRINUSE`, `OOM`, `out of memory`, `NaN` — the line is shown). A later "healthy again" line from a watcher that's
  still up (`hmr update`, `ready in`, `compiled successfully`, `Found 0 errors`, …) turns it back to `running`.
  The dot: green disc (`live`), ring, `!` square.
- Stop: SIGTERM to the group, SIGKILL after 2 s; when the shell exits on its own the group is SIGKILLed too, so
  nothing is left. Quitting stops every run (before-quit, next to the ptys) and `process.on('exit')` SIGKILLs any
  group still there. Removing a project stops its runs.
- Restore: `~/.aquila/runs.json` lists the runs that are up (rewritten on every change, frozen once quitting starts);
  the next launch starts them again if the project, the command and the folder are still there. Smoke/capture skip it.
- A local address in the output (same scan as the preview) becomes the run's `url` and also feeds the preview's
  address list; "Open in preview" opens the preview panel on it.

## Shortcuts

- One map in `src/shared/lib/shortcuts.ts`: `ShortcutId` → Electron accelerator (`CommandOrControl+Shift+T`).
  `matchShortcut(e)` runs it in `pages/workspace/model/useShortcuts.ts` (capture phase, exact modifiers, matched by
  `KeyboardEvent.code` so the Korean input source doesn't break it); `shortcutLabel(id)` / `withShortcut(label, id)` give
  `⇧⌘T` on macOS (Apple order ⌃⌥⇧⌘) and `Ctrl+Shift+T` elsewhere for the palette, buttons and tooltips; native menus
  get the accelerator via `ContextMenuItem.accelerator` (display only). New shortcut → add it to the map, never a literal.

## Extensions (T71)

`electron/extensions.ts` (`ExtensionHost`) + `electron/extension-preload.ts` + `widgets/extension-panel`. The user's own
small panels; **nothing is bundled** — `~/.aquila/extensions/<id>/` holds what the user (or a Claude tab) wrote.

- **Folder:** `manifest.json` (`name`, `description`, `version`, `glyph`, `icon` = a .png/.svg/.webp ≤ 64 KB shown
  instead of the glyph on the chip and panel name, `entry` = an .html inside the folder,
  `permissions`, `commands`) + plain HTML/JS. Parsed defensively (`parseManifest`): unknown permissions, bad domains and
  commands are dropped with a problem line; a missing name / entry / bad folder name makes it unusable. The top folder
  is watched (debounced rescan) while the panel has asked for the list.
- **Review first:** an extension runs only after the user enabled it in the panel, which lists its permissions, domains,
  commands and folder (`~/.aquila/extensions.json`). "New extension" enables what it creates.
- **Isolation:** one `WebContentsView` per running extension: `sandbox`, `contextIsolation`, no Node, its own partition
  `persist:aquila-ext-<id>` and origin `aquila-ext://<id>/` (privileged standard + secure scheme, served per partition
  by `protocol.handle`: only files inside its folder, realpath-checked, with a CSP: `default-src 'none'`, scripts/styles
  from itself, `connect-src` only its `network:` domains). The partition's `webRequest` cancels everything else (http,
  other hosts or ports, `file:`, other extensions) — so it holds even if the page navigates. Window opens, navigation
  away, downloads, webviews and every permission request are denied.
- **API (postMessage):** the page posts `{ aquila: 'request', id, method, params }`; the preload forwards it over
  `ext:request`; main finds the extension **by the sender's webContents** (never by what the page says) and checks the
  method against the manifest (`methodAllowed`). `system` (one shared poll in main: CPU share between `os.cpus()`
  samples, memory, load, app RSS, battery/saver from `power.ts`; 2 s, 10 s in saver; only while an extension with
  `system` is loaded), `sessions:status` (counts by status + a `waiting` event — taken from the status updates main
  sends the window; no ids, titles or output), `usage` (percent per account, from the last usage update), `storage`
  (`~/.aquila/extensions-data/<id>.log`, 10 MB measured like Chrome; `electron/ext-storage.ts`: read once into memory, writes are an append-only log of changed keys batched per second, compacted past 2× the data, nothing runs while idle), `notify` (one banner per 10 s, titled with its name). Always:
  `info`, `power` + `power` event, `chip.set` (16 chars, shown in the sidebar band), `visible` and `command` events.
  There is no method that reads terminal output or writes to a session. The template's `aquila.js` wraps it in promises.
- **Views:** the panel's stage reports its rect (`extensions:show`, ResizeObserver on the stage and `.app__main` — the
  panel isn't the last column — plus the slide-in's `animationend`); hidden while a `<dialog>` is open. Another
  extension picked or the panel closed → hidden; a hidden view is closed after 5 min unless the manifest asks
  `background` and the user allowed it (those start at launch). A renderer reload closes them all.
- **Floating window:** ⇱ in the panel bar (or the page's right-click menu) moves the view into its own native window:
  title bar to move it, edges to resize it (min 160×96), `setOpacity` for transparency (0–80 %, never invisible) and
  always-on-top (`floating` level) — set from the panel (a Range and a toggle) or the right-click menu. The view keeps
  running (no reload) and is never suspended while floating, even minimized. Position, size, opacity and on-top are kept
  per extension in `extensions.json` (`float`); a floating one reopens floating at launch, where it was if that spot is
  still on a display (`placeFloat`), else at the app window's top-right. Its close button docks it; closing the app
  window closes them all (they don't keep the app alive). "Back to panel" hands the same view back to the panel.
- **⌘K / tab bar / sidebar:** ⧉ Extensions in the tab bar and "Show extensions panel" / "New extension" in ⌘K; each
  manifest command is a ⌘K item "<name>: <title>" that opens the extension and sends it a `command` event.
- **New extension:** a name → `<slug>/` with `manifest.json` (`system` only), `index.html`, `aquila.js`, `AGENTS.md`
  (the API for the agent) and `CLAUDE.md` (`@AGENTS.md`); the folder is added as a project and a Claude tab opens in it.
- Smoke makes one in a temp folder: review → enable → live `system` values, `fetch` blocked without `network`, an
  undeclared method refused, `window.open` denied, the chip, `waiting` heard from a real shell; screenshots
  `dist/smoke-extension-review.png`, `dist/smoke-extension.png` (native view composited by capture's `withViews`).

## Refine with AI and diagrams (note editor)

- **Refine:** `features/edit-note` (`useRefine`, `RefineBar`, `useEditorMenu`, `model/refine.ts`) → `note:refine` →
  `electron/refine.ts`: ONE hidden `claude -p` (sonnet, default account, no tools, no session file, tmp cwd) per click.
  The part is the selection, else the paragraph; the whole note is the body after the frontmatter. Fixed modes reply
  with the text; "Ask" sends the chat so far and gets `<text>` and/or `<reply>`. Drawn pictures come back as
  `<image name>` SVG blocks: scripts / handlers / outside hrefs are stripped and the file is saved to `attachments/`
  next to the note (`saveAttachment` now takes `svg`, only ever shown through `<img>`). The editor puts the text in
  as one change of only what differs (undo takes it back); if the part changed meanwhile, nothing is touched.
- **Right-click menu:** the editor's own (AI on the part, cut / copy / paste through `copyText` / `clipboardText`).
- **Mermaid:** ` ```mermaid ` off the cursor is a block widget (`model/mermaid.ts`, in the table field). The library
  loads on the first diagram (own chunk), `securityLevel: strict`; drawn SVGs are cached per source + theme.
- **Architecture drawings:** "Ask" draws them as flowcharts (dagre: layered, Brandes–Köpf, straight segments) with Iconify `logos` icon nodes (`@iconify-json/logos`, loaded on the first diagram) and subgraphs as dashed zones. `electron/diagram-icons.ts` checks each icon against the real set before the text goes in: the closest real name (square mark first), else a plain node; logos drawn with `<mask>` count as missing (the sanitizer blanks them).
- **Explanatory figures:** a figure of how something works or is built is a still SVG by default: layers stacked as an
  exploded view, the explained part taken out beside it on a leader line, numbered panels for change over time. Only
  when the user asks for an animation is it animated, with SMIL only, so it runs inside `<img>` with no script. `cleanSvg` caps every `repeatCount` at 3, drops
  `repeatDur` and CSS animations / `@keyframes` (they can't be told to stop). The editor wraps SVG images
  (`ImageWidget`): ↻ replays with a fresh `?run=n` URL (the protocol ignores the query); with reduced motion or the
  power saver it asks for `?still`, which the `aquila-note:` handler serves through `stillSvg` (animation elements
  removed: the start state). SVGs drawn with only a `viewBox` take the column's width.
- **Tokens:** a run is `claude -p`'s own ~2.5k cached prefix plus our prompt. The drawing rules (~1.7k tokens) go only
  with "Ask"; the fixed modes never draw (spelling fix $0.0096 → $0.0042). Output is the cost of a picture and grows
  with its length, not with thinking (`--effort` changed nothing), so the SVG rule asks for ~2,500 compact
  characters: patterns / `<use>` for repeats, shared style on a `<g>`, no whitespace. Map-tile picture: 4,832 →
  ~3,500 output tokens, 36 → ~26 s, same look (frames compared).
- **Selection keeps the look:** inline marks / raw lines show only for empty cursors (`editingRanges`), never while
  the mouse is held.

## Korean IME

- xterm's `CompositionHelper` handles Hangul composition (it shows the syllable in `.composition-view` and sends it on
  commit). One gap: while composing, it drops every keydown with keyCode 229, and Chromium can deliver Enter / Tab / Esc /
  Ctrl+<letter> that way — the syllable arrived but Enter or Ctrl+C was lost. `entities/session/lib/imeGuard.ts` runs as
  xterm's custom key handler: such a key is swallowed and its bytes are written after the commit (xterm's commit timer runs
  first, so the order is `글` then `\r`); the same key arriving again as a normal keydown within 100 ms (macOS Chromium does
  that) is dropped instead of sent twice. Text, Backspace inside a syllable and Space stay with xterm.
- `npm run smoke` checks jamo, moving final consonant (한+ㅏ → 하나), composition shown, Enter in three orderings, Space,
  Ctrl+C while composing and right after the 한/영 switch, and ⌘K as `ㅏ`, by comparing the exact bytes sent to the session.

## Status

Main decides every session's status (`electron/status/`: `osc.ts` parser, `tracker.ts` per-session state machine)
and sends `session:status` `{ id, status, estimated?, reason?, since? }` (`since` = when this status started). Sources, most trusted first:

| Source | Sessions | How |
|---|---|---|
| OSC 7501 (Program Status Protocol) | Claude Code 2.1.295+, Codex 0.170+, anything run in a shell tab | Main scans pty output (sequences split across chunks are buffered, ≤4096 bytes). It answers `OSC 7501 ; ?` with `OSC 7501 ; ?:states=idle,working,done,blocked,error:kinds=permission,question,auth ST` **before** forwarding the chunk, so the reply beats xterm's DA1 answer (Claude only reports if it does). Reports: working → working, blocked → waiting, done → done, error → error, idle → idle; records by `id` (background tasks), the most urgent wins; `clear` of everything = the program exited → stopped, back to the fallbacks. Unknown keys/states are ignored. Once a session reports, hooks and output activity no longer set its status. |
| Claude hooks | local `claude` (fallback without 7501) | `UserPromptSubmit`/`PostToolUse`/`PermissionDenied` → working, `PermissionRequest` and `Notification` (`permission_prompt`, `elicitation_dialog` only — never `idle_prompt`) → waiting, `Stop` → done (stays working while `SubagentStart/Stop` count > 0). Always, even with 7501: `StopFailure` → error with reason (rate limit, auth, billing, server; a later done/idle report doesn't hide it until a new turn), `SessionEnd` (not `/clear`) → stopped. |
| Keys typed | all | Through `session:write` (focus/mouse/DA/CPR/OSC replies are filtered out). Without 7501: a key while waiting → working; Esc / Ctrl+C while busy → stopped. With 7501: an Esc / Ctrl+C turns the next `idle` report (within 5 s) into stopped. |
| Output activity | codex / shell that don't report | output for >3s → working; then 3s quiet → done, marked `estimated` (dimmed dot) |
| Exit code | all | 0, 130 or a signal → stopped; anything else → error (`reason: exit`) |

Hooks are `type: "http"` (`url` = the local receiver, `X-Aquila-Session: $AQUILA_TAB_ID` via `allowedEnvVars`,
`timeout: 5`, `onFailure: "continue"`) in `~/.aquila/claude-hooks.<port>.json` (and `claude-hooks-status.<port>.json`).
The port is baked in, so each running instance writes its own pair and removes it on quit; pairs whose port no longer
answers are pruned at startup. (One shared file used to be rewritten by every instance — `npm run dev`, smoke,
capture — and Claude reloads a changed settings file, so the app's open tabs posted to a dead port: "hook failed ·
ECONNREFUSED".) The legacy files read `$AQUILA_PORT` and stay shared. The receiver answers 204 with no body, so
`PermissionRequest` never gets a decision. Claude skips http hooks for `SessionStart`, so that one stays a
command + `curl`; Claude older than 2.1.295 (`claude --version` at startup) gets `claude-hooks-legacy.json`, all
command + `curl` posting the same JSON. Raw 7501 reports and hook event names go to `~/.aquila/status.log`
(and freezes of 200 ms or more — the main process's event loop running late, or a long task on the window's thread —
go to `~/.aquila/stalls.log`, `electron/stalls.ts`)
(rotated at 512 KB).

`done` turns `idle` once the session is on screen. Project row = most urgent of its sessions
(`waiting > error > working > done > stopped > idle`).

### Attention (`electron/notify.ts`, `features/next-waiting`)

- **Notifications** for waiting / error (not exit errors) when the session isn't on screen: the window isn't focused,
  or the session is neither the active tab nor in any visible split pane (`SessionManager.onScreen`, fed by
  `session:visible`). `done` stays a quiet dot unless ⚙ Settings ▸ Notify when done (`config.notifyDone`) is on (T45).
  Title = project (· worktree branch), body = `Claude · Needs input — Bash: npm install`. The detail
  is the `PermissionRequest` tool summary (or the 7501 `msg`, or the `Notification` message) for waiting, and the
  first line of `Stop`'s `last_assistant_message` (or the 7501 `msg`) for done; it is dropped when a new turn starts.
  A notification waits 400 ms to settle (a late hook detail joins it, a waiting → working flap is dropped), and the
  same status for the same session isn't notified twice within 30 s. Click → window up + that exact session.
- **Reminder:** one more notification after 10 min of waiting off screen ("Still waiting after 10 min").
- **Withdrawn:** `Attention` keeps the delivered `Notification` per session and `close()`s it (gone from
  Notification Center) when the session is viewed (tab focused, pane shown, window focused), changes status, is
  closed, or gets its reminder (one banner per session).
- **Dock badge** = number of sessions in `waiting` (empty at zero).
- **Waiting time:** tabs and project rows show how long a session has waited (`12m`, from `since`, ≥1 min) with
  `.c-elapsed`; the row shows its longest wait.
- **Waiting reason** (T52): `session:status` carries the same `detail` (waiting / done; re-sent when a late hook or
  7501 `msg` adds it, dropped when a new turn starts). The project row shows its longest-waiting session's detail on
  a line under it (`Reason`, click → that session); tabs show it in their tooltip. `isDestructive`
  (`src/shared/lib/risk.ts`: `rm -rf`, `push --force`, `reset --hard`, `DROP TABLE`, `migrate reset`, `--force`…)
  marks it with ⚠ in the error colour — a hint, not a guard.
- **Next waiting session** (⌘J, also in the palette): cycles waiting > error > done across projects, longest wait
  first within a tier; from a session outside that list it jumps to the head.
- **App menu bar** (T47, `electron/appMenu.ts`, macOS): Aquila · File · Edit · View · Window · Help, built from the
  shortcut map so every key in the guide is in a menu. Keys the renderer handles are display-only
  (`registerAccelerator: false`); a click sends `menu:command` (a `ShortcutId`, or `settings` / `addProject` /
  `whatsNew`) and `useShortcuts` runs it like the key. macOS still binds those keys to the items, so a click with
  `triggeredByAccelerator` is ignored (the renderer already ran it). Settings… ⌘, belongs to the menu and pops the ⚙ menu.
  Rebuilt after `config:set-language` and `config:edit-projects` (Window ▸ Projects lists the first nine).
- **Global shortcut** (T41, `electron/globalShortcut.ts`, `features/global-shortcut`): off until the user records a
  key in ⚙ Settings → Global shortcut… (or ⌘K). The key must have ⌘/⌃/⌥ and not be one of the in-app shortcuts; it is
  saved in `~/.aquila/global-shortcut.json` only once `globalShortcut.register` succeeds — a key another app holds is
  reported and the old one stays. Unregistered on `will-quit`; smoke never reads, writes or registers it. Pressing it
  shows the window and sends `global-shortcut:fired { wasFocused }`: from another app the renderer goes to the head
  of the attention queue, from Aquila it cycles like ⌘J; with nothing in the queue it only shows the window.
  `AQUILA_SMOKE_GLOBAL=1 npm run smoke` presses the real key from Finder (System Events; needs Accessibility for the
  terminal) and checks the window comes up on a shell that reported waiting; plain smoke skips that step.

## Config (`~/.aquila/config.json`)

Renamed from Agentrix: on first start, if `~/.aquila/config.json` doesn't exist, `~/.agentrix` is copied over
(everything except `claude-hooks.json`, which is regenerated). The old folder is left in place.

```jsonc
{
  "language": "ko",                       // "ko" | "en" — toggled from the sidebar footer
  "accounts": { "shared":   { "claudeConfigDir": null },                  // `claude`
                "personal": { "claudeConfigDir": "~/.claude-personal" } },// `claude-personal`
  "groups":   [{ "id": "work" }, { "id": "personal" }], // labels translated; add "label" to override
  "projects": [{ "id": "salt", "name": "SALT", "group": "personal", "account": "shared", "path": "~/Desktop/SALT" }]
}
```

The account switch in the tab bar changes `project.account`; it applies to **new** Claude sessions in that project.

### Managing projects in the app

`features/manage-projects` (used by the sidebar) edits the project list without touching JSON by hand:

- **+** in the sidebar footer → menu: "Local folder…" or "SSH host…" (remote project, T29). Local → native folder picker (`dialog:pick-folder`) → dialog: name (= folder name), group,
  account (preselected from the current project). The new project is selected.
- Right-click a project → native menu (`ui:context-menu`, `electron/menu.ts`): Rename… · Group ▸ (incl. New group…) ·
  Claude account ▸ · Remove from sidebar… (confirm; its open sessions close; files are never touched).
- Right-click a group label → Rename… (blank = default name) · Move up/down · New group… · Remove group (empty only).
- Drag a row onto another row (before/after) or onto a group label / empty group (= last). Empty groups stay visible.
- Every change is one `ProjectEdit` sent on `config:edit-projects`; main applies the pure `applyProjectEdit`
  (`config.ts`, tested) and saves. Ids are slugs of the name, made unique; paths under home are stored as `~/…`.
  If `config.json` couldn't be read, edits fail instead of overwriting it with the defaults, and `saveConfig` skips
  the write for every other setter (language, theme, notify, account) — those apply for the session only.
  A fresh config has no projects and takes its language from `app.getPreferredSystemLanguages()` (first of ko / en).

Account setup (`accounts.ts`): `accounts:status` reads `{ configDirExists, loggedIn }` per account (`loggedIn` =
`.claude.json` has `oauthAccount`; shared reads `~/.claude.json`). An account that isn't logged in gets a "Set up"
button next to the switch → dialog → create the dir (only `~/.claude-*`) and open a Claude session with that account
(`createSession(projectId, 'claude', account)`), where Claude runs its own `/login`. The status re-reads on window
focus and every 5 s while the window is focused and an account is still logged out. The same dialog can preview and,
on an explicit click, append `claude-<id>() { … }` to `~/.zshrc` — skipped if `whence` or the rc already defines it.

## First-run checklist

- `features/first-run`: `useFirstRun` asks main once at launch (`first-run:get`) and opens the checklist while
  `~/.aquila/first-run.json` has no `finished`. Closing it any way (Start / Skip / Esc) sets `finished`, so optional
  things default to skip. ⌘K → "Setup checklist" reopens it (and re-checks).
- Rows: the login shell's PATH was read (`restoreShellPath()` result) · `claude` / `codex` (optional) / `git` with
  version and path, or a copyable install command when missing · project folders (drop folders on the drop zone —
  `webUtils.getPathForFile` in preload — or the folder picker; added to the first group with the shared account) ·
  "log in inside the CLI" hint. Re-checks on window focus (after installing in a terminal) and on "Check again";
  a re-check reads the shell's PATH again first.
- Main (`detect.ts`): finds each tool in PATH (no aliases), runs `<bin> --version` (10 s timeout) and parses the
  version. `/usr/bin/git` is only run when `xcode-select -p` succeeds (otherwise it's the stub that pops the
  installer). "Choose…" opens a file picker; the file is saved in `first-run.json` → `paths` only if it runs
  `--version`. A picked `claude` / `codex` is used (quoted) in the session command instead of the bare name, and for the
  hook-version check; a picked `git` goes first in main's PATH. Smoke never reads or writes `first-run.json`.

## In-app guide

- `features/guide`: `?` in the sidebar footer, ⌘/ (`guide` in the shortcut map) or ⌘K → "Guide" opens a `Modal`
  (design system, shared with T27/T35): searchable feature list on the left, the selected feature's media, 1–2 lines
  and its shortcuts on the right. ↑↓ pick (ignored during IME composition), Esc / × / backdrop close.
- Registry `model/registry.ts`: `{ id, titleKey, bodyKey, media?, shortcuts? }` — shortcuts are ids from
  `shared/lib/shortcuts.ts` (`project1` + `project9` = the ⌘1–⌘9 range), so labels never drift. Body text gets the
  palette's key as `{palette}`. New feature → add an item and its two strings.
- The last item is the full shortcut sheet (`model/sheet.ts`); a test checks it lists every shortcut of the map once.
- Search (`model/search.ts`, tested): fuzzy on the title, then the body containing the query as typed (no scattered
  letters across a long sentence); the sheet also matches every shortcut's name.
- Media (`Media`): a WebP/PNG screenshot or an MP4 loop, muted; under `prefers-reduced-motion` or in power-saver mode
  a video shows its poster. Items without media show a placeholder (title + shortcut) until T24 captures them.
- Offer: when the first-run checklist closes, "Take a tour / Skip" is shown once (`~/.aquila/guide.json`
  `offered`, via `guide:get` / `guide:offered`); opening the guide also counts. Smoke never reads or writes it.

## Release notes and updates (T27)

- Notes: `release-notes/<version>.json` — `{ version, date, headlines: [{ guideId, media?, title: {ko,en}, body: {ko,en} }] }`,
  3–5 headlines (1–5 for a patch release, x.y.z with z > 0). Bundled by `features/release-notes/model/bundle.ts` (`import.meta.glob`, offline); validation, version
  compare and drafting live in `model/notes.ts` (no imports, so the script runs it directly; tested).
- `scripts/release-notes.ts` (Node's type stripping, `tsconfig.scripts.json`): `draft [version]` from Conventional
  Commits since the last tag (`feat` subjects → English titles, the rest TODO); `check [version]` fails on a missing
  file, a missing language, a TODO, a wrong headline count, an unknown `guideId` or missing guide media.
  `npm run dist` runs `check` first.
- When it opens: `electron/releaseNotes.ts` keeps `~/.aquila/release-notes.json` `lastSeenVersion` (`release-notes:get` /
  `release-notes:seen`, never moves backwards). Fresh install (no record, no `state.json` / `guide.json` before this
  launch) → record the version, show nothing (the tour is offered after the first-run checklist). Install from before
  T27 → the current version's notes. Otherwise every version in (lastSeen, current], newest first, grouped by version.
- UI: `ReleaseNotesModal` is the guide's `Modal`: headlines grouped by version, media from the guide (`guideMedia`,
  passed in by the page), "How to use" → `guide.show(guideId)` (`GuideModal` `initialId`). `?` in the sidebar is a
  native menu (Guide ⌘/ · What's new); ⌘K → "What's new" too. Both list every bundled version.
- Updates: `electron/updater.ts` (packaged builds only, not smoke/capture) asks electron-updater about the GitHub
  release in `electron-builder.yml` → `publish`, at launch, on a wake from sleep (last check over an hour ago) and every 6 h of clock time (`checkDue`, the clock looked at every 15 min: a 6 h timer stops while the Mac sleeps and left a long-open app hours behind a release), and notifies; the notification opens the
  release page. Unsigned builds can't self-install on macOS (Squirrel.Mac), so nothing is downloaded there. On Windows
  (T20) the NSIS updater installs unsigned builds (signature checked only with `publisherName`; sha512 always), so it
  downloads in the background, installs on quit, and the notification offers a restart (`quitAndInstall`).
- Smoke: everything counts as seen (nothing auto-opens); ⌘K → "What's new" must show ≥3 headlines with media and
  "How to use" must open the guide (`dist/smoke-whats-new.png`).

## i18n

`src/shared/i18n/dictionary.ts` holds every string in `ko` and `en` (typecheck fails if a key is missing in one).
Renderer: `useT()`; main (notifications): `translator(config.language)`.

## Build

- Renderer: Vite → `dist/`. Main + preload: `tsc -p tsconfig.electron.json` → `dist-electron/` (CommonJS).
- `node-pty` is native: `postinstall` runs `electron-rebuild`. After changing Electron's version, rerun `npm install`.
- `npm run smoke`: build, launch, open a shell session, verify the pty round-trip, save `dist/smoke.png`, quit (0 ok / 1 fail).
  It also logs whether `claude`/`codex` are on PATH, and opens the first-run checklist from ⌘K (`dist/smoke-first-run.png`) and the guide with ⌘/
  (`dist/smoke-guide.png`, `dist/smoke-guide-shortcuts.png`); it fails when a guide item shows no media. A packaged app saves the screenshot to the temp dir.
- `npm run capture` (T24, `scripts/capture/capture.sh` + `electron/capture.ts`): rebuilds the guide media in
  `src/features/guide/media/` once per language. Each run gets a throwaway `HOME` (`/tmp/aquila-demo`) with a fixture
  zsh prompt, demo `claude`/`codex` scripts that print a fixed transcript and report status over OSC 7501, logged-in
  demo accounts and demo git projects, so no real user data is ever on screen. A scenario per guide item stages
  the state and grabs frames with `capturePage(rect)` at 12 fps; a hidden window encodes them with Chromium's own
  MediaRecorder (VP9 WebM, real-time replay keeps the timing) and canvas WebP, so there's no ffmpeg dependency.
  Output: `<id>.<lang>.webp` (still, or the loop's poster) and `<id>.<lang>.webm` for items that move; 960×600,
  loops ≤ 5 s, ≤ 700 KB per loop and ≤ 250 KB per still (the run fails over budget). The guide finds files with
  `import.meta.glob` (`model/media.ts`); a test and smoke fail when an item has none. New guide item → add a
  scenario in `electron/capture.ts` and run `npm run capture`.
- Finder launches get launchd's minimal PATH. `env.ts` reads the login + interactive shell's PATH once at startup and
  puts it in front (sessions already start a login shell; this is for what main runs directly, like `git`).
- `npm run dist`: electron-builder (`electron-builder.yml`) → `release/*.dmg` + `.zip`, arm64, unsigned. Only `node-pty`
  is a runtime dependency (renderer libraries are bundled by Vite, so they're devDependencies); it's unpacked from the
  asar. Icon: `build/icon.svg` → `npm run icon` → `build/icon.png` (rendered by Electron, `electron/tools/render-icon.ts`).
- `npm run dist:win` (T20): NSIS → `release/AquilaAgents-<version>-{x64,arm64}-setup.exe` + `latest.yml`, unsigned,
  per-user (no admin), built from macOS too. `npmRebuild: false`: the Mac build uses the postinstall rebuild, Windows
  leaves `node-pty/build/` out so node-pty loads its N-API `prebuilds/win32-<arch>`. CI packs on each Windows runner
  and spawns a pty from the packaged layout with the packaged Electron.
