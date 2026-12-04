import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Extension } from '@codemirror/state';
import {
  Button,
  EditorBanner,
  EditorCompare,
  EditorItem,
  EditorSection,
  EmptyState,
  NoteEditor,
  ResizeHandle,
} from '@design-system/react';
import { api, type ContextMenuItem, type GraphSnapshot, type GraphStatus } from '@/shared/api';
import { useT } from '@/shared/i18n';
import { usePanelWidth } from '@/shared/lib/usePanelWidth';
import { acceleratorLabel, detectPlatform } from '@/shared/lib/shortcuts';
import { DiffView } from '@/entities/diff';
import { useGraphData } from '@/entities/note';
import { linkOptions, linksTo, nodeOfPath, outline, resolveLink, type LinkedNote } from '../model/links';
import { lineDiff } from '../model/lineDiff';
import { RefineButton, RefineTop, refineMenu, runRefineItem } from './RefineBar';
import { TemplateButton, TemplateTop, useTemplates } from './TemplateBar';
import { useEditorMenu } from './useEditorMenu';
import { useRefine } from './useRefine';
import { setDocLook } from '../model/document';
import {
  isReadingKey,
  reading,
  readingCompartment,
  READING_ACCELERATOR,
  readReading,
  writeReading,
} from '../model/readingMode';
import { useNoteEditor } from './useNoteEditor';
import { HandleWithClaude, handleWithClaude } from './HandleWithClaude';

export interface NoteEditorPanelProps {
  /** Absolute path of the note (a `.md` in an enabled source); null = no note (T83: the explorer alone). */
  path: string | null;
  full: boolean;
  onToggleFull: () => void;
  onClose: () => void;
  /** Open another note here (a link, a backlink). */
  onOpenNote: (path: string) => void;
  /** T68: the note's suggested links, under the mentions (the page passes them in from another feature). */
  renderLinks?: (p: {
    nodeId: string | undefined;
    snapshot: GraphSnapshot | null;
    status: GraphStatus | null;
  }) => ReactNode;
  /** T69: companion tabs / note actions above the text, typed properties beside it (from another feature). */
  renderTop?: (p: NoteSlotProps) => ReactNode;
  renderSide?: (p: NoteSlotProps) => ReactNode;
  /** T69: a `[[link]]` to a missing note can be created (where new notes go is the source's setting). */
  onCreateNote?: (name: string, sourceId: string | undefined) => void;
  /** T70: "Handle with Claude" opens a Claude tab with the note (the page's). */
  onClaude?: (prompt: string, projectId: string | undefined) => void;
  /** T79: more editor extensions (requirement IDs), loaded with the note. Keep the function stable. */
  extension?: () => Promise<Extension>;
  /** T79: an unlinked mention's row (with "Link"); `title` is this note's title as the index has it. */
  renderMention?: (p: { mention: LinkedNote; title: string; path: string; onOpen: () => void }) => ReactNode;
  /** T81: more buttons in the head ("What is this?"), from another feature. */
  renderActions?: () => ReactNode;
  /**
   * T83: the file explorer column (from another feature). `flush` saves pending edits before files move.
   */
  renderExplorer?: (p: { flush: () => Promise<void> }) => ReactNode;
  /** T83: bumped to show the explorer (the "Note explorer" command), whatever the remembered choice. */
  explorerRequest?: number;
}

/** What a slot gets: the note, its text right now, and a way to change it as one edit (saved like typing). */
export interface NoteSlotProps {
  path: string;
  text: () => string;
  /** The editor's text after edits settle (re-render trigger). */
  version: string;
  apply: (next: string) => void;
  readOnly: boolean;
}

const fileName = (p: string) => p.split(/[/\\]/).pop() ?? p;
const folderName = (p: string) => p.split(/[/\\]/).slice(-2, -1)[0] ?? '';
const MAC = detectPlatform() === 'mac';

/**
 * Right panel and full window: one Markdown note in CodeMirror with live preview (T67). Saved byte for byte on
 * blur, ⌘S and a second after typing stops. Outline, backlinks and unlinked mentions beside it; a banner when the
 * file changes on disk under unsaved edits.
 */
