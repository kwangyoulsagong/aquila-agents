import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from 'react';
import { Button, EditorAsk, EditorBanner, Textarea } from '@design-system/react';
import { api, type ContextMenuItem, type RefineMode } from '@/shared/api';
import type { Translate } from '@/shared/i18n';
import type { useRefine } from './useRefine';

type Refine = ReturnType<typeof useRefine>;
const MODES: Exclude<RefineMode, 'custom'>[] = ['polish', 'concise', 'spelling', 'structure'];

/** The menu items of "AI": refine at once (each mode), or Ask; for a part or for the whole note. */
export function refineMenu(t: Translate, scope: 'part' | 'both'): ContextMenuItem[] {
  const group = (whole: boolean): ContextMenuItem[] => [
    ...MODES.map((m) => ({ id: `refine:${m}:${whole ? 'note' : 'part'}`, label: t(`note.ai.${m}`) })),
    { separator: true },
    { id: `ask:${whole ? 'note' : 'part'}`, label: t('note.ai.ask') },
  ];
  if (scope === 'part') return group(false);
  return [
    { label: t('note.ai.forPart'), submenu: group(false) },
    { label: t('note.ai.forNote'), submenu: group(true) },
  ];
}

/** Runs a picked `refineMenu` item. False: it wasn't one. */
export function runRefineItem(refine: Refine, id: string | null): boolean {
  const ask = /^ask:(part|note)$/.exec(id ?? '');
  if (ask) {
    refine.openChat(ask[1] === 'note');
    return true;
  }
  const m = /^refine:(\w+):(part|note)$/.exec(id ?? '');
  if (!m || !MODES.includes(m[1] as Exclude<RefineMode, 'custom'>)) return false;
  void refine.refineNow(m[1] as Exclude<RefineMode, 'custom'>, m[2] === 'note');
  return true;
}

/** The "AI" button in the editor's head. */
export function RefineButton({ refine, t, disabled }: { refine: Refine; t: Translate; disabled?: boolean }) {
  return (
    <Button
      variant="ghost"
      disabled={disabled || refine.busy}
      title={t('note.ai.hint')}
      onClick={() => void api.showContextMenu(refineMenu(t, 'both')).then((id) => runRefineItem(refine, id))}
    >
      {t('note.ai')}
    </Button>
  );
}

/** Across the top of the text: working / done (Undo) / error, and Ask's chat when it's open. */
export function RefineTop({ refine, t, notePath }: { refine: Refine; t: Translate; notePath: string }) {
  return (
    <>
      {refine.busy && !refine.chat && <EditorBanner>{t('note.ai.busy')}</EditorBanner>}
      {!refine.busy && refine.done?.kind === 'applied' && !refine.chat && (
        <EditorBanner
          actions={
            <>
              <Button variant="ghost" onClick={refine.done.undo}>
                {t('note.ai.undo')}
              </Button>
              <Button variant="ghost" icon onClick={refine.dismiss} aria-label={t('action.close')}>
                ×
              </Button>
            </>
          }
        >
          {t('note.ai.applied')}
        </EditorBanner>
      )}
      {refine.done?.kind === 'error' && (
        <EditorBanner
          tone="warn"
          actions={
            <Button variant="ghost" icon onClick={refine.dismiss} aria-label={t('action.close')}>
              ×
            </Button>
          }
        >
          {refine.done.message}
        </EditorBanner>
      )}
      {refine.chat && <AskChat refine={refine} t={t} notePath={notePath} />}
    </>
  );
}

function AskChat({ refine, t, notePath }: { refine: Refine; t: Translate; notePath: string }) {
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => box.current?.focus(), []);
  const chat = refine.chat!;

  const attach = async (files: File[]) => {
    for (const f of files.filter((x) => x.type.startsWith('image/'))) {
      const rel = await api.noteAttach(
        notePath,
        new Uint8Array(await f.arrayBuffer()),
        f.type.split('/')[1] ?? '',
      );
      if (rel) setImages((l) => [...l, rel]);
    }
  };
  const send = () => {
    if (refine.busy || (!text.trim() && !images.length)) return;
    void refine.send(text, images);
    setText('');
    setImages([]);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, ⇧Enter is a new line; never while Hangul is still composing.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      send();
    } else if (e.key === 'Escape' && !e.nativeEvent.isComposing) refine.closeChat();
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    void attach(files);
  };
  const onDrop = (e: DragEvent<HTMLTextAreaElement>) => {
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    void attach(files);
  };

  return (
    <EditorAsk
      label={t('note.ai.askTitle')}
      messages={[
        {
          role: 'assistant',
          text: t(chat.whole ? 'note.ai.askIntroNote' : 'note.ai.askIntroPart'),
        },
        ...chat.messages.map((m) => ({
          role: m.role,
          text: m.role === 'assistant' && !m.text ? t('note.ai.changed') : m.text,
        })),
      ]}
      busy={refine.busy ? t('note.ai.busy') : undefined}
      input={
        <Textarea
          ref={box}
          rows={2}
          value={text}
          placeholder={
            images.length ? t('note.ai.attached', { n: String(images.length) }) : t('note.ai.placeholder')
          }
          aria-label={t('note.ai.askTitle')}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          onPaste={onPaste}
          onDrop={onDrop}
        />
      }
      actions={
        <>
          {refine.done?.kind === 'applied' && (
            <Button variant="ghost" onClick={refine.done.undo} disabled={refine.busy}>
              {t('note.ai.undo')}
            </Button>
          )}
          <Button variant="primary" onClick={send} disabled={refine.busy || (!text.trim() && !images.length)}>
            {t('note.ai.send')}
          </Button>
          <Button variant="ghost" icon onClick={refine.closeChat} aria-label={t('action.close')}>
            ×
          </Button>
        </>
      }
    />
  );
}
