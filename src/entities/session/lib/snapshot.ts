// Plain-text snapshot of a terminal (T21): what a tab shows read-only after a relaunch when it can't resume.
// Plain text on purpose — replaying raw escape sequences from the middle of a TUI's output draws garbage.

/** The part of xterm's `IBuffer` this needs (kept minimal so it's testable without a DOM). */
export interface BufferLike {
  length: number;
  getLine(y: number): { isWrapped: boolean; translateToString(trimRight?: boolean): string } | undefined;
}

/** Lines kept per snapshot (the newest). */
export const SNAPSHOT_LINES = 2000;
/** How often changed terminals are snapshotted (ms); slower in power-saver mode. */
export const SNAPSHOT_MS = 10_000;
export const SNAPSHOT_SAVER_MS = 30_000;

/**
 * The buffer's last `maxLines` logical lines (wrapped rows joined), trailing blank lines dropped.
 *
 * Read from the end and stop once there are enough: it runs every few seconds for every terminal that got output,
 * on the renderer thread that also draws your typing, and a full scrollback is 5,000–10,000 rows. Converting all of
 * them to keep the last 2,000 lines stalled typing (in the terminal and the editor) for a moment on each round.
 */
export function snapshotText(buffer: BufferLike, maxLines = SNAPSHOT_LINES): string {
  const lines: string[] = []; // newest first
  let pending = ''; // wrapped rows of the logical line being built, read bottom-up
  let skipping = true; // trailing blank lines
  for (let y = buffer.length - 1; y >= 0 && lines.length < maxLines; y--) {
    const line = buffer.getLine(y);
    if (!line) continue;
    pending = line.translateToString(true) + pending;
    // A wrapped row continues the one above: keep reading up until the row that starts this logical line.
    if (line.isWrapped && y > 0) continue;
    if (skipping && !pending.trim()) {
      pending = '';
      continue;
    }
    skipping = false;
    lines.push(pending);
    pending = '';
  }
  return lines.reverse().join('\n');
}
