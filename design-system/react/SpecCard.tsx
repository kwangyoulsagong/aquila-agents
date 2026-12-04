import {
  useEffect,
  useRef,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Dot, type DotStatus } from './Dot';

/** How loud a spec flag is: a contradiction · something to finish · a reminder. */
export type SpecTone = 'error' | 'waiting' | 'idle';

function FlagGlyph() {
  return (
    <svg className="c-spec-glyph" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 1.5 11 10.5H1z" />
      <path d="M6 5v2.5" />
    </svg>
  );
}

/**
 * `.c-spec-card` — one spec on the spec board: ID · project · documents, title, ticked boxes, the last session,
 * evidence badges and the reason it needs a look. A button (opens its detail), draggable between columns.
 */
export function SpecCard({
  specId,
  project,
  docs,
  title,
  progress,
  next,
  session,
  badges = [],
  flag,
  selected,
  moving,
  compact,
  cardKey,
  pipeline,
  figma,
  onOpen,
  onPick,
  onContextMenu,
  onDragStart,
  onDragEnd,
  onKeyDown,
}: {
  specId?: string;
  project?: string;
  /** "3 docs": notes with the same ID bundled into this card. */
  docs?: string;
  title: string;
  /** Ticked boxes: `fraction` 0–1 and the words beside the bar ("Agent ticked 7/9"). */
  progress?: { fraction: number; label: string; complete?: boolean };
  /** The next open task ("Next: T003 Login form"), one line. */
  next?: string;
  session?: { status: DotStatus; text: string };
  badges?: string[];
  flag?: { tone: SpecTone; text: string };
  selected?: boolean;
  moving?: boolean;
  /** A row of the list layout: tighter, no badges, the bar without its words. */
  compact?: boolean;
  /** `data-spec` on the button: focus goes back to it when its detail closes. */
  cardKey?: string;
  /** Its place in the pipeline being picked (1, 2, 3…): a number in its corner and an accent border. */
  pipeline?: number;
  /**
   * The spec has a design: a small "Figma" chip in the head that opens it. Not a button (the card is one): a click on
   * it opens the link instead of the card; the detail has the keyboard way.
   */
  figma?: { label: string; title: string; onOpen: () => void };
  onOpen: () => void;
  /** ⌘-click or ⇧-click: add it to the pipeline or take it out (instead of opening it). */
  onPick?: () => void;
  /** Right-click: the moves as a menu (a clickable alternative to dragging). */
  onContextMenu?: (e: MouseEvent<HTMLElement>) => void;
  onDragStart?: (e: DragEvent<HTMLElement>) => void;
  onDragEnd?: (e: DragEvent<HTMLElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
}) {
  return (
    <button
      type="button"
      className="c-spec-card"
      aria-pressed={selected}
      data-moving={moving || undefined}
      data-compact={compact || undefined}
      data-spec={cardKey}
      data-picked={pipeline ? true : undefined}
      onContextMenu={onContextMenu}
      title={compact && progress ? progress.label : undefined}
      draggable={!!onDragStart}
      onClick={(e) => (onPick && (e.metaKey || e.ctrlKey || e.shiftKey) ? onPick() : onOpen())}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onKeyDown={onKeyDown}
    >
      {(specId || project || docs || pipeline || figma) && (
        <span className="c-spec-card__head">
          {pipeline ? <span className="c-spec-card__order">{pipeline}</span> : null}
          {specId && <span className="c-spec-card__id">{specId}</span>}
          {project && <span className="c-spec-card__project">{project}</span>}
          {figma && (
            <span
              className="c-spec-card__figma"
              title={figma.title}
              onClick={(e) => {
                e.stopPropagation();
                figma.onOpen();
              }}
            >
              {figma.label}
            </span>
          )}
          {docs && <span className="c-spec-card__docs">{docs}</span>}
        </span>
      )}
      <span className="c-spec-card__title">{title}</span>
      {progress && (
        <span className="c-spec-card__progress">
          <span className="c-spec-card__bar" data-complete={progress.complete || undefined}>
            <span style={{ width: `${Math.round(Math.min(1, Math.max(0, progress.fraction)) * 100)}%` }} />
          </span>
          {progress.label}
        </span>
      )}
      {next && !compact && (
        <span className="c-spec-card__next" title={next}>
          {next}
        </span>
      )}
      {(session || badges.length > 0) && (
        <span className="c-spec-card__session">
          {session && (
            <>
              <Dot status={session.status} />
              <span className="c-spec-card__session-text">{session.text}</span>
            </>
          )}
          {badges.length > 0 && (
            <span className="c-spec-card__badges">
              {badges.map((b) => (
                <span key={b} className="c-spec-card__badge">
                  {b}
                </span>
              ))}
            </span>
          )}
        </span>
      )}
      {flag && (
        <span className="c-spec-card__flag" data-tone={flag.tone}>
          <FlagGlyph />
          {flag.text}
        </span>
      )}
    </button>
  );
}

/** `.c-spec-attention` — the row of flagged specs above the board ("Needs a look"), most urgent first. */
export function SpecAttention({
  title,
  count,
  note,
  actions,
  children,
}: {
  title: string;
  count: number;
  note?: ReactNode;
  /** At the head's right end (the board / list switch). */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="c-spec-attention" aria-label={title}>
      <div className="c-spec-attention__head">
        <span className="c-spec-attention__title">{title}</span>
        <span className="c-spec-attention__count">{count}</span>
        {note && <span className="c-spec-attention__note">{note}</span>}
        {actions && <span className="c-spec-attention__actions">{actions}</span>}
      </div>
      <div className="c-spec-attention__items">{children}</div>
    </section>
  );
}

/** `.c-spec-flag` — one flagged spec in the attention row: the reason, its ID, its title. */
export function SpecFlagItem({
  tone,
  reason,
  specId,
  title,
  onOpen,
}: {
  tone: SpecTone;
  reason: string;
  specId?: string;
  title: string;
  onOpen: () => void;
}) {
  return (
    <button type="button" className="c-spec-flag" data-tone={tone} onClick={onOpen}>
      <span className="c-spec-flag__reason">{reason}</span>
      {specId && <span className="c-spec-flag__id">{specId}</span>}
      <span className="c-spec-flag__title">{title}</span>
    </button>
  );
}

/** `.c-spec-detail` — a spec's detail beside the board: head (ID · place, title, ×), sections, actions at the foot. */
export function SpecDetail({
  label,
  onKeyDown,
  specId,
  place,
  title,
  closeLabel,
  onClose,
  footer,
  children,
}: {
  label: string;
  specId?: string;
  place?: string;
  title: string;
  closeLabel: string;
  onClose: () => void;
  footer?: ReactNode;
  /** Keys while focus is inside (Esc, previous / next spec). */
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  // Focus moves in when it opens (and to the next spec's): Esc and ↑ ↓ work at once.
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [specId, title]);
  return (
    <aside ref={ref} className="c-spec-detail" aria-label={label} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="c-spec-detail__head">
        <div className="c-spec-detail__meta">
          {specId && <span className="c-spec-card__id">{specId}</span>}
          {place && <span className="c-spec-detail__place">{place}</span>}
          <button
            type="button"
            className="c-spec-detail__close"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="c-spec-detail__title">{title}</div>
      </div>
      <div className="c-spec-detail__body">{children}</div>
      {footer && <div className="c-spec-detail__foot">{footer}</div>}
    </aside>
  );
}

/** `.c-spec-alert` — why a spec needs a look, what it means, and the fix (buttons). */
export function SpecAlert({
  tone,
  title,
  children,
  actions,
  plain,
}: {
  tone: SpecTone;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** A notice, not a warning: no warning glyph (the pipeline being picked). */
  plain?: boolean;
}) {
  return (
    <div className="c-spec-alert" data-tone={tone} role="status">
      <div className="c-spec-alert__title">
        {!plain && <FlagGlyph />}
        {title}
      </div>
      {children && <div className="c-spec-alert__text">{children}</div>}
      {actions && <div className="c-spec-alert__actions">{actions}</div>}
    </div>
  );
}

/** `.c-spec-stages` — spec → tasks → implemented → report → done, each with what proves it. */
export function SpecStages({
  label,
  stages,
}: {
  label: string;
  stages: { label: string; meta?: string; done: boolean }[];
}) {
  return (
    <ol className="c-spec-stages" aria-label={label}>
      {stages.map((s) => (
        <li key={s.label} className="c-spec-stages__item" data-done={s.done || undefined}>
          <span className="c-spec-stages__bar" />
          <span className="c-spec-stages__label">{s.label}</span>
          {s.meta && <span className="c-spec-stages__meta">{s.meta}</span>}
        </li>
      ))}
    </ol>
  );
}

/** `.c-spec-section` — a titled block of the detail. */
export function SpecSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="c-spec-section" aria-label={label}>
      <div className="c-spec-section__label">{label}</div>
      {children}
    </section>
  );
}

