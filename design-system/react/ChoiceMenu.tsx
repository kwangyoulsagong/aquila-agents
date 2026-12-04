import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface ChoiceOption {
  id: string;
  title: string;
  /** One line on what happens (what it opens, what it costs). */
  description: string;
}

/**
 * `.c-choice` — a trigger (the caller's button, with `aria-expanded`) and, while `open`, a popover of a few choices,
 * each a title and one line of description. ↑/↓ move, Enter picks, Esc or a click outside closes. The first choice
 * takes focus when it opens; closing gives focus back to the trigger.
 */
export function ChoiceMenu({
  label,
  open,
  options,
  onPick,
  onClose,
  children,
}: {
  label: string;
  open: boolean;
  options: readonly ChoiceOption[];
  onPick: (id: string) => void;
  onClose: () => void;
  /** The trigger button. */
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const outside = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', outside, true);
    return () => document.removeEventListener('mousedown', outside, true);
  }, [open, onClose]);
  const close = () => {
    onClose();
    box.current?.querySelector<HTMLButtonElement>('button')?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menu.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
  };
  return (
    <div className="c-choice" ref={box}>
      {children}
      {open && (
        <div className="c-choice__menu" role="menu" aria-label={label} ref={menu} onKeyDown={onKeyDown}>
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="menuitem"
              className="c-choice__item"
              onClick={() => {
                onClose();
                onPick(o.id);
              }}
            >
              <span className="c-choice__title">{o.title}</span>
              <span className="c-choice__desc">{o.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
