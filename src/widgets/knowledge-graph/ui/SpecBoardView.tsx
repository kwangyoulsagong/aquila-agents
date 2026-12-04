import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import {
  Board,
  BoardColumn,
  Button,
  ChoiceMenu,
  EmptyState,
  Segment,
  SpecActions,
  SpecAlert,
  SpecAttention,
  SpecBoardLayout,
  SpecCard,
  SpecDetail,
  SpecFlagItem,
  SpecGroup,
  SpecList,
  SpecListLayout,
  SpecMuted,
  SpecNotice,
  SpecRow,
  SpecSection,
  SpecStages,
  type SpecTone,
} from '@design-system/react';
import {
  api,
  type CommandRun,
  type GraphNode,
  type NoteFsMove,
  type NoteFsLinkNote,
  type SessionStatus,
  type SpecCommit,
} from '@/shared/api';
import { sessionRef } from '@/entities/note';
import { useT, type Translate } from '@/shared/i18n';
import { rememberedPreviewUrl } from '@/shared/lib/previewAddress';
import {
  buildSpecs,
  columnCards,
  FLAG_TONE,
  moveTarget,
  SDD_TOOL_LABEL,
  openQuestions,
  openTasks,
  SPEC_COLUMNS,
  isReport,
  testRuns,
  type SpecBoardData,
  type SpecColumn,
  noteRel,
  type SpecFlag,
  type ParallelItem,
  type SpecRun,
  type SpecItem,
  type SpecSession,
} from '../model/specs';
import { ago } from '../model/lenses';

/** Body fingerprints of specs when first seen in Done (by spec key), kept on this machine. */
const DONE_KEYS = 'aquila.specs.doneKeys';
const storedDoneKeys = (): Map<string, string> => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(DONE_KEYS) ?? '{}');
    return new Map(
      v && typeof v === 'object'
        ? Object.entries(v as Record<string, unknown>).filter(
            (e): e is [string, string] => typeof e[1] === 'string',
          )
        : [],
    );
  } catch {
    return new Map();
  }
};
const storeDoneKeys = (m: ReadonlyMap<string, string>) => {
  try {
    localStorage.setItem(DONE_KEYS, JSON.stringify(Object.fromEntries(m)));
  } catch {
    // not kept: baselines are taken again
  }
};

const DRAG_TYPE = 'application/x-aquila-spec';
/** Narrower than this (CSS px), the list layout and a detail covering the board are the defaults. */
const NARROW_PX = 640;
/** Wide enough for three columns and the detail side by side; narrower, the detail covers the board (a drawer over
 * part of it cut cards mid-word). 3 × column + gaps + padding + detail. */
const SIDE_DETAIL_PX = 1264;
/** Flagged specs shown before "+N more". */
const ATTENTION_SHOWN = 3;
const LAYOUT_KEY = 'aquila.specs.layout';
type Layout = 'board' | 'list';
const storedLayout = (): Layout | null => {
  try {
    const v = localStorage.getItem(LAYOUT_KEY);
    return v === 'board' || v === 'list' ? v : null;
  } catch {
    return null;
  }
};
const storeLayout = (v: Layout) => {
  try {
    localStorage.setItem(LAYOUT_KEY, v);
  } catch {
    // not remembered: the width decides next time
  }
};
const DAY = 24 * 60 * 60 * 1000;
/** Open checkboxes read for the detail, from the spec and its first documents. */
const OPEN_SHOWN = 8;
const DOCS_READ = 4;

export interface SpecBoardViewProps {
  nodes: readonly GraphNode[];
  edges: readonly { source: string; target: string; reasons: { via: string }[] }[];
  live: ReadonlyMap<string, { tabId: string; status: SessionStatus }>;
  /** The panel's search: filters cards by ID or title. */
  query: string;
  /** Name of the project a source belongs to, when the board shows several projects. */
  projectName: (sourceId: string) => string | undefined;
  projectId: (sourceId: string) => string | undefined;
  /** The note open in the editor: its card opens when it is a spec. */
  activeNotePath?: string | null;
  onOpenNote: (path: string) => void;
  onShowSession?: (tabId: string) => void;
  onResume: (session: GraphNode) => void;
  onClaude: (prompt: string, projectId: string | undefined) => void;
  /** "Open its neighbourhood": the graph around this note. */
  onNeighbours: (noteId: string) => void;
  onError: (message: string) => void;
  /** Parallel pipeline: a worktree + Claude tab per spec (the page queues them), and their runs by spec key. */
  onParallel?: (items: ParallelItem[]) => void;
  runs?: ReadonlyMap<string, SpecRun>;
  /** A source's folder inside its project ('' at the root, null outside): a spec's path in a worktree. */
  sourceInProject?: (sourceId: string) => string | null;
  /** Parallel runs that finished in their worktrees, and "close their tabs and remove the clean worktrees". */
  finishedRuns?: number;
  onCleanRuns?: () => void;
}

type Notice =
  | {
      kind: 'moved';
      text: string;
      sourceId: string;
      undo: NoteFsMove;
      /** Absolute paths before / after (the editor follows the note back on Undo). */
      paths: { from: string; to: string };
      links: NoteFsLinkNote[];
      files: NoteFsMove[];
    }
  | { kind: 'info'; text: string };

