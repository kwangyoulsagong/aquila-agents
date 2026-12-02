import { useEffect, type RefObject } from 'react';
import type { EditorView } from '@codemirror/view';
import { api, type ContextMenuItem } from '@/shared/api';
import type { Translate } from '@/shared/i18n';
import { refineMenu, runRefineItem } from './RefineBar';
import type { useRefine } from './useRefine';

/**
 * The text's right-click menu: AI on the selection or paragraph (refine at once, or Ask), then cut / copy / paste.
 * The editor had none (Electron shows no menu of its own).
 */
export function useEditorMenu(
  host: HTMLElement | null,
  view: RefObject<EditorView | null>,
  refine: ReturnType<typeof useRefine>,
  t: Translate,
  editable: boolean,
): void {
  useEffect(() => {
    if (!host) return;
    const onMenu = (e: MouseEvent) => {
      const v = view.current;
      if (!v || !v.contentDOM.contains(e.target as Node)) return;
      e.preventDefault();
      // A right-click outside the selection puts the cursor there (as in any editor).
      const at = v.posAtCoords({ x: e.clientX, y: e.clientY });
      const sel = v.state.selection.main;
      if (at !== null && (sel.empty || at < sel.from || at > sel.to)) v.dispatch({ selection: { anchor: at } });
      const r = v.state.selection.main;
      const items: ContextMenuItem[] = [
        ...(editable && !refine.busy
          ? [{ label: t('note.ai'), submenu: refineMenu(t, 'part') }, { separator: true }]
          : []),
        { id: 'cut', label: t('menu.cut'), enabled: editable && !r.empty },
        { id: 'copy', label: t('menu.copy'), enabled: !r.empty },
        { id: 'paste', label: t('menu.paste'), enabled: editable },
      ];
      void api.showContextMenu(items).then(async (id) => {
        if (runRefineItem(refine, id)) return;
        const cur = view.current;
        if (!cur) return;
        const s = cur.state.selection.main;
        const text = cur.state.sliceDoc(s.from, s.to);
        if (id === 'copy' || id === 'cut') api.copyText(text);
        if (id === 'cut') cur.dispatch({ changes: { from: s.from, to: s.to }, userEvent: 'delete.cut' });
        if (id === 'paste') {
          const clip = await api.clipboardText();
          if (clip) cur.dispatch(cur.state.replaceSelection(clip), { userEvent: 'input.paste' });
        }
        cur.focus();
      });
    };
    host.addEventListener('contextmenu', onMenu);
    return () => host.removeEventListener('contextmenu', onMenu);
  }, [host, view, refine, t, editable]);
}
