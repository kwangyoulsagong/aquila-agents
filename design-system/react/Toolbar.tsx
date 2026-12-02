import type { ReactNode } from 'react';

/**
 * `.c-toolbar` — the title band above the tab bar (level with the sidebar's top band): panel buttons at the end, a
 * drag region elsewhere. Always drawn, empty too, so the bands line up with nothing open.
 */
export function Toolbar({ children }: { children?: ReactNode }) {
  return <div className="c-toolbar">{children}</div>;
}