const agentName = (agent: string) => (agent === 'codex' ? 'Codex' : agent === 'claude' ? 'Claude' : agent);
const dirOf = (rel: string) => (rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '');
const baseOf = (rel: string) => rel.slice(rel.lastIndexOf('/') + 1);
/** A card's session line while its parallel run is on: queued, starting, working, waiting for you, finished. */
function runLine(
  t: Translate,
  r: SpecRun,
): { status: 'working' | 'waiting' | 'done' | 'error' | 'idle'; text: string } {
  if (r.state === 'queued' || r.state === 'starting')
    return { status: 'idle', text: t(`spec.run.${r.state}`) };
  if (r.state === 'failed') return { status: 'error', text: t('spec.run.failed') };
  if (r.state === 'done') return { status: 'done', text: t('spec.run.done') };
  return r.status === 'waiting'
    ? { status: 'waiting', text: t('spec.run.waiting') }
    : { status: 'working', text: t('spec.run.working') };
}

/** "FE-REQ-030 Login": the ID, then the title — once, when the title already starts with the ID. */
const specLabel = (s: Pick<SpecItem, 'specId' | 'title'>) =>
  s.specId && !s.title.toUpperCase().startsWith(s.specId.toUpperCase()) ? `${s.specId} ${s.title}` : s.title;

function flagText(t: Translate, f: SpecFlag, s: SpecItem, node: GraphNode | undefined, now: number): string {
  const column = t(`spec.col.${s.column}`);
  switch (f) {
    case 'doneOpen':
      return t('spec.flag.doneOpen', { n: String((s.tasks?.total ?? 0) - (s.tasks?.done ?? 0)) });
    case 'workPassed':
      return t('spec.flag.workPassed', { column });
    case 'checkedNotDone':
      return t('spec.flag.checkedNotDone', { column });
    case 'mismatch':
      return t('spec.flag.mismatch', { folder: s.folder?.name ?? '', status: node?.status ?? '' });
    case 'questions':
      return t('spec.flag.questions', { n: String(s.questions ?? 0) });
    case 'stale':
      return t('spec.flag.stale', { n: String(Math.floor((now - s.lastActivity) / DAY)) });
    default:
      return t(`spec.flag.${f}`);
  }
}

function flagWhy(t: Translate, f: SpecFlag, s: SpecItem, now: number): string {
  const column = t(`spec.col.${s.column}`);
  if (f === 'checkedNotDone') return t('spec.why.checkedNotDone', { column });
  if (f === 'stale') return t('spec.why.stale', { n: String(Math.floor((now - s.lastActivity) / DAY)) });
  if (f === 'waiting')
    return t('spec.why.waiting', {
      agent: agentName(s.sessions.find((x) => x.live?.status === 'waiting')?.agent ?? ''),
    });
  return t(`spec.why.${f}`);
}

function sessionLine(
  t: Translate,
  s: SpecSession | undefined,
  now: number,
  locale: string,
): { status: 'working' | 'waiting' | 'done' | 'error' | 'stopped' | 'idle'; text: string } {
  if (!s) return { status: 'idle', text: t('spec.session.none') };
  const agent = agentName(s.agent);
  if (s.live?.status === 'working') return { status: 'working', text: t('spec.session.working', { agent }) };
  if (s.live?.status === 'waiting') return { status: 'waiting', text: t('spec.session.waiting', { agent }) };
  const when = ago(s.mtime, now, t, locale);
  return {
    status: s.live ? s.live.status : s.edited ? 'done' : 'idle',
    text: s.edited ? t('spec.session.text', { agent, when }) : t('spec.session.mentioned', { agent, when }),
  };
}

