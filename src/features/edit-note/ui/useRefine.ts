import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type RefineMode } from '@/shared/api';
import type { RefineRange } from '../model/refine';

// "Refine with AI" in the editor. Refine: one click, the text is rewritten and put in at once (Undo, or ⌘Z, takes it
// back). Ask: a chat over the same text — each message rewrites it again (or just answers), images can be attached.
// The text being worked on follows each rewrite; if it is edited meanwhile, the next turn stops and says so.

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface RefineState {
  /** A run is going. */
  busy: boolean;
  /** The last thing done, for the banner: a rewrite (undoable), or an error. */
  done: { kind: 'applied'; undo: () => void } | { kind: 'error'; message: string } | null;
  /** Ask is open: the chat, and whether it works on the whole note or a part. */
  chat: { whole: boolean; messages: ChatMessage[] } | null;
}

interface Editor {
  path: string;
  refineRange: (whole: boolean) => RefineRange | null;
  replaceRange: (r: RefineRange, next: string) => RefineRange | null;
}

type ErrorKey = 'none' | 'changed' | 'tooLong' | 'failed';

export function useRefine(ed: Editor, errorText: (k: ErrorKey, detail?: string) => string) {
  const [state, setState] = useState<RefineState>({ busy: false, done: null, chat: null });
  /** What the chat works on (follows each rewrite). */
  const range = useRef<RefineRange | null>(null);
  const run = useRef(0);
  // Another note: start over.
  useEffect(() => {
    range.current = null;
    run.current++;
    setState({ busy: false, done: null, chat: null });
  }, [ed.path]);

  /** Puts `next` in for `r`; the undo puts the old text back if the new one is still there. */
  const apply = useCallback(
    (r: RefineRange, next: string): RefineRange | null => {
      const placed = ed.replaceRange(r, next);
      if (!placed) return null;
      const undo = () => {
        if (ed.replaceRange(placed, r.text)) {
          range.current = r;
          setState((s) => ({ ...s, done: null }));
        }
      };
      setState((s) => ({ ...s, done: { kind: 'applied', undo } }));
      return placed;
    },
    [ed],
  );

  /** Refine at once: the selection or paragraph, or the whole note. */
  const refineNow = useCallback(
    async (mode: Exclude<RefineMode, 'custom'>, whole: boolean) => {
      const r = ed.refineRange(whole);
      if (!r) return setState((s) => ({ ...s, done: { kind: 'error', message: errorText('none') } }));
      const id = ++run.current;
      setState((s) => ({ ...s, busy: true, done: null }));
      const res = await api.noteRefine({ text: r.text, mode, whole, notePath: ed.path });
      if (id !== run.current) return;
      setState((s) => ({ ...s, busy: false }));
      if ('error' in res)
        return setState((s) => ({
          ...s,
          done: { kind: 'error', message: errorText(res.error === 'empty' ? 'none' : res.error, res.detail) },
        }));
      if (res.text && !apply(r, res.text))
        setState((s) => ({ ...s, done: { kind: 'error', message: errorText('changed') } }));
    },
    [ed, apply, errorText],
  );

  /** Opens Ask over the selection or paragraph (or the whole note). */
  const openChat = useCallback(
    (whole: boolean) => {
      const r = ed.refineRange(whole);
      if (!r) return setState((s) => ({ ...s, done: { kind: 'error', message: errorText('none') } }));
      range.current = r;
      setState((s) => ({ ...s, done: null, chat: { whole, messages: [] } }));
    },
    [ed, errorText],
  );

  const closeChat = useCallback(() => {
    run.current++;
    range.current = null;
    setState((s) => ({ ...s, busy: false, chat: null }));
  }, []);

  /** One chat turn: what the user typed (and the images attached, by path). */
  const send = useCallback(
    async (message: string, images: string[]) => {
      const chat = state.chat;
      const r = range.current;
      if (!chat || !r || (!message.trim() && !images.length)) return;
      const ask = [message.trim(), ...images.map((p) => `[attached image: ${p}]`)].filter(Boolean).join('\n');
      const history = chat.messages;
      const id = ++run.current;
      setState((s) => ({
        ...s,
        busy: true,
        done: null,
        chat: s.chat && { ...s.chat, messages: [...s.chat.messages, { role: 'user', text: ask }] },
      }));
      const res = await api.noteRefine({
        text: r.text,
        mode: 'custom',
        instruction: ask,
        history,
        whole: chat.whole,
        notePath: ed.path,
      });
      if (id !== run.current) return;
      let reply: string;
      if ('error' in res) reply = errorText(res.error === 'empty' ? 'none' : res.error, res.detail);
      else {
        reply = res.reply ?? '';
        if (res.text) {
          const placed = apply(r, res.text);
          if (placed) range.current = placed;
          else reply = errorText('changed');
        }
      }
      setState((s) => ({
        ...s,
        busy: false,
        chat: s.chat && { ...s.chat, messages: [...s.chat.messages, { role: 'assistant', text: reply }] },
      }));
    },
    [state.chat, ed.path, apply, errorText],
  );

  const dismiss = useCallback(() => setState((s) => ({ ...s, done: null })), []);

  return { ...state, refineNow, openChat, closeChat, send, dismiss };
}