/** `.c-spec-row` — a session (or document) in the detail: dot · title · meta · one action. */
export function SpecRow({
  status,
  title,
  meta,
  action,
}: {
  status?: DotStatus;
  title: string;
  meta?: string;
  action?: ReactNode;
}) {
  return (
    <div className="c-spec-row">
      {status && <Dot status={status} />}
      <span className="c-spec-row__title">{title}</span>
      {meta && <span className="c-spec-row__meta">{meta}</span>}
      {action && <span className="c-spec-row__action">{action}</span>}
    </div>
  );
}

/** `.c-spec-board` — the board (attention row, columns) and a spec's detail: beside the columns when there's room,
 * else (`narrow`) covering the whole board — never over part of it. */
export function SpecBoardLayout({
  detail,
  narrow,
  boxRef,
  children,
}: {
  detail?: ReactNode;
  narrow?: boolean;
  /** Measures the width (board or list layout, drawer or full cover). */
  boxRef?: (el: HTMLDivElement | null) => void;
  children: ReactNode;
}) {
  return (
    <div className="c-spec-board" ref={boxRef} data-narrow={narrow || undefined}>
      <div className="c-spec-board__main">{children}</div>
      {detail}
    </div>
  );
}

/** `.c-spec-notice` — a one-line notice above the board (moved · Undo · fix links). */
export function SpecNotice({ children }: { children: ReactNode }) {
  return <div className="c-spec-notice">{children}</div>;
}

