# Aquila Agents Design System

> 한국어: [../ko/DESIGN-SYSTEM.md](../ko/DESIGN-SYSTEM.md)

One window, many agents. The UI disappears behind the terminals and only speaks up when an agent needs you.

- Source of truth: `design-system/tokens.css` (values), `design-system/components.css` (component styles) and
  `design-system/react/` (React components that render them).
- Preview: `open design-system/preview.html` (add `?theme=light` or `?theme=dark` to force one).
- Rule: **no raw hex/px in app code.** New value → primitive + semantic token first.

## Principles

1. **Terminals are the content.** Chrome (sidebar, tabs) stays quiet; `--color-bg-canvas` (window + terminal) is the
   darkest surface in dark and the lightest in light, so the terminal always stands apart from the chrome.
2. **Status is the only loud color.** Blue = selection/focus. Orange (`--color-status-waiting`) means
   "you need to act" — never decorative.
3. **One grid.** Everything is a multiple of 4px and edges line up across regions (see Layout).
4. **Dark and light follow macOS by default.** ⚙ Appearance (System / Light / Dark, `config.theme`) sets Electron's
   `nativeTheme.themeSource`. `src/shared/lib/theme.ts` sets `<html data-theme>` from `prefers-color-scheme`
   (Electron maps `nativeTheme` onto it); `tokens.css` remaps **only `--color-*`** under `[data-theme='light']`.
   Components never branch on the theme. A new color token needs a value in both blocks. `AQUILA_THEME=light|dark`
   forces one (smoke, capture, checking).

## Token tiers

| Tier | Prefix | Who may use it |
|---|---|---|
| Primitive | `--p-*` (`--p-slate-950`, `--p-blue-400`, `--p-size-8`) | **Only** the semantic block of `tokens.css` |
| Semantic | `--color-*` `--font-*` `--space-*` `--radius-*` `--size-*` `--motion-*` | All components and app code |

Check: `grep -rn -- '--p-' src design-system/components.css` returns only the rule comment.

## Color (semantic)

| Token | Use |
|---|---|
| `--color-bg-canvas` | Window + terminal background |
| `--color-bg-surface` | Sidebar, tab bar, panels |
| `--color-bg-raised` | The one raised plane (T85): cards on a board, dialogs, ⌘K, modals, menus and popovers |
| `--color-bg-hover` / `--color-bg-pressed` | Hover / pressed & selected. Alpha steps (white 6% / 10% dark, black 4% / 8% light): they tint whatever plane they sit on, so never use them where something must hide what's behind it |
| `--color-shadow` | The floating planes' shadow (black 50% dark, ink 14% light). A colour token so the light theme remaps it; the shadow itself is one grouped rule at the end of `components.css` (`--size-shadow-near` 2 contact, `--size-shadow-far` 24 soft) |
| `--color-bg-selected` | Current project row |
| `--color-bg-scrim` | Backdrop behind a dialog |
| `--color-border-subtle` / `-default` / `-focus` | Hairlines / control edges / focus ring. Subtle and default are alpha steps too (white 6% / 10%, black 8% / 12%) |
| `--color-text-primary` / `-secondary` / `-tertiary` / `-on-accent` | Text levels (tertiary = hints only) |
| `--color-meter-track` / `-outline` | Usage gauge: empty track / outline of an unknown limit (darker on light, where bg-pressed and border-subtle fade into the sidebar) |
| `--color-action-primary(-hover)` | Primary button |
| `--color-agent-claude` / `-codex` / `-shell` | Session kind |
| `--color-account-shared` / `-personal` | Claude account badge (`claude` / `claude-personal`) |
| `--color-graph-note` / `-tag` / `-code` / `-missing` / `-other` / `-edge` / `-focus` | Knowledge graph canvas (T66): node kinds, links, the focused note. WebGL can't read CSS, so the panel resolves them with `getComputedStyle` and again on theme change |
| `--color-graph-group-1` … `-8` | The Map coloured by group (T72): the eight biggest groups, biggest first (blue, peach, teal, violet, green, pink, yellow, red; `-300` dark / `-600`/`-700` light). Other groups use `--color-graph-missing` |
| `--color-callout-note` / `-tip` / `-important` / `-warning` / `-caution` (+ `-bg`) | Note callout cards (T82, `> [!KIND]`): accent for the edge, icon and label; `-bg` is the card tint (blue, green, violet, orange, red; `-400`/`-300` dark, `-600` light) |
| `--color-diff-*` | Diff add / del / hunk |
| `--color-terminal-*` | xterm theme (read at runtime, re-read when the theme changes): bg, fg, cursor, selection, scrollbar (+ `-hover`), find matches `-match` / `-match-active` (opaque `#RRGGBB`, xterm decorations need it; amber). On light, xterm's `minimumContrastRatio` is 4.5 so CLI colors picked for a dark background stay readable |

### Session status — the core vocabulary