/** Spec board: specs by status, what needs a look on top, a spec's detail beside it. */
export function SpecBoardView({
  nodes,
  edges,
  live,
  query,
  projectName,
  projectId,
  activeNotePath,
  onOpenNote,
  onShowSession,
  onResume,
  onClaude,
  onParallel,
  runs,
  sourceInProject,
  finishedRuns = 0,
  onCleanRuns,
  onNeighbours,
  onError,
}: SpecBoardViewProps) {
  const t = useT();
  const locale = t('locale');
  // Ages and "stale" are read against a clock that moves with the data, not every second.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the clock is re-read when the data changes, on purpose
  const now = useMemo(() => Date.now(), [nodes, edges, live]);
  // Evidence beyond the agent's ticks: commits that name a spec's ID, in the projects on the board.
  const projectIdsKey = useMemo(() => {
    const ids = new Set<string>();
    for (const n of nodes)
      if (n.kind === 'note' && n.sourceId) {
        const p = projectId(n.sourceId);
        if (p) ids.add(p);
      }
    return [...ids].sort().join('\0');
  }, [nodes, projectId]);
  const [commits, setCommits] = useState<SpecCommit[]>([]);
  useEffect(() => {
    if (!projectIdsKey) return;
    let stale = false;
    // A turn ending / a note saved re-reads them (main caches each project for 30 s).
    const timer = window.setTimeout(() => {
      void api
        .specCommits(projectIdsKey.split('\0'))
        .then((c) => !stale && setCommits(c))
        .catch(() => undefined);
    }, 300);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [projectIdsKey, nodes]);
  // "Changed after it was done": the body's fingerprint when each spec was first seen in Done.
  const [doneKeys, setDoneKeys] = useState<ReadonlyMap<string, string>>(() => storedDoneKeys());
  const data = useMemo<SpecBoardData>(
    () => buildSpecs(nodes, edges, { now, live, commits, projectOf: projectId, doneKeys }),
    [nodes, edges, now, live, commits, projectId, doneKeys],
  );
  useEffect(() => {
    let changed = false;
    const next = new Map(doneKeys);
    const inDone = new Set<string>();
    for (const s of data.specs) {
      if (s.column !== 'done') continue;
      inDone.add(s.key);
      if (s.bodyKey && !next.has(s.key)) {
        next.set(s.key, s.bodyKey);
        changed = true;
      }
    }
    // Left Done, renamed or gone (in a source on the board): its baseline goes; it is taken again when it returns.
    const sources = new Set(data.specs.map((s) => s.sourceId));
    for (const k of [...next.keys()])
      if (!inDone.has(k) && sources.has(k.slice(0, k.indexOf(':')))) {
        next.delete(k);
        changed = true;
      }
    if (changed) {
      setDoneKeys(next);
      storeDoneKeys(next);
    }
  }, [data, doneKeys]);
  const reverify = (s: SpecItem) => {
    if (!s.bodyKey) return;
    const next = new Map(doneKeys).set(s.key, s.bodyKey);
    setDoneKeys(next);
    storeDoneKeys(next);
  };
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      q
        ? {
            ...data,
            specs: data.specs.filter((s) => `${s.specId ?? ''} ${s.title}`.toLowerCase().includes(q)),
            attention: data.attention.filter((s) => `${s.specId ?? ''} ${s.title}`.toLowerCase().includes(q)),
          }
        : data,
    [data, q],
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [allDone, setAllDone] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<SpecColumn | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Specs picked for a pipeline (⌘-click, or right-click → Add to pipeline), by key, in the order picked. */
  const [pipeline, setPipeline] = useState<string[]>([]);
  const [runMenu, setRunMenu] = useState(false);
  const closeRunMenu = useCallback(() => setRunMenu(false), []);
  const togglePipeline = (key: string) =>
    setPipeline((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  // "Later" lasts until the spec moves on (its last activity changes), not forever.
  const [later, setLater] = useState<ReadonlySet<string>>(() => new Set());
  const laterKey = (s: SpecItem) => `${s.key}@${s.lastActivity}`;
  const [allAttention, setAllAttention] = useState(false);
  // Board or list: picked once and remembered; until then the width decides (a side panel is often too narrow for
  // three columns, and a list scales to hundreds of specs).
  const [layoutPick, setLayoutPick] = useState<Layout | null>(() => storedLayout());
  const [width, setWidth] = useState(0);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!box) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e?.contentRect.width ?? 0)));
    ro.observe(box);
    return () => ro.disconnect();
  }, [box]);
  const narrow = width > 0 && width < NARROW_PX;
  const layout: Layout = layoutPick ?? (narrow ? 'list' : 'board');
  const [openGroups, setOpenGroups] = useState<Record<SpecColumn, boolean>>({
    todo: true,
    doing: true,
    done: false,
  });

  // The spec open in the editor opens here (once per note).
  useEffect(() => {
    if (!activeNotePath) return;
    const s = data.specs.find((x) => x.path === activeNotePath);
    if (s) setSelected(s.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNotePath]);

  // By key, not node id: a spec moved to another status folder stays open.
  const spec = selected ? (data.specs.find((s) => s.key === selected) ?? null) : null;
  const multiProject = useMemo(
    () => new Set(data.specs.map((s) => projectName(s.sourceId) ?? s.sourceId)).size > 1,
    [data.specs, projectName],
  );
  /** The cards in the order they are shown (previous / next in the detail). */
  const order = useMemo(
    () => SPEC_COLUMNS.flatMap((c) => columnCards(shown, c, { now, all: allDone }).cards),
    [shown, now, allDone],
  );
  const close = () => {
    const id = selected;
    setSelected(null);
    // Focus goes back to the card that opened it.
    if (id)
      requestAnimationFrame(() =>
        box?.querySelector<HTMLElement>(`[data-spec="${CSS.escape(id)}"]`)?.focus(),
      );
  };

  const move = async (s: SpecItem, column: SpecColumn) => {
    if (s.column === column) return;
    const folder = moveTarget(s, column, data);
    if (!folder) {
      setNotice({ kind: 'info', text: t('spec.statusOnly') });
      return;
    }
    const res = await api.noteFsMove(s.sourceId, [s.rel], folder).catch((e: unknown) => {
      onError(t('spec.moveFailed', { error: e instanceof Error ? e.message : String(e) }));
      return null;
    });
    if (!res) return;
    if (!res.ok) {
      onError(t('spec.moveFailed', { error: res.error }));
      return;
    }
    const to = res.files[0]?.to ?? `${folder}/${baseOf(s.rel)}`;
    setNotice({
      kind: 'moved',
      text: t('spec.moved', { title: s.specId ?? s.title, column: t(`spec.col.${column}`) }),
      sourceId: s.sourceId,
      undo: { from: s.rel, to },
      paths: { from: s.path, to: s.path.slice(0, s.path.length - s.rel.length) + to },
      links: res.links,
      files: res.files,
    });
    // The editor follows a note it has open.
    if (activeNotePath === s.path) onOpenNote(s.path.slice(0, s.path.length - s.rel.length) + to);
  };

  const undo = async (n: Extract<Notice, { kind: 'moved' }>) => {
    setNotice(null);
    const res = await api.noteFsMove(n.sourceId, [n.undo.to], dirOf(n.undo.from)).catch(() => null);
    if (!res || !res.ok) {
      onError(t('spec.moveFailed', { error: res && !res.ok ? res.error : 'failed' }));
      return;
    }
    // The editor had followed the note: it follows it back.
    if (activeNotePath === n.paths.to) onOpenNote(n.paths.from);
  };
  const fixLinks = async (n: Extract<Notice, { kind: 'moved' }>) => {
    setNotice(null);
    await api
      .noteFsFixLinks(
        n.sourceId,
        n.files,
        n.links.map((l) => l.rel),
      )
      .catch(() => undefined);
  };
  /** Right-click on a card: the moves (and opening it) as a menu — dragging is never the only way. */
  const cardMenu = async (s: SpecItem) => {
    const moves = s.folder ? SPEC_COLUMNS.filter((c) => c !== s.column) : [];
    const id = await api.showContextMenu([
      ...moves.map((c) => ({ id: `move:${c}`, label: t(`spec.moveTo.${c}`) })),
      ...(moves.length ? [{ separator: true }] : []),
      { id: 'pipeline', label: t(pipeline.includes(s.key) ? 'spec.pipeline.remove' : 'spec.pipeline.add') },
      { separator: true },
      { id: 'open', label: t('spec.openNote') },
      { id: 'around', label: t('spec.neighbours') },
    ]);
    if (id === 'pipeline') togglePipeline(s.key);
    if (id?.startsWith('move:')) void move(s, id.slice(5) as SpecColumn);
    else if (id === 'open') onOpenNote(s.path);
    else if (id === 'around') onNeighbours(s.id);
  };

  const cardFor = (s: SpecItem, column: SpecColumn, compact = false) => {
    const last = s.sessions[0];
    const figma = s.figma;
    const flag = s.flags[0];
    const badges = [
      // Which SDD tool's layout made this card (Spec Kit, Kiro, OpenSpec…): a proper name, the same in every language.
      ...(s.tool ? [SDD_TOOL_LABEL[s.tool]] : []),
      ...(s.files.length ? [t('spec.files', { n: String(s.files.length) })] : []),
      ...(s.commits.length ? [t('spec.commits', { n: String(s.commits.length) })] : []),
      ...(s.hasReport ? [t('spec.report')] : []),
    ];
    return (
      <SpecCard
        key={s.id}
        cardKey={s.key}
        compact={compact}
        {...(s.specId ? { specId: s.specId } : {})}
        {...(multiProject && projectName(s.sourceId) ? { project: projectName(s.sourceId) } : {})}
        {...(s.docs.length ? { docs: t('spec.docs', { n: String(s.docs.length + 1) }) } : {})}
        title={s.title}
        {...(s.tasks
          ? {
              progress: {
                fraction: s.tasks.done / s.tasks.total,
                label: t('spec.ticked', { done: String(s.tasks.done), total: String(s.tasks.total) }),
                complete: s.tasks.done === s.tasks.total,
              },
            }
          : {})}
        {...(s.nextTask && s.column !== 'done' ? { next: t('spec.next', { task: s.nextTask }) } : {})}
        session={runs?.get(s.key) ? runLine(t, runs.get(s.key)!) : sessionLine(t, last, now, locale)}
        badges={badges}
        {...(flag
          ? { flag: { tone: FLAG_TONE[flag] as SpecTone, text: flagText(t, flag, s, byId.get(s.id), now) } }
          : {})}
        selected={selected === s.key}
        {...(pipeline.includes(s.key) ? { pipeline: pipeline.indexOf(s.key) + 1 } : {})}
        {...(figma
          ? {
              figma: {
                label: t('spec.figma'),
                title: t('spec.figmaHint'),
                onOpen: () => void api.noteOpenUrl(figma),
              },
            }
          : {})}
        onPick={() => togglePipeline(s.key)}
        moving={dragging === s.id}
        onOpen={() => (selected === s.key ? close() : setSelected(s.key))}
        onContextMenu={(e) => {
          e.preventDefault();
          void cardMenu(s);
        }}
        {...(s.folder && !compact
          ? {
              onDragStart: (e) => {
                e.dataTransfer.setData(DRAG_TYPE, s.id);
                e.dataTransfer.effectAllowed = 'move';
                setDragging(s.id);
              },
              onDragEnd: () => {
                setDragging(null);
                setOver(null);
              },
            }
          : {})}
        onKeyDown={(e: KeyboardEvent<HTMLElement>) => {
          if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
          e.preventDefault();
          const next = SPEC_COLUMNS[SPEC_COLUMNS.indexOf(column) + (e.key === 'ArrowLeft' ? -1 : 1)];
          if (next) void move(s, next);
        }}
      />
    );
  };

  if (!data.specs.length)
    return (
      <SpecBoardLayout boxRef={setBox}>
        <EmptyState title={t('spec.empty')}>{t('spec.emptyBody')}</EmptyState>
      </SpecBoardLayout>
    );

  const flagged = shown.attention;
  const attention = flagged.filter((s) => !later.has(laterKey(s)));
  const hidden = flagged.length - attention.length;
  const attentionShown = allAttention ? attention : attention.slice(0, ATTENTION_SHOWN);
  const step = (dir: 1 | -1) => {
    const i = order.findIndex((s) => s.key === selected);
    const next = order[i + dir];
    if (next) setSelected(next.key);
  };
  const detail = spec ? (
    <SpecDetailPane
      spec={spec}
      node={byId.get(spec.id)}
      byId={byId}
      now={now}
      locale={locale}
      onClose={close}
      onStep={step}
      onMove={(c) => void move(spec, c)}
      onLater={() => setLater(new Set([...later, laterKey(spec)]))}
      onReverify={() => reverify(spec)}
      onOpenNote={onOpenNote}
      onShowSession={onShowSession}
      onResume={onResume}
      onClaude={onClaude}
      onNeighbours={onNeighbours}
      projectId={projectId(spec.sourceId)}
      {...(multiProject && projectName(spec.sourceId) ? { project: projectName(spec.sourceId) } : {})}
    />
  ) : undefined;
  // Picked specs still on the board, in order (one that left the board drops out).
  const picked = pipeline.flatMap((k) => data.specs.find((x) => x.key === k) ?? []);
  /** One Claude tab works through them in order: finish one (tasks, ticks, tests), then the next; stop when stuck. */
  /** "1. FE-REQ-030 Login (1/3)\n   @spec @tasks" for each picked spec, in order. */
  const pipelineItems = () =>
    picked
      .map((x, i) => {
        const tasks = x.docs.find((d) => /(^|\/)tasks\.md$/i.test(d.path ?? ''))?.path;
        const left = x.tasks ? ` (${x.tasks.done}/${x.tasks.total})` : '';
        return `${i + 1}. ${specLabel(x)}${left}\n   @${x.path}${tasks ? ` @${tasks}` : ''}`;
      })
      .join('\n');
  const runPipeline = () => {
    if (!picked.length) return;
    onClaude(
      t('spec.prompt.pipeline', { n: String(picked.length), items: pipelineItems() }),
      projectId(picked[0]!.sourceId),
    );
    setPipeline([]);
  };
  /** Several Claude subagents in one tab, at once, on the current branch (pasted; the user sends). */
  const runSubagents = () => {
    if (!picked.length) return;
    onClaude(
      t('spec.prompt.parallelOne', { n: String(picked.length), items: pipelineItems() }),
      projectId(picked[0]!.sourceId),
    );
    setPipeline([]);
  };
  /** Each picked spec in its own worktree + Claude tab, at once (the page keeps at most 4 going, the rest queued). */
  const runParallelPipeline = () => {
    if (!onParallel || !picked.length) return;
    const items = picked.flatMap((x) => {
      const project = projectId(x.sourceId);
      if (!project) return [];
      const tasksDoc = x.docs.find((d) => /(^|\/)tasks\.md$/i.test(d.path ?? ''));
      const prefix = sourceInProject?.(x.sourceId) ?? null;
      const inRepo = (rel: string) => (prefix === null ? null : prefix ? `${prefix}/${rel}` : rel);
      const tasksRel = tasksDoc ? noteRel(tasksDoc.id)?.rel : undefined;
      return [
        {
          key: x.key,
          label: x.specId ?? x.title,
          specName: specLabel(x),
          projectId: project,
          path: x.path,
          rel: inRepo(x.rel),
          ...(tasksDoc?.path ? { tasks: tasksDoc.path, relTasks: tasksRel ? inRepo(tasksRel) : null } : {}),
        },
      ];
    });
    // Specs in a notes folder outside every project have no repo to make a worktree in.
    if (items.length < picked.length)
      onError(t('spec.pipeline.noProject', { n: String(picked.length - items.length) }));
    if (items.length) onParallel(items);
    setPipeline([]);
  };
  return (
    <SpecBoardLayout detail={detail} narrow={narrow || width < SIDE_DETAIL_PX} boxRef={setBox}>
      {picked.length > 0 && (
        <SpecNotice>
          <SpecAlert
            tone="idle"
            plain
            title={t('spec.pipeline.title', { n: String(picked.length) })}
            actions={
              <>
                <ChoiceMenu
                  label={t('spec.pipeline.how')}
                  open={runMenu}
                  onClose={closeRunMenu}
                  onPick={(id) =>
                    id === 'order'
                      ? runPipeline()
                      : id === 'subagents'
                        ? runSubagents()
                        : runParallelPipeline()
                  }
                  options={[
                    {
                      id: 'order',
                      title: t('spec.pipeline.order'),
                      description: t('spec.pipeline.orderHint'),
                    },
                    ...(onParallel
                      ? [
                          {
                            id: 'worktree',
                            title: t('spec.pipeline.worktree'),
                            description: t('spec.pipeline.worktreeHint'),
                          },
                        ]
                      : []),
                    {
                      id: 'subagents',
                      title: t('spec.pipeline.subagents'),
                      description: t('spec.pipeline.subagentsHint'),
                    },
                  ]}
                >
                  <Button
                    variant="primary"
                    aria-haspopup="menu"
                    aria-expanded={runMenu}
                    onClick={() => setRunMenu((o) => !o)}
                  >
                    {t('spec.pipeline.run')} ⌄
                  </Button>
                </ChoiceMenu>
                <Button variant="ghost" onClick={() => setPipeline([])}>
                  {t('spec.pipeline.clear')}
                </Button>
              </>
            }
          >
            {picked.map((x) => specLabel(x)).join(' → ')}
          </SpecAlert>
        </SpecNotice>
      )}
      {notice && (
        <SpecNotice>
          <SpecAlert
            tone="idle"
            title={notice.text}
            actions={
              notice.kind === 'moved' ? (
                <>
                  <Button variant="ghost" onClick={() => void undo(notice)}>
                    {t('spec.undo')}
                  </Button>
                  {notice.links.length > 0 && (
                    <>
                      <span>
                        {t('spec.fixLinks', { n: String(notice.links.reduce((a, l) => a + l.count, 0)) })}
                      </span>
                      <Button onClick={() => void fixLinks(notice)}>{t('spec.fix')}</Button>
                    </>
                  )}
                  <Button variant="ghost" onClick={() => setNotice(null)}>
                    {t('action.close')}
                  </Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => setNotice(null)}>
                  {t('action.close')}
                </Button>
              )
            }
          />
        </SpecNotice>
      )}
      {finishedRuns > 0 && onCleanRuns && (
        <SpecNotice>
          <SpecAlert
            tone="idle"
            plain
            title={t('spec.run.finished', { n: String(finishedRuns) })}
            actions={<Button onClick={onCleanRuns}>{t('spec.run.clean')}</Button>}
          >
            {t('spec.run.cleanHint')}
          </SpecAlert>
        </SpecNotice>
      )}
      <SpecAttention
        title={t('spec.attention')}
        count={attention.length}
        {...(attention.length || hidden
          ? hidden
            ? {
                note: (
                  <Button variant="ghost" onClick={() => setLater(new Set())}>
                    {t('spec.attention.hidden', { n: String(hidden) })}
                  </Button>
                ),
              }
            : {}
          : { note: t('spec.attention.none') })}
        actions={
          <Segment<Layout>
            label={t('spec.layout')}
            value={layout}
            onChange={(v) => {
              setLayoutPick(v);
              storeLayout(v);
            }}
            options={[
              { value: 'board', label: t('spec.layout.board') },
              { value: 'list', label: t('spec.layout.list') },
            ]}
          />
        }
      >
        {attentionShown.map((s) => (
          <SpecFlagItem
            key={s.id}
            tone={FLAG_TONE[s.flags[0]!]}
            reason={flagText(t, s.flags[0]!, s, byId.get(s.id), now)}
            {...(s.specId ? { specId: s.specId } : {})}
            title={s.title}
            onOpen={() => setSelected(s.key)}
          />
        ))}
        {attention.length > ATTENTION_SHOWN && (
          <Button variant="ghost" onClick={() => setAllAttention(!allAttention)}>
            {allAttention
              ? t('spec.attention.less')
              : t('spec.attention.more', { n: String(attention.length - ATTENTION_SHOWN) })}
          </Button>
        )}
      </SpecAttention>
      {layout === 'board' ? (
        <Board label={t('spec.board')} fill>
          {SPEC_COLUMNS.map((column) => {
            const { cards, total } = columnCards(shown, column, { now, all: allDone });
            return (
              <BoardColumn
                key={column}
                title={t(`spec.col.${column}`)}
                count={total}
                dropping={over === column && !!dragging}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
                  e.preventDefault();
                  setOver(column);
                }}
                onDragLeave={() => setOver((o) => (o === column ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const s = data.specs.find((x) => x.id === e.dataTransfer.getData(DRAG_TYPE));
                  if (s) void move(s, column);
                }}
              >
                {cards.map((s) => cardFor(s, column))}
                {column === 'done' && (total > cards.length || allDone) && (
                  <SpecActions>
                    <Button variant="ghost" onClick={() => setAllDone(!allDone)}>
                      {allDone ? t('spec.col.showRecent') : t('spec.col.showAll', { n: String(total) })}
                    </Button>
                  </SpecActions>
                )}
              </BoardColumn>
            );
          })}
        </Board>
      ) : (
        <SpecListLayout label={t('spec.board')}>
          {SPEC_COLUMNS.map((column) => {
            const { cards, total } = columnCards(shown, column, { now, all: allDone });
            return (
              <SpecGroup
                key={column}
                title={t(`spec.col.${column}`)}
                count={total}
                open={openGroups[column]}
                onToggle={() => setOpenGroups((g) => ({ ...g, [column]: !g[column] }))}
              >
                {cards.map((s) => cardFor(s, column, true))}
                {column === 'done' && (total > cards.length || allDone) && (
                  <SpecActions>
                    <Button variant="ghost" onClick={() => setAllDone(!allDone)}>
                      {allDone ? t('spec.col.showRecent') : t('spec.col.showAll', { n: String(total) })}
                    </Button>
                  </SpecActions>
                )}
              </SpecGroup>
            );
          })}
        </SpecListLayout>
      )}
      {q && !shown.specs.length && <EmptyState title={t('spec.noMatch')} />}
    </SpecBoardLayout>
  );
}

