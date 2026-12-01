/**
 * Enter that means "submit": not the Enter that finishes a Korean (or other IME) composition. Without this, typing
 * a Korean word and pressing Enter submitted before the last syllable was committed — the field saved part of the
 * word ("레이아웃" → "레이아") and closed, and it only worked on the second try.
 */
export function isEnter(e: { key: string; keyCode?: number; nativeEvent?: { isComposing?: boolean } }): boolean {
  return e.key === 'Enter' && !e.nativeEvent?.isComposing && e.keyCode !== 229;
}