export default function NoteEditorPanel({
  path: notePath,
  full,
  onToggleFull,
  onClose,
  onOpenNote,
  renderLinks,
  renderTop,
  renderSide,
  onCreateNote,
  onClaude,
  extension,
  renderMention,
  renderActions,
  renderExplorer,
  explorerRequest,
}: NoteEditorPanelProps) {
  const path = notePath ?? '';
  const t = useT();
  const width = usePanelWidth('aquila.panel.note');
  const { status, snapshot } = useGraphData();
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [side, setSideState] = useState(readSide);
  const setSide = (on: boolean) => {
    setSideState(on);
    writeSide(on);
  };
  // T83: the file explorer column, remembered; the "Note explorer" command always shows it.
  const [explorerOn, setExplorerState] = useState(readExplorer);
  const setExplorer = (on: boolean) => {
    setExplorerState(on);
    writeExplorer(on);
  };
  useEffect(() => {
    if (!explorerRequest) return;
    setExplorerState(true);
    writeExplorer(true);
  }, [explorerRequest]);
  const showExplorer = !!renderExplorer && explorerOn;
  const [comparing, setComparing] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const [readingOn, setReadingOn] = useState(readReading);
  const node = nodeOfPath(snapshot, path);

  const ed = useNoteEditor(host, path, {
    reading: readingOn,
    links: () => linkOptions(snapshot, path),
    t: () => t,
    onOpenLink: (target) => {
      const to = resolveLink(snapshot, target, node?.sourceId);
      if (to?.path) {
        setMissing(null);
        onOpenNote(to.path);
      } else setMissing(target);
    },
    ...(extension ? { extension } : {}),
  });

  // "Refine with AI" (the head's AI button, the text's right-click menu).
  const refineErr = useCallback(
    (k: 'none' | 'changed' | 'tooLong' | 'failed', detail?: string) =>
      t(`note.ai.err.${k}`, { detail: detail ? ` (${detail.slice(0, 120)})` : '' }),
    [t],
  );
  const refineEditor = useMemo(
    () => ({ path, refineRange: ed.refineRange, replaceRange: ed.replaceRange }),
    [path, ed.refineRange, ed.replaceRange],
  );
  const refine = useRefine(refineEditor, refineErr);
  useEditorMenu(host, ed.view, refine, t, !!ed.file && !ed.file.readOnly);
  const tpl = useTemplates(path, ed.view, !!ed.file && !ed.file.readOnly);

  const toggleReading = () => {
    const on = !readingOn;
    setReadingOn(on);
    writeReading(on);
    ed.effects([readingCompartment.reconfigure(reading(on))]);
  };

  const headings = useMemo(() => outline(ed.text), [ed.text]);
  const { backlinks, mentions } = useMemo(() => linksTo(snapshot, node?.id), [snapshot, node?.id]);
  const conflict = ed.conflict;
  const diff = useMemo(
    () =>
      comparing && conflict?.kind === 'changed'
        ? lineDiff(fileName(path), conflict.disk.text, ed.mine())
        : null,
    // `ed.text` stands for "the editor changed".
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [comparing, conflict, path, ed.text],
  );

  const slot: NoteSlotProps = {
    path,
    text: ed.mine,
    version: ed.text,
    apply: ed.replace,
    readOnly: !ed.file || !!ed.file.readOnly,
  };
  const title = node?.label ?? fileName(path).replace(/\.md$/i, '');

  // T82: the document header (name when there's no H1, folder · edited) and the code-block button labels.
  const locale = t('locale');
  const mtime = ed.file?.mtime;
  const edited = mtime
    ? new Date(mtime).toLocaleString(locale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
  const meta = [folderName(path), edited && t('note.readEdited', { date: edited })]
    .filter(Boolean)
    .join(' · ');
  const copy = t('action.copy');
  const copied = t('note.readCopied');
  const drawing = t('note.diagram.drawing');
  const drawFailed = t('note.diagram.failed');
  const replay = t('note.image.replay');
  const { effects } = ed;
  useEffect(() => {
    if (ed.file) effects([setDocLook.of({ name: title, meta, copy, copied, drawing, drawFailed, replay })]);
  }, [ed.file, effects, title, meta, copy, copied, drawing, drawFailed, replay]);
  const saveLabel =
    ed.saveState === 'saving'
      ? t('note.saving')
      : ed.saveState === 'unsaved'
        ? t('note.unsaved')
        : ed.saveState === 'failed'
          ? t('note.saveFailed')
          : t('note.saved');

  // A narrow head folds the tools into "⋯" (the CSS decides when): the same actions in one native menu, so the
  // title and the window buttons (full, close) always keep their place.
  const editable = !!notePath && !!ed.file && !ed.file.readOnly;
  const openMore = async () => {
    const make: ContextMenuItem[] = [
      ...(editable
        ? [
            { label: t('note.ai'), enabled: !refine.busy, submenu: refineMenu(t, 'both') },
            { id: 'more:tpl', label: t('note.tpl') },
          ]
        : []),
      ...(onClaude && ed.file ? [{ id: 'more:claude', label: t('note.handle') }] : []),
    ];
    const view: ContextMenuItem[] = [
      ...(renderExplorer ? [{ id: 'more:files', label: t('explorer.toggle'), checked: showExplorer }] : []),
      ...(notePath
        ? [
            {
              id: 'more:read',
              label: t('note.read'),
              checked: readingOn,
              accelerator: READING_ACCELERATOR,
            },
            { id: 'more:side', label: t('note.side'), checked: side },
            { id: 'more:open', label: t('note.openDefault') },
          ]
        : []),
    ];
    const id = await api.showContextMenu(
      make.length && view.length ? [...make, { separator: true }, ...view] : [...make, ...view],
    );
    if (runRefineItem(refine, id)) return;
    if (id === 'more:tpl') void tpl.openMenu(t);
    else if (id === 'more:claude' && onClaude) void handleWithClaude(t, { notePath: path, onClaude });
    else if (id === 'more:files') setExplorer(!showExplorer);
    else if (id === 'more:read') toggleReading();
    else if (id === 'more:side') setSide(!side);
    else if (id === 'more:open') void api.graphOpenNote(path);
  };

  let banner = null;
  if (conflict?.kind === 'changed')
    banner = (
      <EditorBanner
        tone="warn"
        actions={
          <>
            <Button variant="ghost" aria-pressed={comparing} onClick={() => setComparing((c) => !c)}>
              {comparing ? t('note.compareHide') : t('note.compare')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setComparing(false);
                ed.resolve('keepMine');
              }}
            >
              {t('note.keepMine')}
            </Button>
            <Button
              onClick={() => {
                setComparing(false);
                ed.resolve('reload');
              }}
            >
              {t('note.reload')}
            </Button>
          </>
        }
      >
        {t('note.changed')}
      </EditorBanner>
    );
  else if (conflict?.kind === 'deleted')
    banner = (
      <EditorBanner tone="warn" actions={<Button onClick={onClose}>{t('action.close')}</Button>}>
        {t('note.deleted')}
      </EditorBanner>
    );
  else if (ed.file?.truncated) banner = <EditorBanner>{t('note.truncated')}</EditorBanner>;
  else if (ed.file?.readOnly) banner = <EditorBanner>{t('note.readOnly')}</EditorBanner>;
  else if (missing)
    banner = (
      <EditorBanner
        actions={
          <>
            {onCreateNote && (
              <Button
                variant="ghost"
                onClick={() => {
                  setMissing(null);
                  onCreateNote(missing, node?.sourceId);
                }}
              >
                {t('note.createMissing')}
              </Button>
            )}
            <Button variant="ghost" icon onClick={() => setMissing(null)} aria-label={t('action.close')}>
              ×
            </Button>
          </>
        }
      >
        {t('note.missingLink', { name: missing })}
      </EditorBanner>
    );

  return (
    <aside
      className={`c-panel ${full ? 'c-panel--full' : 'c-panel--wide'}`}
      {...(full ? {} : width.props)}
      aria-label={t('note.title')}
      onKeyDown={(e) => {
        if (!isReadingKey(e, MAC)) return;
        e.preventDefault();
        toggleReading();
      }}
    >
      {!full && (
        <ResizeHandle onChange={width.onChange} onReset={width.onReset} label={t('action.resizePanel')} />
      )}
      <div className="c-panel__head">
        <span title={path}>{notePath ? title : t('explorer.open')}</span>
        {ed.file && (
          <span className="c-row__meta" data-fixed data-save={ed.saveState}>
            {saveLabel}
          </span>
        )}
        <div className="c-panel__actions">
          <div className="c-panel__tools">
            {renderActions?.()}
            {notePath && ed.file && !ed.file.readOnly && <RefineButton refine={refine} t={t} />}
            {notePath && ed.file && !ed.file.readOnly && <TemplateButton tpl={tpl} t={t} />}
            {onClaude && ed.file && <HandleWithClaude notePath={path} onClaude={onClaude} />}
            {renderExplorer && (
              <Button
                variant="ghost"
                icon
                aria-pressed={showExplorer}
                onClick={() => setExplorer(!showExplorer)}
                title={t('explorer.toggle')}
                aria-label={t('explorer.toggle')}
              >
                ▤
              </Button>
            )}
            {notePath && (
              <>
                <Button
                  variant="ghost"
                  aria-pressed={readingOn}
                  onClick={toggleReading}
                  title={`${t('note.readTitle')} (${acceleratorLabel(READING_ACCELERATOR)})`}
                >
                  {t('note.read')}
                </Button>
                <Button
                  variant="ghost"
                  icon
                  aria-pressed={side}
                  onClick={() => setSide(!side)}
                  title={t('note.side')}
                  aria-label={t('note.side')}
                >
                  ☰
                </Button>
                <Button
                  variant="ghost"
                  icon
                  onClick={() => void api.graphOpenNote(path)}
                  title={t('note.openDefault')}
                  aria-label={t('note.openDefault')}
                >
                  ↗
                </Button>
              </>
            )}
          </div>
          {(notePath || renderExplorer) && (
            <Button
              variant="ghost"
              icon
              className="c-panel__more"
              onClick={() => void openMore()}
              title={t('action.more')}
              aria-label={t('action.more')}
            >
              ⋯
            </Button>
          )}
          <Button
            variant="ghost"
            icon
            aria-pressed={full}
            onClick={onToggleFull}
            title={full ? t('note.full.exit') : t('note.full.enter')}
            aria-label={full ? t('note.full.exit') : t('note.full.enter')}
          >
            ⤢
          </Button>
          <Button
            variant="ghost"
            icon
            onClick={onClose}
            title={t('action.close')}
            aria-label={t('action.close')}
          >
            ×
          </Button>
        </div>
      </div>
      {/* The editor stays mounted while a note can't be opened, so the next note opens in the same view. */}
      {!showExplorer && (ed.unavailable || !notePath) && (
        <EmptyState
          title={notePath ? t('note.unavailable') : t('explorer.empty')}
          path={notePath ?? undefined}
        />
      )}
      <NoteEditor
        hostRef={setHost}
        hidden={ed.unavailable || !notePath}
        explorer={showExplorer ? renderExplorer?.({ flush: ed.save }) : undefined}
        placeholder={
          <EmptyState
            title={notePath ? t('note.unavailable') : t('explorer.empty')}
            path={notePath ?? undefined}
          />
        }
        top={
          notePath && (
            <>
              {renderTop?.(slot)}
              {banner}
              <RefineTop refine={refine} t={t} notePath={path} />
              <TemplateTop tpl={tpl} t={t} />
              {comparing && conflict?.kind === 'changed' && (
                <EditorCompare>
                  {diff ? <DiffView files={[diff]} /> : <EmptyState title={t('note.compareTooLarge')} />}
                </EditorCompare>
              )}
            </>
          )
        }
        side={
          side ? (
            <>
              <EditorSection title={t('note.backlinks')} empty={t('note.none')}>
                {backlinks.map((b) => (
                  <EditorItem
                    key={b.id}
                    label={b.label}
                    detail={b.detail}
                    title={b.path}
                    onClick={() => onOpenNote(b.path)}
                  />
                ))}
              </EditorSection>
              <EditorSection title={t('note.mentions')} empty={t('note.none')}>
                {mentions.map((m) =>
                  renderMention && node ? (
                    <Fragment key={m.id}>
                      {renderMention({
                        mention: m,
                        title: node.label,
                        path,
                        onOpen: () => onOpenNote(m.path),
                      })}
                    </Fragment>
                  ) : (
                    <EditorItem
                      key={m.id}
                      label={m.label}
                      title={m.path}
                      onClick={() => onOpenNote(m.path)}
                    />
                  ),
                )}
              </EditorSection>
              <EditorSection title={t('note.outline')} empty={t('note.outlineEmpty')}>
                {headings.map((h) => (
                  <EditorItem
                    key={`${h.line}`}
                    label={h.text}
                    level={h.level - 1}
                    onClick={() => ed.goToLine(h.line)}
                  />
                ))}
              </EditorSection>
              {renderSide?.(slot)}
              {renderLinks?.({ nodeId: node?.id, snapshot, status })}
            </>
          ) : undefined
        }
      />
    </aside>
  );
}

/**
 * The outline + links column: on by default, in the panel too — the notes linking here are what people use every
 * day, and hidden behind ☰ nobody found them. The choice is remembered.
 */
const SIDE_KEY = 'aquila.note.side';
function readSide(): boolean {
  try {
    return localStorage.getItem(SIDE_KEY) !== '0';
  } catch {
    return true;
  }
}
function writeSide(on: boolean): void {
  try {
    localStorage.setItem(SIDE_KEY, on ? '1' : '0');
  } catch {
    // not remembered: on again next time
  }
}

/** T83: the file explorer column: off until turned on (or the "Note explorer" command), remembered. */
const EXPLORER_KEY = 'aquila.note.explorer';
function readExplorer(): boolean {
  try {
    return localStorage.getItem(EXPLORER_KEY) === '1';
  } catch {
    return false;
  }
}
function writeExplorer(on: boolean): void {
  try {
    localStorage.setItem(EXPLORER_KEY, on ? '1' : '0');
  } catch {
    // not remembered
  }
}
