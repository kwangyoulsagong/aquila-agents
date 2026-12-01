// Stall log: when the app freezes for a moment (typing stops, then catches up), which side was blocked and for how
// long. ~/.aquila/stalls.log, one line per stall of STALL_MS or more, rotated at 256 KB (one backup). Off in smoke
// and capture runs. A debugging aid for "it lags sometimes": cheap enough to leave on.
//   main      — the main process's event loop (it relays every keystroke and all pty output)
//   renderer  — a long task on the window's one thread (it draws the terminals and the editor)
import fs from 'node:fs';
import path from 'node:path';
import { APP_DIR } from './config';

/** Shorter stalls aren't felt while typing; logging them would only be noise. */
export const STALL_MS = 200;
const TICK_MS = 100;
const LOG_PATH = path.join(APP_DIR, 'stalls.log');
const MAX_BYTES = 256 * 1024;

const enabled = !process.env.AQUILA_SMOKE && !process.env.AQUILA_CAPTURE;
let size = -1;

export function logStall(side: 'main' | 'renderer', ms: number, detail = ''): void {
  if (!enabled || !Number.isFinite(ms) || ms < STALL_MS) return;
  try {
    if (size < 0) size = fs.existsSync(LOG_PATH) ? fs.statSync(LOG_PATH).size : 0;
    if (size > MAX_BYTES) {
      fs.renameSync(LOG_PATH, `${LOG_PATH}.1`);
      size = 0;
    }
    const line = `${new Date().toISOString()} ${side} ${Math.round(ms)}ms${detail ? ` ${detail.slice(0, 200)}` : ''}\n`;
    fs.mkdirSync(APP_DIR, { recursive: true });
    fs.appendFileSync(LOG_PATH, line);
    size += Buffer.byteLength(line);
  } catch {
    // debugging aid only
  }
}

/** How late a tick ran past its due time (ms), or 0. Exported for tests. */
export function lateBy(expectedAt: number, now: number): number {
  return Math.max(0, now - expectedAt);
}

/** Watches the main process's event loop: a tick that runs STALL_MS late means something blocked it. */
export function watchMainStalls(): void {
  if (!enabled) return;
  let due = Date.now() + TICK_MS;
  setInterval(() => {
    const now = Date.now();
    const late = lateBy(due, now);
    // A sleeping Mac also makes ticks late: a gap of minutes isn't a stall.
    if (late >= STALL_MS && late < 60_000) logStall('main', late);
    due = now + TICK_MS;
  }, TICK_MS).unref();
}
