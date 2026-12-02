import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import type { EditorView } from '@codemirror/view';
import { Button, EditorBanner, Input } from '@design-system/react';
import { api } from '@/shared/api';
import type { Translate } from '@/shared/i18n';
import { templateChange } from '../model/template';

// Templates in the editor: put one of the source's templates into this note, or save this note as a template
// (several, by name). The same templates make new notes (the source's settings list and edit them).

type Done = { kind: 'saved' | 'inserted'; name: string } | { kind: 'failed' } | null;

export function useTemplates(path: string, view: React.RefObject<EditorView | null>, editable: boolean) {
  const [naming, setNaming] = useState(false);
  const [done, setDone] = useState<Done>(null);
  useEffect(() => {
    setNaming(false);
    setDone(null);
  }, [path]);

  const insert = useCallback(
    async (id: string, name: string) => {
      const v = view.current;
      if (!v || !editable) return;
      const text = await api.vaultTemplateText(path, id, v.state.doc.toString());
      if (text === null || view.current !== v) return;
      const change = templateChange(v.state, text);
      v.dispatch({
        changes: change,
        selection: { anchor: change.from + change.insert.length },
        userEvent: 'input.template',
        scrollIntoView: true,
      });
      v.focus();
      setDone({ kind: 'inserted', name });
    },
    [path, view, editable],
  );

  const save = useCallback(
    async (name: string) => {
      const v = view.current;
      if (!v || !name.trim()) return;
      const list = await api.vaultSaveTemplate(path, name.trim(), v.state.doc.toString());
      setNaming(false);
      setDone(list ? { kind: 'saved', name: name.trim() } : { kind: 'failed' });
    },
    [path, view],
  );

  /** The button's menu: each template (insert), then "save this note as a template". */
  const openMenu = useCallback(
    async (t: Translate) => {
      const info = await api.vaultNoteInfo(path);
      const templates = info?.templates ?? [];
      const id = await api.showContextMenu([
        ...(templates.length
          ? templates.map((x) => ({ id: `tpl:${x.id}`, label: x.name, enabled: editable }))
          : [{ id: 'none', label: t('note.tpl.none'), enabled: false }]),
        { separator: true },
        { id: 'save', label: t('note.tpl.save'), enabled: !!info },
      ]);
      if (id === 'save') setNaming(true);
      else if (id?.startsWith('tpl:')) {
        const tpl = templates.find((x) => `tpl:${x.id}` === id);
        if (tpl) await insert(tpl.id, tpl.name);
      }
    },
    [path, editable, insert],
  );

  return { naming, done, openMenu, save, cancel: () => setNaming(false), dismiss: () => setDone(null) };
}

type Templates = ReturnType<typeof useTemplates>;

export function TemplateButton({ tpl, t }: { tpl: Templates; t: Translate }) {
  return (
    <Button variant="ghost" title={t('note.tpl.hint')} onClick={() => void tpl.openMenu(t)}>
      {t('note.tpl')}
    </Button>
  );
}

/** Across the top of the text: the name box while saving, then what was done. */
export function TemplateTop({ tpl, t }: { tpl: Templates; t: Translate }) {
  if (tpl.naming) return <NameBox tpl={tpl} t={t} />;
  if (!tpl.done) return null;
  const close = (
    <Button variant="ghost" icon onClick={tpl.dismiss} aria-label={t('action.close')}>
      ×
    </Button>
  );
  if (tpl.done.kind === 'failed')
    return (
      <EditorBanner tone="warn" actions={close}>
        {t('note.tpl.failed')}
      </EditorBanner>
    );
  return (
    <EditorBanner actions={close}>
      {t(tpl.done.kind === 'saved' ? 'note.tpl.saved' : 'note.tpl.inserted', { name: tpl.done.name })}
    </EditorBanner>
  );
}

function NameBox({ tpl, t }: { tpl: Templates; t: Translate }) {
  const [name, setName] = useState('');
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') void tpl.save(name);
    else if (e.key === 'Escape') tpl.cancel();
  };
  return (
    <EditorBanner
      actions={
        <>
          <Button variant="primary" disabled={!name.trim()} onClick={() => void tpl.save(name)}>
            {t('action.save')}
          </Button>
          <Button variant="ghost" onClick={tpl.cancel}>
            {t('action.cancel')}
          </Button>
        </>
      }
    >
      <Input
        autoFocus
        value={name}
        placeholder={t('note.tpl.name')}
        aria-label={t('note.tpl.name')}
        title={t('note.tpl.nameHint')}
        maxLength={80}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={onKey}
      />
    </EditorBanner>
  );
}
