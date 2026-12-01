import { useEffect, useState } from 'react';
import { Button, Dialog, Field, Input } from '@design-system/react';
import { api, type NoteFsError } from '@/shared/api';
import { useT } from '@/shared/i18n';
import { notePath, type NoteFolder } from '../model/newNote';

/**
 * A new note from the Map, in the folder you're looking at: a name, then the same create as the note explorer
 * (`noteFsCreateNote`: the source's template, never over a file), then the note opens in the editor.
 */
export function NewNoteDialog({
  target,
  onClose,
  onOpenNote,
}: {
  /** Where it goes; null = closed. */
  target: NoteFolder | null;
  onClose: () => void;
  onOpenNote: (path: string) => void;
}) {
  const t = useT();
  const [name, setName] = useState('');
  const [error, setError] = useState<NoteFsError | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setName('');
    setError(null);
    setBusy(false);
  }, [target]);

  const create = async () => {
    const title = name.trim();
    if (!target || !title || busy) return;
    setBusy(true);
    const res = await api.noteFsCreateNote(target.sourceId, target.folder, title);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onClose();
    onOpenNote(notePath(target.root, res.rel));
  };

  return (
    <Dialog
      open={!!target}
      title={t('graph.newNote.title')}
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('action.cancel')}
          </Button>
          <Button variant="primary" onClick={() => void create()} disabled={!name.trim() || busy}>
            {t('graph.newNote.create')}
          </Button>
        </>
      }
    >
      <Field
        label={t('graph.newNote.name')}
        hint={t('graph.newNote.where', {
          folder: target?.folder ? `${target.folder}/` : t('graph.newNote.top'),
        })}
        {...(error ? { warning: t(`explorer.error.${error}`) } : {})}
      >
        <Input
          autoFocus
          value={name}
          placeholder={t('graph.newNote.placeholder')}
          onChange={(e) => {
            setName(e.currentTarget.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            // Korean IME: the Enter that ends a composition isn't a submit.
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) void create();
          }}
        />
      </Field>
    </Dialog>
  );
}