/** `.c-spec-list` — lines in a detail section (open boxes, changed files when `mono`). */
export function SpecList({ items, mono }: { items: string[]; mono?: boolean }) {
  return (
    <ul className="c-spec-list" data-mono={mono || undefined}>
      {items.map((x, i) => (
        <li key={`${i}:${x}`}>{x}</li>
      ))}
    </ul>
  );
}

/** `.c-spec-muted` — a quiet line (nothing here yet). */
export function SpecMuted({ children }: { children: ReactNode }) {
  return <span className="c-spec-muted">{children}</span>;
}

/** `.c-spec-actions` — a row of buttons in the detail, or under a column. */
export function SpecActions({ children }: { children: ReactNode }) {
  return <div className="c-spec-actions">{children}</div>;
}

/** `.c-spec-group` — a status in the list layout: a header (toggles it open) and its cards stacked. */
export function SpecGroup({
  title,
  count,
  open,
  onToggle,
  children,
}: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  return (
    <section className="c-spec-group" aria-label={title}>
      <button type="button" className="c-spec-group__head" aria-expanded={open} onClick={onToggle}>
        <span className="c-spec-group__chevron" aria-hidden="true">
          ›
        </span>
        {title}
        <span className="c-board__count">{count}</span>
      </button>
      {open && <div className="c-spec-group__cards">{children}</div>}
    </section>
  );
}

/** `.c-spec-groups` — the list layout: statuses one under another, scrolling as one. */
export function SpecListLayout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="c-spec-groups" role="group" aria-label={label}>
      {children}
    </div>
  );
}