| Status | Token | Meaning | Source |
|---|---|---|---|
| working | `--color-status-working` (pulses; half-filled disc when motion is off) | Agent is running | OSC 7501 `working`; Claude hooks; output activity for programs that don't report |
| waiting | `--color-status-waiting` (halo) | Needs you: permission or question | OSC 7501 `blocked`; Claude hook `PermissionRequest` / `Notification` |
| done | `--color-status-done` (disc with a check) | Finished, not yet viewed | OSC 7501 `done`; Claude hook `Stop` |
| done (estimated) | `--color-status-done-estimated` (`data-estimated`, dimmed check) | Probably finished: guessed from output going quiet | output activity (codex/shell that don't report) |
| error | `--color-status-error` (rounded square with `!`) | Failed: API error (rate limit, auth, billing, server) or non-zero exit; the reason is the dot's label | OSC 7501 `error`; Claude hook `StopFailure`; pty exit code |
| stopped | `--color-status-stopped` (ring) | You interrupted it (Esc / Ctrl+C) or it exited normally | keys typed; `SessionEnd`; exit 0 / 130 |
| idle | `--color-status-idle` | Nothing happening / seen | default |
| live | `--color-status-done` (plain disc) | A process that is up — run slot only (T60), not a session status | run started, not exited |

Every status also has a shape, so it reads without telling blue, green and red apart: pulse, halo, check, `!` square, ring, plain disc. Endless loops (the working pulse, the waiting halo, a live node in the graph) step with `--motion-ease-loop` (`steps(4)`): a smooth loop has the GPU composite every frame while a session works, about four times the cost (measured with 15 sessions: GPU 2.6 % → 0.6 %). With motion off (reduced motion, power saver) working can't pulse, so it shows a half-filled disc instead. The check and `!` are cut out with an alpha mask (the background shows through, so both themes work) and stay legible at `--size-dot-sm`. `preview.html` shows every status at both sizes, in colour and greyscale, with a Motion off toggle.

A project row shows its most urgent session: `waiting > error > working > done > stopped > idle`.

## Type

- UI: system font (SF Pro + Apple SD Gothic Neo). Mono: JetBrains Mono (bundled), D2Coding fallback.
- `--font-size-caption` 11 (meta, labels) · `-label` 12 (tabs, buttons) · `-body` 13 (body, terminal) · `-title` 15 · `-heading-1/2/3` 20 / 17 / 15 (note editor headings, T67).
- Note document (T82, the live preview read as a page): `--font-size-doc-body` 15 (`--line-height-doc` 1.6 → 24) · `-doc-code` 13 (`--line-height-code` 1.55) · `-doc-title` 28 (the first H1, or the name) · `-doc-h1/h2/h3/h4` 24 / 20 / 17 / 15 (`--line-height-heading` 1.3, letter-spacing -0.01em, title -0.02em).
- Section label: 11 / 600 / uppercase / 0.06em / `--color-text-tertiary`.

## Spacing & radius (by role)

`--space-inline-xs|sm` 4|8 (items in a row) · `--space-inset-sm|md` 8|12 (padding) · `--space-stack-md|lg` 16|24 (groups/sections) · `--space-stack-xl` 32 (around a document: the note editor's text, T82).
`--radius-badge` 4 · `--radius-control` 6 · `--radius-card` 8 (cards on a board) · `--radius-container` 12 (panels, dialogs, menus).

**Focus:** one ring, `:focus-visible` only (2px `--color-border-focus`, 1px offset). A control with its own focus mark
(an inset ring on a list, the resize line, a graph bubble) sets `outline: none` so it never shows two. Focus the app
places on open (first run's Start) uses `focus({ focusVisible: false })`: no ring until the keyboard moves it.

## Layout — one grid, aligned edges

```
 x=0        x=20                 x=248
 ┌──────────┬────────────────────┬─────────────────────────────────────────────┬──────────────┐  y=0
 │ ● ● ●    (traffic lights)     │ [● Claude 공용 ×] [● Codex ×] +   [공용|개인] │ panel head   │
 ├─────────────────────────────── ┼──────────── one line at y=40 ───────────────┼──────────────┤  y=40  (--size-titlebar = --size-tabbar)
 │   WORK               (label 16)│ ● Claude · data-bahn  (pane head 28)        │              │
 │   ● data-bahn   2   (row 32)   │ ❯ terminal text starts at x = pane + 12     │  panel 416   │
 │   PERSONAL                     │                                             │              │
 │   ● SALT        1              │                                             │              │
 ├────────────────────────────────┤                                             │              │
 │ settings          English      │                                             │              │
 └────────────────────────────────┴─────────────────────────────────────────────┴──────────────┘
   sidebar 248 · content edge x=20 (inset 8 + 12): labels, dots and footer text all start here
```

| Token | px | |
|---|---|---|
| `--size-titlebar` = `--size-tabbar` | 40 | One horizontal line across sidebar, tabs, panel |
| `--size-window-controls` | 0 / 140 | Room for the OS caption buttons at the top-right: 0 on macOS, 140 under `:root[data-platform='win32']` (the last column's tab bar / panel head pads by it) |
| `--size-traffic-lights` | 80 / 0 | Room for the macOS traffic lights at the left of a bare title band (`.c-titlebar`); 0 on Windows |
| `--size-row` | 32 | Sidebar rows; tabs are 32 tall too (40 − 8 top offset) |
| `--size-control` | 28 | Buttons, segmented control |
| `--size-pane-head` | 28 | Split pane header |
| `--size-focus-line` | 2 | Accent line under the focused pane's header (the only focus mark on a pane) |
| `--size-split-handle` | 8 | Grab area of a split divider, centred on the 1px hairline |
| `--size-badge` / `--size-dot` | 16 / 8 | |
| `--size-hit` | 24 | Smallest click target of a glyph-only control (tab ×, pane ⤢ ×, spec detail ×) |
| `--size-choice` | 320 | A choice popover (`ChoiceMenu`) |
| `--size-ext-icon` | 16 | An extension's own picture (`icon` in its manifest) on its chip and panel name |
| `--size-meter` | 4 | Bar of a meter (usage gauge) |
| `--size-underline-offset` | 4 | Gap between text and a decorative underline (a folder note's name in the explorer tree) |
| `--size-ring` | 12 | Ring meter in a tab (context gauge) |
| `--size-sidebar` / `--size-panel` | 248 / 416 | |
| `--size-panel-wide` | 720 | Changes panel in side-by-side mode (capped at half the window) |
| `--size-panel-min` / `--size-stage-min` | 288 / 480 | Narrowest a side panel gets / width the terminal column keeps; panels shrink first (T49) |
| `--size-pick-list` | 224 | A pick list's height before it scrolls (seven rows; remote folders, T56) |
| `--size-diff-gutter` / `--size-diff-comment` | 40 / 384 | One line-number column in a diff / a line-comment box |
| `--size-dialog` / `--size-dialog-wide` | 440 / 560 | Dialog width / with a checklist (first run) |
| `--size-palette` / `--size-palette-list` | 560 / 352 | Command palette width / list height before it scrolls (11 rows) |
| `--size-find-input` | 200 | Query field of a terminal's find bar (T40) |
| `--size-range` | 96 | Range slider (Designer compare opacity, T62) |
| `--size-modal` / `--size-modal-height` / `--size-modal-aside` | 760 / 520 / 240 | List + detail modal (guide, release notes) / its list column |
| `--size-modal-wide` / `--size-modal-wide-height` / `--size-modal-wide-aside` | 960 / 640 / 320 | `.c-modal--wide` (session history: longer rows, a transcript) / its list column |
| `--size-editor-measure` / `--size-editor-side` | 720 / 240 | Note editor (T67): longest text line in full window / outline + links column |
| `--size-doc-check` | 16 | Note document (T82): a to-do checkbox, a callout icon |
| `--size-explorer` / `--size-tree-row` / `--size-tree-indent` | 256 / 24 / 12 | Note explorer (T83): the file tree column / one tree row (dense, the list is virtualized) / indent per folder level |
| `--size-card-list` | 224 | Graph card: suggested links before they scroll (T68) |
| `--size-board-column` / `--size-code-input` | 256 / 224 | A board view's column / the height of settings edited as text (T69) |
| `--size-spec-detail` | 400 | The spec board's detail beside the columns (at most half the panel) |
| `--size-focus-row` / `--size-focus-center` / `--size-focus-gap` | 40 / 208 / 48 | Graph focus view (T72): one item (label + meta line) / the centre card / room for links between two columns |
| `--size-bubble-min` / `--size-bubble-max` | 24 / 64 | Graph Map groups (T73): bubble radius of the smallest / biggest group (by √members) |
| `--size-bar-field` | 224 | A search field sharing a panel bar (T76): it takes the room left beside the buttons, a row of its own only below this |
| `--size-props-key` / `--size-ntable-title` / `--size-ntable-col` | 128 / 288 / 160 | Properties panel key column / table view title column / a property column's least width (T78) |

## Components (`components.css`)

| Class | What |
|---|---|
| `.c-dot[data-status]` | Status dot |
| `.c-btn` `--primary` `--ghost` `--icon`, `__badge` | Buttons; `__badge` = a small accent dot on an icon button's corner for "something new" (AI trends: a newer CLI). Not a status dot |
| `.c-segment`, `__item[aria-checked]` | Segmented control (account switch) |
| `.c-range` | Native slider in the accent colour (Designer compare opacity) |
| `.c-kbd` | Shortcut hint |
| `.c-elapsed` | How long a session has waited ("12m", mono, waiting color) on a tab or project row |
| `.c-reason` | What a waiting session waits on ("Bash: npm install"), one mono caption line under its project row (aligned with the name); a button that shows the session. `data-risk` = possibly destructive: error color + `.c-risk` |
| `.c-queue`, `__lead` `__text` `__title` `__meta` | A sidebar queue entry (review queue, T58): dot, title and a mono caption meta line, both ellipsised; same edges as `.c-row`; a button |
| `.c-risk` | Warning glyph (⚠) in the error color for a possibly destructive command — on the reason line and the tab |
| `.c-graph`, `__node[data-mark]` `__box` `__label` `__detail` `__mark` `__edge` `__column` | Static SVG node graph (repo skeleton, T64; the knowledge graph uses the same look): boxes placed by the caller, curved edges. Tone-filled boxes with no outline; colour only where something changes: add = green tint + filled dot, change = blue tint + ring dot, unfit = dashed outline + struck label. When any box is marked (`.c-graph[data-marked]`), unmarked labels step back to secondary. `data-dim` / `data-highlight` for a hovered step. No animation loop |
| `.c-editor`, `__main` `__host` `__side` `__section` `__section-title` `__item` (`--level`) `__empty` `__banner[data-tone]` `__compare` | Note editor (T67): CodeMirror host + outline / links column; a banner across the top (warn = waiting-colour edge). CodeMirror's `.cm-*` and the live-preview marks `.cm-md-*` (headings, emphasis, code, links, `[[links]]`, checkboxes, quotes / callouts, rules, frontmatter, rendered tables) are styled under `.c-editor` with tokens only. **Document look (T82)**, its own block at the end of the section: a centred column (`--space-stack-xl` padding, `--space-stack-md` under 560px via the `note` container), header `.cm-md-dochead` (`__doctitle` when there's no H1, `__docmeta` folder · edited), `.cm-md-title` (first H1), bullets `.cm-md-bullet[data-depth]`, drawn checkboxes, callout cards `.cm-md-callout[data-callout]` `-start`/`-end` + `.cm-md-callout-kind`/`-icon`, quotes `-start`/`-end`, code cards `.cm-md-codeblock` `-start`/`-end`/`-close` with `.cm-md-codehead` (language + copy), table cards (header row, zebra, sideways scroll), wikilink pills. Reading mode adds `.cm-reading` (and `.cm-md-blank`: half-height blank lines) |
| `.c-review__counts` `__add` `__del` `__meta` `__confirm` | Note review bar (T80): `+12 −3 lines` in the diff colours, a quiet time, the question before a hunk revert (inside an `EditorBanner` / `DiffView` hunk actions) |
| `.c-noteid[data-state]` (defined · duplicate · unknown · loose), `.c-noteid-tip` `__title` `__meta` `__warn` `__link` `__status`, `.c-noteid-row` `__main` `__actions`, `.c-noteid-text` `__detail`, `.c-noteid-note[data-tone]` `__text` `__actions` | Requirement IDs (T79): an ID in the note text gets a quiet underline (unknown = dashed, duplicate = wavy waiting colour, loose = dotted) and a hover card; side-column rows for "Referenced in" and unlinked mentions with Link |
| `.c-suggest`, `__item` `__line[data-line=dotted|dashed]` `__text` `__label` `__why` `__actions` `__proposal[data-tone=warn]` | Link suggestions (T68): one suggested connection per row (line sample, other end, why, ✓ / [[ / ×), a proposal or warning line on top (accent / waiting-colour edge). `GraphCard` takes `children` as a scrolling `__card-body` and `close` as a pinned top-right `__card-close` (actions wrap, the close never gets clipped); `GraphHint` (`.c-kgraph__hint`) is the dismissable how-to line in the same spot |
| `.c-kfocus`, `__plane` `__links` `__link[data-line][data-state=hot|dim]` `__node[data-align=start|end|center][data-depth][data-state]` `__text` `__label` `__meta` `__head` `__more` | Graph focus view (T72): `FocusStage` (scrolling plane, SVG links underneath), `FocusNode` (dot on the column edge + one-line label and meta; `end` = dot right, text right-aligned for left columns; `center` = the bordered card), `FocusHead`, `FocusMore`. The caller places every box (`x`, `y`, `width`); moves animate with `--motion-medium`. Roving tabindex: only `current` is tabbable. `data-live=<status>`: a session open in a tab, its dot ringed in `--color-status-*` (working pulses) |
| `.c-kgroups`, `__svg` `__link[data-lit|data-dim]` `__link-count` `__bubble[data-group=1–8][data-dim][data-selected]` `__disc` `__count` `__label` `__detail` `__hits` `__hint` | Graph Map groups (T73): `GraphGroups` — one bubble per group (placed and sized by the caller, `--size-bubble-min/max`), lines as thick as the links between groups, the lit ones show their count. A bubble is a button: click / Enter opens it, ⌘ / Shift picks it (`data-selected`). `hint`: one quiet line bottom-left |
| `.c-kweek`, `__day` `__day-title` `__day-count` `__list` `__item` `__main` `__text` `__label` `__detail` `__live` `__time` `__side` `__burst` `__chevron` `__nest` | Graph "This week" (T74): `WeekList` fills the stage and scrolls, `WeekDay` (sticky heading + count), `WeekItem` (swatch, name, a meta line, time; the row opens it, `side` = a second action shown over the time on hover), `WeekBurst` (many changes in one minute folded into one row; `aria-expanded`, its items nested under it) |
| `.c-kgraph__swatch[data-group=1…8]` | A Map group's colour (`--color-graph-group-<n>`, T72); `GraphLegend` swatches take `group` |
| `.c-kgraph__trail`, `__lens`, `__results` / `__result`, `__foot` (`__foot-line` `__foot-title` `__foot-detail` `__foot-actions` `__foot-body`) | Around the graph stage (T72): `GraphTrail` (Back + crumbs, last one is the centre), `GraphLens` (question chip with a count; pressed = lit, none = disabled), `GraphResults` / `GraphResult` (search results over the stage; picked on mousedown so the field keeps focus), `GraphFoot` (the centre's one-line card under the stage, an expandable body above it) |
| `.c-steps`, `__item[data-off]` `__check` `__title` `__meta` | A plan to tick (T64): checkbox · title + badges / mono files line; unticked steps fade |
| `.c-badge--verdict-apply` `--verdict-partial` `--verdict-skip` | A proposal's verdict (done / waiting / tertiary) |
| `.c-badge` `--claude` `--codex` `--shell` `--account-shared` `--account-personal` `--risk` | Tags in the UI font, caption size, weight 500, sentence case (T85: no uppercase), on `--color-bg-hover` (`--risk`: a changed file worth a second look, waiting colour — T57). An account badge appears on a tab or pane head only when it isn't the project's own account |
| `.c-badge--host`, `.c-badge__conn[data-conn=connecting\|connected\|reconnecting\|lost]` | Remote host alias (not uppercased) with a connection dot: idle grey / green / orange pulsing / red (T29) |
| `.c-term-overlay__banner` `__banner-text` `__banner-meta` | Bar across the top of a terminal that takes clicks, red edge: connection lost + countdown + an action (T29) |
| `.c-term-find` `__input` `__count[data-empty]` | Find bar at the top-right of a terminal that takes clicks: query · count (red when nothing matches) · case toggle (`aria-pressed`) · previous · next · close; its disabled buttons go tertiary (T40) |
| `.c-term-overlay__chips` `__chips-group` `__chips-label` `__chips-close` | Bar across the top of a terminal that takes clicks (the CLI input stays uncovered): labelled groups of prompt chips + close (Figma link pasted, T34) |
| `.c-titlebar` `__title` `__actions` | Bare title band, tab-bar height, draggable, traffic-light room on the left: lead + truncating title + actions (full window, T37) |
| `.c-label` | Section label |
| `.c-sidebar` `__drag` `__body` `__group` `__add` `__foot` `__lang`, `[data-drop-folder]` | Sidebar (`__drag` = the top band, controls in it stay clickable; `__add` = the "+ Add project" text row under the list; `[data-drop-folder]` = a Finder folder is dragged over it) |
| `.c-meter[data-tone=warn\|danger][data-unknown]` `__head` `__value` `__track` `__fill` `__caption` | A share of a limit: label · value, 4px bar (grey → orange ≥ 75% → red ≥ 90%), caption; unknown limit = outlined empty bar (T30). The value is "—" when nothing is known yet (no percent, no limit, no tokens), never a grey "0" (T85) |
| `.c-usage` `__head` `__est` `__account` `__bars` | Usage band above the sidebar footer: one block per account, two meters side by side (T30) |
| `.c-ring[data-tone=warn\|danger]` `__svg` `__track` `__fill` `__value` | 12px circular meter that fits in a tab, value text optional; grey → orange → red (context gauge, T31) |
| `.c-row[aria-current]` `__name` `__meta` | Project row |
| `.c-row[data-drop=before\|after]` `[data-dragging]`, `.c-sidebar__group[data-drop]`, `.c-sidebar__empty` | Drag to reorder: landing line, dimmed dragged row, empty group as a drop target |
| `.c-toolbar` | The title band above the tabs: the main column's controls (account, panels) at the right, drag region; the tabs below get the whole width. `Toolbar`, always drawn (empty too) |
| `.c-board--fill` | A board whose columns share the width (the spec board's three statuses) instead of scrolling sideways. `Board fill`. No boxes in boxes (T85): columns have no border or fill (a title and gaps; a drop target gets an inset accent ring), cards are borderless on `--color-bg-raised`, `--radius-card`; hover, open (`aria-pressed`) and picked are inset 1px rings |
| `.c-choice` | A trigger and, while open, a popover of a few choices (`__menu`, `__item` = `__title` + `__desc`); ↑/↓, Enter, Esc, click outside closes; focus to the first choice and back. `ChoiceMenu` |
| `.c-spec-card` | A spec on the spec board: ID · project · docs, title, ticked boxes (`__bar`, `[data-complete]`), the next open task (`__next`, one mono line), its pipeline order (`__order`, `[data-picked]`, ⌘/⇧-click → `onPick`), a "Figma" chip when it has a design (`__figma`, opens the link instead of the card), last session (`Dot`), evidence badges, the flag (`[data-tone]` error / waiting / idle). A button, draggable, `aria-pressed` when its detail is open. `SpecCard` |
| `.c-spec-attention` / `.c-spec-flag` | "Needs a look" above the board: flagged specs, most urgent first, reason coloured by tone. `SpecAttention`, `SpecFlagItem` |
| `.c-spec-detail` | A spec's detail beside the board (`--size-spec-detail`, at most half): head, scrolling body, actions at the foot. Inside: `.c-spec-alert` (flag · why · fix), `.c-spec-stages` (spec → tasks → built → report → done), `.c-spec-section`, `.c-spec-row` (a session), `.c-spec-list` (`[data-mono]` for files), `.c-spec-muted`, `.c-spec-actions`. `SpecDetail`, `SpecAlert`, `SpecStages`, `SpecSection`, `SpecRow`, `SpecList`, `SpecMuted`, `SpecActions`; `SpecBoardLayout` holds board and detail (`[data-narrow]`: the detail covers the board), `SpecNotice` holds a one-line notice (moved · Undo) |
| `.c-spec-groups` / `.c-spec-group` | The list layout: statuses stacked, each a header that folds it (`aria-expanded`) and its cards; cards there are `[data-compact]` (tighter, the bar without words, no badges). `SpecListLayout`, `SpecGroup`, `SpecCard compact` |
| `.c-tabbar` `__add`, `.c-tab[aria-selected]` `__title` `__branch` `__close` | Tabs (`__branch` = worktree branch, mono, truncates first) |
| `.c-split`, `.c-pane[data-focused]` `__head` `__term` | Split view |
| `.c-split--free`, `.c-split__drop`, `.c-pane__title` `__close` | Split view in the app: absolutely placed panes, drop indicator (glides between zones), pane head title + close |
| `.c-split__divider[data-dir][data-active]`, `.c-split[data-resizing]`, `.c-pane__zoom[aria-pressed]` | Draggable divider (accent line on hover/drag), resize cursor over the stage while dragging, zoom toggle in the pane head |
| `.c-panel` `__head` `__body` `__actions` `__section` `__note` `__bar` `__bar-end`, `.c-panel--wide` | Right panel (slides in; head is a drag region like the tab bar); `__bar` = a wrapping band of controls under the head; `--wide` for side-by-side diffs (≤ half the window); a dragged width comes in as `--panel-width`, `[data-pinned]` = the panel resized last keeps its width while the others give way; `__tools` + `__more`: a head with many tools folds them into one ⋯ menu under 640px (container query `panelhead`, raw length) so the title and full / close stay |
| `.c-resize[data-edge][data-active]` | Draggable panel edge (T49): grab area over the panel's hairline, accent on hover/focus/drag, ←/→ when focused, double-click resets |
| `.c-preview` `__body` `__stage` | Preview panel (T33, on `.c-panel--wide`): the stage is where main lays the native page view; its own content (empty state, load error) shows only while that view is hidden |
| `.c-diff` `__line--add/del/hunk/file/meta`, `__file[aria-current]`, `__num`, `__actions`, `__line[data-commentable][data-commented]`, `.c-diff--split` `__row` `__line--empty`, `__comment` `__comment-actions` | Diff (unified: as wide as its longest line; split: two wrapping halves). Line-number gutters, small actions on file/hunk lines, a marker on commentable/commented lines, a comment box under a line |
| `.c-change`, `__status[data-status]` `__path` `__dir` | Changed file row: colored git status letter, name, dimmed dir |
| `.c-btn--ghost[aria-pressed]` | Toggle button that's on |
| `.c-btn--labelled` `__glyph` `__label` | Glyph + text label (toolbar Changes / Preview, preview DevTools). The label folds away and the button turns square when the toolbar is under 640px or the preview bar under 400px (container queries `tabbar` / `panelbar`; raw lengths because custom properties can't be used in a container query) |
| `.c-empty` `__title` `__path` `__actions` | Empty state |
| `.c-dialog` `__title` `__body` `__actions` `__check` `__code` `__form` | Modal dialog (native `<dialog>`, rises in), on `--color-bg-raised` with the floating shadow, like `.c-palette`, `.c-modal` and the menus |
| `.c-palette` `__input` `__list` `__item[aria-selected]` `__leading` `__label` `__mark` `__hint` `__empty` `__foot` | Command palette (native `<dialog>` near the top, rises in): input as tall as the title bar, 32px rows, matched letters bold |
| `.c-dialog--wide` | Wider dialog for a checklist |
| `.c-modal` `__head` `__title` `__subtitle` `__body` `__aside` `__search` `__list` `__item[aria-selected]` `__item-label` `__empty` `__main` `__heading` `__text` `__keys` `__foot` | Large list + detail modal (native `<dialog>`, rises in): head and search as tall as the title bar, searchable list on the left, detail on the right (guide; shared with release notes and trends) |
| `.c-modal--wide`, `__tools` `__group-label` `__item-meta` `__actions` `__note` (`--warn`) `__bullets` | Wide modal (session history); a filter row under the search, a folder label over a group of rows, a caption at a row's end (time), the detail's buttons, a caption line (orange = something will be lost), a short bulleted list (a release's "Added" lines, T35) |
| `.c-meta` `__label` `__value` (`--mono`) | Label · value rows (folder, branch, id) |
| `.c-commands`, `.c-command[data-state=ok\|error\|interrupted\|pending]` `__state` `__text` `__time` | Commands an agent ran (T59): how it ended by shape and colour (✓ ✕ ■ …), the command on one mono ellipsised line, marks, time |
| `.c-runs`, `.c-runs__item[aria-current]` `__name` `__state` | Run slot commands (T60): one row each with its dot (`live` / ring / `!` / idle), mono name, state; the current one is highlighted. `.c-run` (panel), `__state`, `__reason`, `__log` lay out the panel |
| `.c-ext` `__pick` `__name` `__stage` `__review` `__text[--muted]` `__actions` | Extensions panel (T71): picker bar, then the stage main lays the extension's sandboxed native view over, or the permission review (a `.c-meta` list + Enable) before it's enabled; while floating, `__review` holds the window's transparency Range (full width) and toggles |
| `.c-ext-chips` | Sidebar band above the footer (T71): labelled ghost buttons with the text extensions set (`chip.set`); glyphs (or the extension's `icon`, `.c-ext-icon`, pixelated) on the 20px content edge |
| `.c-transcript` `__message[data-role]` `__role` `__text` | Read-only conversation: who, then the text as written (wrapped); the user's messages in primary text |
| `.c-media` `__frame` `__placeholder` | 16:10 frame for a screenshot or a short loop; placeholder while there is none |
| `.c-shortcuts` `__group` `__row` `__label` `__keys` | Shortcut sheet: grouped rows, label left, keys right |
| `.c-pick` `__head` `__path` `__list` `__item` `__label` `__empty` | Pick list inside a dialog: mono path head with buttons, then rows to click (remote folder picker, T56) |
| `.c-checklist` `__item` `__lead` `__main` `__title` `__meta` `__actions` `__detail` `__command` | Bordered list of checks: dot on the title line · title (+ badge) / mono meta · buttons, then a full-width detail (install command with Copy, drop zone) |
| `.c-dropzone[data-over]` | Dashed drop area; accent border + selected background while dragging over |
| `.c-field` `__label` `__hint`, `.c-input` (`--multiline`, `--inline`), `.c-select` `__control` | Form field: label, text input / select (focus = blue border), monospace hint (`data-tone="warning"` = waiting orange). `--inline` edits a title in place inside a line (tab rename, T43): the line's font, no fixed height |
| `.c-field__row`, `.c-field-grid` | A control with a button beside it (path + "Change…"); two short fields side by side |
| `.c-props` `__head` `__toggle` `__count` `__actions` `__list` `__row` `__key` `__value` `__input` `__remove` `__chips` `__chip` `__raw` | A note's properties above its text (T78): a folding head, then key · value · remove rows; list values as chips; raw values in mono |
| `.c-ntable` `__frame` `__bar` `__chips` `__chip[aria-pressed]` `__head` `__th[aria-sort]` `__sort` `__row` `__group` `__cell[data-editable\|data-editing]` `__open` `__input` `__empty` | Table view (T78): a virtualized grid, one `--size-row` per row; sticky sortable header, title column then property columns; filter / status chips above |
| `.c-explorer` `__head` `__filter` `__note[data-tone]`, `.c-editor__explorer` | Note explorer column left of the editor (T83): source + sort + buttons, a filter field, a status line (warn = an error), then the tree |
| `.c-tree` `__spacer` `__section` `__row` (`--level`, `aria-selected` `aria-expanded` `data-current` `data-cursor` `data-drop` `data-dragging` `data-kind` `data-folder-note` `data-virtual` `data-sticky`) `__twisty` `__icon` `__name` (`mark` = filter match) `__count` `__dot[data-tone=done\|active\|other\|changed]` `__actions` `__action` `__input[aria-invalid]` `__ghost` `__mark` `__sticky` | A virtualized file tree: fixed `--size-tree-row` rows placed absolutely, folders with a note count, notes with a status / "just changed" dot, hover buttons, a name typed in place, the label following a drag; the drop folder gets an accent outline. `__mark` + `data-folder-note`: the folder opens its own note from its name (the chevron toggles); `data-virtual`: a group of the by-status view; `__sticky` (height 0, `position: sticky`) holds copies of the folder rows the first row in view sits in |

## React components (`design-system/react/`)

Import from `@design-system/react`. App code uses these instead of writing `.c-*` class names; layout-only blocks
(sidebar, tab bar, split/pane, panel, diff) still use their classes inside their widget. The folder must not import
from `src/` (ESLint enforces it). New primitive → add the class to `components.css`, the component here, and a row below.

| Component | Renders |
|---|---|
| `Button` `variant="primary\|ghost"` `icon` `glyph?` `label?` `ref?` | `.c-btn` (`label` → `.c-btn--labelled`) |
| `Dot` `status` `estimated?` `label?` | `.c-dot` |
| `Badge` `tone` | `.c-badge--<tone>` |
| `HostBadge` `host` `conn?` `label?` | `.c-badge--host` (+ `.c-badge__conn`) |
| `Kbd`, `Label` | `.c-kbd`, `.c-label` |
| `Elapsed` `title?` | `.c-elapsed` |
| `Reason` `text` `risk?` `riskLabel?` `onClick?` | `.c-reason` |
| `QueueItem` `leading?` `title` `meta?` `tooltip?` `onClick?` | `.c-queue` |
| `RiskMark` `label` | `.c-risk` |
| `Meter` `label` `value` `fraction` (null = unknown) `tone?` `caption?` `title?` | `.c-meter` |
| `Ring` `fraction` `label` `valueText` `showValue?` `tone?` `title?` | `.c-ring` |
| `Segment` `options` `value` `onChange` | `.c-segment` |
| `Range` `label` `value` `onChange` | `.c-range` |
| `ResizeHandle` `onChange` `onReset` `edge` `label` | `.c-resize` (measures its parent: start width, `min-width`, room its flexible siblings can give) |
| `EmptyState` `title` `path` `actions` | `.c-empty` |
| `Dialog` `open` `title` `onClose` `actions` `wide`, `DialogCheck`, `DialogCode`, `DialogForm` `id` `onSubmit`, `DialogGroup` `ref?` `title?` | `.c-dialog` (`DialogGroup` = `.c-dialog__group`, fields kept together and scrolled to; with `title` a boxed section `[data-section]` + `__group-title`) |
| `PickList` `label` `path` `actions` `empty`, `PickItem` `onClick` `trailing` | `.c-pick` |
| `Checklist` `label`, `ChecklistItem` `leading` `title` `tag` `meta` `actions`, `ChecklistCommand` `command` `action` | `.c-checklist` |
| `Dropzone` `over` (+ div props) | `.c-dropzone` |
| `TermOverlay` (+ div props, `ref`), `TermJump` (Button props), `TermNote` `bar?`, `TermHint` `box` `label?` `typed?` | `.c-term-overlay`, `.c-term-overlay__jump`, `.c-term-overlay__note(--bar)`, `.c-term-hint` (helpers over a terminal, T28) |
| `TermBanner` `meta?` `action?` | `.c-term-overlay__banner` (connection lost, T29) |
| `TitleBar` `lead?` `actions?` (+ div props) | `.c-titlebar` (full window, T37) |
| `TermChips` `label` `closeLabel` `onClose`, `TermChipGroup` `label` | `.c-term-overlay__chips`, `.c-term-overlay__chips-group` (prompt chips, T34) |
| `TermFind` `label` `query` `onQuery` `onKeyDown?` `inputRef?` `placeholder?` `count?` `empty?` `caseSensitive` `onToggleCase` `onPrev` `onNext` `onClose` `labels` | `.c-term-find` (find in terminal, T40) |
| `Field` `label` `hint` `warning`, `FieldRow`, `FieldGrid`, `Input`, `InlineInput`, `Textarea`, `Select` `options` `onChange(value)` | `.c-field`, `.c-field__row`, `.c-field-grid`, `.c-input`, `.c-input--inline`, `.c-input--multiline`, `.c-select` |
| `ChangeRow` `status` `path` `badge?` | `.c-change` |
| `Palette` `open` `onClose` `label` `query` `onQueryChange` `listId` `activeId`, `PaletteList`, `PaletteItem` `selected` `label` `marks` `leading` `hint` `kbd`, `PaletteEmpty` | `.c-palette` (combobox + listbox) |
| `Modal` `open` `title` `subtitle?` `onClose` `closeLabel` `aside` `footer` `wide`, `ModalSearch` (focused on open), `ModalList` `id` `label`, `ModalItem` `selected` `label` `meta` `trailing` `onSelect`, `ModalEmpty`, `ModalDetail` `heading` `text` `keys`, `ModalGroup` `label` `hint`, `ModalTools`, `ModalActions` `onSubmit?`, `ModalNote` `warn`, `ModalBullets` `items` | `.c-modal` |
| `MetaList`, `MetaRow` `label` `mono` | `.c-meta` |
| `Transcript` `label`, `TranscriptMessage` `role` `label` | `.c-transcript` |
| `CommandList` `label`, `CommandRow` `state` `stateLabel` `command` `time?` `marks?` | `.c-commands`, `.c-command` |
| `RunList` `label`, `RunItem` `name` `status` `state` `current` `title?` `onClick` | `.c-runs`, `.c-runs__item` |
| `Graph` `width` `height` `label` `nodes` `edges` `columns?` | `.c-graph` |
| `NoteEditor` `hostRef` `top?` `side?` `explorer?` `placeholder?`, `EditorBanner` `tone?` `actions?`, `EditorCompare`, `EditorSection` `title` `empty?`, `EditorItem` `label` `detail?` `level?` `onClick` | `.c-editor` |
| `Explorer` `label` `head` `filter?` `note?`, `Tree` `label` `height` `scrollRef?` `onScroll?` `onKeyDown?` `onContextMenu?` `sticky?`, `TreeSection` `top`, `TreeRow` `top` `level` `kind` `name` `rel` `matches?` `open?` `selected?` `current?` `cursor?` `drop?` `dragging?` `count?` `dot?` `actions?` `editor?` `onToggle?` `folderNote?` `virtual?` `sticky?`, `TreeAction` `label` `onClick`, `TreeInput` `value` `label` `invalid?` `onChange` `onSubmit` `onCancel`, `TreeGhost` `x` `y` | `.c-explorer`, `.c-tree` |
| `ReviewCounts` `added` `removed` `unit?`, `ReviewMeta`, `ReviewConfirm` `actions` | `.c-review` |
| `NoteIdRow` `actions?`, `NoteIdText` `label` `detail?` `title?`, `NoteIdNote` `tone?` `actions?` | `.c-noteid-*` |
| `StepList` `label`, `StepItem` `checked` `onToggle` `title` `checkLabel?` `tags?` `meta?` `onHover?` | `.c-steps` |
| `Media` `src` `kind` `poster` `alt` `still` `placeholder` | `.c-media` (video → poster under reduced motion or `still`) |
| `ShortcutSheet` `groups` | `.c-shortcuts` |
| `PropPanel` `title` `count?` `open` `onToggle` `actions?`, `PropRow` `name` `onRemove?` `removeLabel?`, `PropChips`, `PropChip` `label` `onRemove?`, `PropInput`, `PropRaw` | `.c-props` |
| `DataGrid` `label` `columns` `count` `renderRow(i)` `rowKey(i)` `empty?`, `GridRow`, `GridGroup` `title` `count`, `GridOpen` `label` `onOpen`, `GridCell` `text` `muted?` `onEdit?` `editing?` `editor?`, `GridInput`, `GridBar`, `GridChips` `label`, `GridChip` `label` `count?` `pressed` `onClick`, `GridFrame` | `.c-ntable` (only the rows on screen are rendered) |

## Copy

Korean and English (`src/shared/i18n.ts`). Short and literal; buttons say what happens:
"Claude 열기 / Open Claude". Notifications: `<project>` · `Claude · 작업 완료 / Done`, `입력 필요 / Needs input`.