function SpecDetailPane({
  spec,
  node,
  byId,
  now,
  locale,
  project,
  projectId,
  onClose,
  onStep,
  onMove,
  onLater,
  onReverify,
  onOpenNote,
  onShowSession,
  onResume,
  onClaude,
  onNeighbours,
}: {
  spec: SpecItem;
  node: GraphNode | undefined;
  byId: ReadonlyMap<string, GraphNode>;
  now: number;
  locale: string;
  project?: string;
  projectId: string | undefined;
  onClose: () => void;
  /** Previous / next card (↑ ↓, k j). */
  onStep: (dir: 1 | -1) => void;
  onMove: (column: SpecColumn) => void;
  onLater: () => void;
  /** "Re-checked": the spec's current text becomes the Done baseline. */
  onReverify: () => void;
  onOpenNote: (path: string) => void;
  onShowSession?: (tabId: string) => void;
  onResume: (session: GraphNode) => void;
  onClaude: (prompt: string, projectId: string | undefined) => void;
  onNeighbours: (noteId: string) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState<string[] | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const docPaths = spec.docs.slice(0, DOCS_READ).flatMap((d) => (d.path ? [d.path] : []));
  const readKey = [spec.path, ...docPaths, node?.mtime ?? 0].join('\0');
  useEffect(() => {
    let stale = false;
    setOpen(null);
    setQuestions([]);
    void Promise.all([spec.path, ...docPaths].map((p) => api.noteRead(p).catch(() => null))).then((files) => {
      if (stale) return;
      setOpen(files.flatMap((f) => (f ? openTasks(f.text) : [])));
      setQuestions(files.flatMap((f) => (f ? openQuestions(f.text) : [])));
    });
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readKey]);

  // Test runs in the sessions that edited it (Claude transcripts; read when the detail opens).
  const editorRefs = spec.sessions
    .filter((s) => s.edited)
    .slice(0, 3)
    .flatMap((s) => {
      const ref = sessionRef({ id: s.id });
      return ref ? [ref] : [];
    });
  const onlyCodex = editorRefs.length > 0 && editorRefs.every((r) => r.agent === 'codex');
  const [tests, setTests] = useState<(CommandRun & { agent: string })[] | null>(null);
  const testsKey = editorRefs.map((r) => `${r.agent}:${r.id}`).join('\0') + `\0${spec.lastActivity}`;
  useEffect(() => {
    let stale = false;
    setTests(null);
    const claude = editorRefs.filter((r) => r.agent === 'claude');
    void Promise.all(
      claude.map((r) =>
        api
          .historyTranscript(r)
          .then((tr) => testRuns(tr.commands ?? []).map((c) => ({ ...c, agent: r.agent })))
          .catch(() => []),
      ),
    ).then((runs) => {
      if (!stale)
        setTests(
          runs
            .flat()
            .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
            .slice(0, 4),
        );
    });
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testsKey]);

  const flag = spec.flags[0];
  const report = spec.docs.find(isReport);
  const editors = spec.sessions.filter((s) => s.edited);
  const stages = [
    { label: t('spec.stage.spec'), meta: ago(node?.mtime ?? 0, now, t, locale), done: true },
    {
      label: t('spec.stage.tasks'),
      meta: spec.tasks ? `${spec.tasks.done}/${spec.tasks.total}` : '',
      done: !!spec.tasks,
    },
    {
      label: t('spec.stage.work'),
      meta: [
        editors.length ? t('spec.stage.sessions', { n: String(editors.length) }) : '',
        spec.commits.length ? t('spec.stage.commits', { n: String(spec.commits.length) }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
      done: (editors.length > 0 && spec.files.length > 0) || spec.commits.length > 0,
    },
    {
      label: t('spec.stage.report'),
      meta: report ? ago(report.mtime ?? 0, now, t, locale) : '',
      done: !!report,
    },
    { label: t('spec.stage.done'), done: spec.column === 'done' },
  ];
  const waitingTab = spec.sessions.find((s) => s.live?.status === 'waiting')?.live?.tabId;
  const fixColumn: SpecColumn | null =
    flag === 'workPassed' || flag === 'checkedNotDone'
      ? 'done'
      : flag === 'doneOpen'
        ? 'doing'
        : flag === 'stale'
          ? 'todo'
          : null;

  const claude = () => {
    const last = spec.sessions[0];
    const prompt = t('spec.prompt', {
      spec: specLabel(spec),
      column: t(`spec.col.${spec.column}`),
      flag: flag
        ? t('spec.prompt.flag', {
            flag: flagText(t, flag, spec, node, now),
            why: flagWhy(t, flag, spec, now),
          })
        : '',
      open: open?.length
        ? open
            .slice(0, OPEN_SHOWN * 2)
            .map((x) => `- [ ] ${x}`)
            .join('\n')
        : t('spec.prompt.noOpen'),
      session: last
        ? `${agentName(last.agent)} · ${last.label} · ${ago(last.mtime, now, t, locale)}`
        : t('spec.session.none'),
      path: spec.path,
    });
    onClaude(prompt, projectId);
  };
  const specName = specLabel(spec);
  // The file the next task is in (a unit's tasks.md), so the agent ticks the right box.
  const tasksPath = [spec.path, ...docPaths].find((p) => /(^|\/)tasks\.md$/i.test(p)) ?? spec.path;
  const doNext = () =>
    spec.nextTask &&
    onClaude(t('spec.prompt.next', { spec: specName, task: spec.nextTask, path: tasksPath }), projectId);
  const askQuestions = () =>
    onClaude(t('spec.prompt.questions', { spec: specName, path: spec.path }), projectId);
  // Figma (T85): the design and the app's address (the preview's, else a server its terminals printed) for Claude to
  // compare, with the Figma chips' wording. Pasted, not sent: no dev URL or browser tool is assumed, the user edits.
  const figma = spec.figma;
  const compareFigma = async () => {
    if (!figma) return;
    const app =
      (projectId && rememberedPreviewUrl(projectId)) ||
      (projectId && (await api.previewTargets(projectId).catch(() => null))?.urls[0]) ||
      t('spec.prompt.appUnknown');
    onClaude(
      t('spec.prompt.figmaCompare', {
        spec: specName,
        figma,
        app,
        ask: `${t('figma.prompt.compare')} ${t('figma.prompt.chromeCheck')}`,
        path: spec.path,
      }),
      projectId,
    );
  };

  return (
    <SpecDetail
      label={t('spec.detail')}
      {...(spec.specId ? { specId: spec.specId } : {})}
      place={[project, dirOf(spec.rel)].filter(Boolean).join(' · ')}
      title={spec.title}
      closeLabel={t('action.close')}
      onClose={onClose}
      onKeyDown={(e) => {
        // Not while typing in a field inside it.
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        } else if (e.key === 'ArrowDown' || e.key === 'j') {
          e.preventDefault();
          onStep(1);
        } else if (e.key === 'ArrowUp' || e.key === 'k') {
          e.preventDefault();
          onStep(-1);
        }
      }}
      footer={
        <>
          {spec.nextTask && spec.column !== 'done' && (
            <Button variant="primary" onClick={doNext} title={t('spec.doNextHint')}>
              {t('spec.doNext')}
            </Button>
          )}
          <Button
            variant={spec.nextTask && spec.column !== 'done' ? 'default' : 'primary'}
            onClick={claude}
            title={t('spec.claudeHint')}
          >
            {t('spec.claude')}
          </Button>
          {figma && (
            <Button onClick={() => void compareFigma()} title={t('spec.figmaCompareHint')}>
              {t('spec.figmaCompare')}
            </Button>
          )}
          {figma && (
            <Button variant="ghost" onClick={() => void api.noteOpenUrl(figma)} title={t('spec.figmaHint')}>
              {t('spec.figma')}
            </Button>
          )}
          <Button variant="ghost" onClick={() => onOpenNote(spec.path)}>
            {t('spec.openNote')}
          </Button>
          <Button variant="ghost" onClick={() => onNeighbours(spec.id)}>
            {t('spec.neighbours')}
          </Button>
        </>
      }
    >
      {flag && (
        <SpecAlert
          tone={FLAG_TONE[flag]}
          title={flagText(t, flag, spec, node, now)}
          actions={
            <>
              {flag === 'changedAfterDone' && <Button onClick={onReverify}>{t('spec.reverify')}</Button>}
              {flag === 'questions' && (
                <Button onClick={askQuestions} title={t('spec.askQuestionsHint')}>
                  {t('spec.askQuestions')}
                </Button>
              )}
              {flag === 'waiting' && waitingTab && onShowSession && (
                <Button onClick={() => onShowSession(waitingTab)}>{t('spec.goTab')}</Button>
              )}
              {fixColumn && spec.folder && (
                <Button onClick={() => onMove(fixColumn)}>{t(`spec.moveTo.${fixColumn}`)}</Button>
              )}
              <Button variant="ghost" onClick={onLater}>
                {t('spec.later')}
              </Button>
            </>
          }
        >
          {flagWhy(t, flag, spec, now)}
        </SpecAlert>
      )}
      <SpecStages label={t('spec.stages')} stages={stages} />
      {questions.length > 0 && (
        <SpecSection label={t('spec.questions')}>
          <SpecList items={questions.slice(0, OPEN_SHOWN)} />
        </SpecSection>
      )}
      <SpecSection label={t('spec.open')}>
        {open === null ? null : open.length ? (
          <SpecList
            items={[
              ...open.slice(0, OPEN_SHOWN),
              ...(open.length > OPEN_SHOWN
                ? [t('spec.open.more', { n: String(open.length - OPEN_SHOWN) })]
                : []),
            ]}
          />
        ) : (
          <SpecMuted>{t('spec.open.none')}</SpecMuted>
        )}
      </SpecSection>
      <SpecSection label={t('spec.sessions')}>
        {spec.sessions.length ? (
          spec.sessions.slice(0, 6).map((s) => {
            const when = ago(s.mtime, now, t, locale);
            const sessionNode = byId.get(s.id);
            return (
              <SpecRow
                key={s.id}
                status={s.live ? s.live.status : s.edited ? 'done' : 'idle'}
                title={agentName(s.agent)}
                meta={`${s.label} · ${s.edited ? t('spec.edited', { n: String(s.files), when }) : t('spec.mentionedOnly', { when })}`}
                action={
                  s.live && onShowSession ? (
                    <Button variant="ghost" onClick={() => onShowSession(s.live!.tabId)}>
                      {t('spec.goTab')}
                    </Button>
                  ) : sessionNode ? (
                    <Button variant="ghost" onClick={() => onResume(sessionNode)}>
                      {t('spec.resume')}
                    </Button>
                  ) : undefined
                }
              />
            );
          })
        ) : (
          <SpecMuted>{t('spec.sessions.none')}</SpecMuted>
        )}
      </SpecSection>
      <SpecSection label={t('spec.tests')}>
        {tests === null ? null : tests.length ? (
          tests.map((r, i) => (
            <SpecRow
              key={`${i}:${r.command}`}
              status={r.state === 'ok' ? 'done' : r.state === 'error' ? 'error' : 'idle'}
              title={agentName(r.agent)}
              meta={t(
                r.state === 'ok'
                  ? 'spec.tests.ok'
                  : r.state === 'error'
                    ? 'spec.tests.error'
                    : 'spec.tests.pending',
                {
                  command: r.command.length > 60 ? `${r.command.slice(0, 57)}…` : r.command,
                  when: r.at ? ago(r.at, now, t, locale) : '',
                },
              )}
            />
          ))
        ) : (
          <SpecMuted>{t(onlyCodex ? 'spec.tests.codex' : 'spec.tests.none')}</SpecMuted>
        )}
      </SpecSection>
      {spec.commits.length > 0 && (
        <SpecSection label={t('spec.commitsTitle', { n: String(spec.commits.length) })}>
          <SpecList
            items={spec.commits
              .slice(0, 5)
              .map((c) => `${c.sha.slice(0, 7)} ${c.subject} · ${ago(c.at, now, t, locale)}`)}
            mono
          />
        </SpecSection>
      )}
      {spec.files.length > 0 && (
        <SpecSection label={t('spec.changed', { n: String(spec.files.length) })}>
          <SpecList items={spec.files.slice(0, 12)} mono />
        </SpecSection>
      )}
      {spec.docs.length > 0 && (
        <SpecSection
          label={t(spec.via === 'unit' ? 'spec.unitDocs' : 'spec.sameId', { n: String(spec.docs.length) })}
        >
          {spec.docs.map((d) => (
            <Button key={d.id} variant="ghost" onClick={() => d.path && onOpenNote(d.path)}>
              {d.label}
            </Button>
          ))}
        </SpecSection>
      )}
      {spec.folder && (
        <SpecActions>
          {SPEC_COLUMNS.filter((c) => c !== spec.column && c !== fixColumn).map((c) => (
            <Button key={c} variant="ghost" onClick={() => onMove(c)}>
              {t(`spec.moveTo.${c}`)}
            </Button>
          ))}
        </SpecActions>
      )}
    </SpecDetail>
  );
}
