/**
 * T70: the lite history scan (titles, edited files, `@mentions`) in a short-lived child process. Reading every
 * transcript (hundreds of MB) leaves the reading process hundreds of MB bigger for good — the allocator keeps it,
 * even for a worker thread — so the scan runs in its own process that exits when done. The parse cache (small
 * without message text) comes back and goes to the next scan, so only changed transcripts are read again.
 *
 * The cache is also kept on disk (`~/.aquila/graph/scan-cache.json`), so a launch reads only the transcripts that
 * changed since the last scan instead of all of them (thousands of transcripts took ~6 s cold).
 *
 * This file is also the child's entry: Electron's `utilityProcess` gives it a `process.parentPort`.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Config, HistoryEntry } from '../../src/shared/api/types';
import { HistoryIndex, type CacheItem, type SessionWork } from '../history';

export interface WorkScanResult {
  entries: HistoryEntry[];
  work: SessionWork[];
}

export interface WorkScanIn {
  config: Config;
  cache: [string, CacheItem][];
}

export type WorkScanOut = (WorkScanResult & { cache: [string, CacheItem][] }) | { error: string };

/** One scan, as the child runs it (also used directly in tests). */
export async function scanWork(input: WorkScanIn): Promise<WorkScanOut> {
  try {
    const index = new HistoryIndex(undefined, undefined, { lite: true });
    index.loadCache(input.cache);
    const list = await index.list(input.config);
    return { entries: list.entries, work: index.work(), cache: index.cacheEntries() };
  } catch (e) {
    return { error: String(e) };
  }
}

interface ParentPort {
  once(event: 'message', cb: (e: { data: WorkScanIn }) => void): void;
  postMessage(m: WorkScanOut): void;
}
const parentPort = (process as unknown as { parentPort?: ParentPort }).parentPort;
if (parentPort)
  parentPort.once('message', (e) => {
    void scanWork(e.data).then((out) => {
      parentPort.postMessage(out);
      setTimeout(() => process.exit(0), 50);
    });
  });

/** Where the parse cache is kept between launches, and what makes a saved one stale. */
export interface ScanCacheStore {
  file: string;
  /** The app's version: a cache saved by another version is dropped (its parse may differ). */
  version: string;
}

/** Runs scans one at a time (each in a fresh process via `run`), keeping the parse cache between them. */
export class WorkScanner {
  private cache: [string, CacheItem][] = [];
  private running: Promise<WorkScanResult> | null = null;
  private loaded = false;
  private saving: Promise<void> = Promise.resolve();

  constructor(
    private run: (input: WorkScanIn) => Promise<WorkScanOut>,
    private store?: ScanCacheStore,
  ) {}

  scan(config: Config): Promise<WorkScanResult> {
    this.load();
    this.running ??= this.run({ config, cache: this.cache })
      .then((m) => {
        if ('error' in m) throw new Error(m.error);
        this.cache = m.cache;
        this.save();
        return { entries: m.entries, work: m.work };
      })
      .finally(() => (this.running = null));
    return this.running;
  }

  /** Waits for the last write (tests, quit). */
  flush(): Promise<void> {
    return this.saving;
  }

  private load(): void {
    if (this.loaded || !this.store) return;
    this.loaded = true;
    try {
      const raw = JSON.parse(fs.readFileSync(this.store.file, 'utf8')) as {
        version?: unknown;
        cache?: unknown;
      };
      if (raw.version === this.store.version && Array.isArray(raw.cache))
        this.cache = raw.cache as [string, CacheItem][];
    } catch {
      // No cache yet, or unreadable: the first scan reads everything, as before.
    }
  }

  /** Written whole to a temp file and renamed over, so a crash mid-write never leaves half a cache. */
  private save(): void {
    const store = this.store;
    if (!store) return;
    const body = JSON.stringify({ version: store.version, cache: this.cache });
    this.saving = this.saving.then(async () => {
      const tmp = `${store.file}.${process.pid}.tmp`;
      try {
        await fs.promises.mkdir(path.dirname(store.file), { recursive: true });
        await fs.promises.writeFile(tmp, body);
        await fs.promises.rename(tmp, store.file);
      } catch {
        await fs.promises.rm(tmp, { force: true }).catch(() => undefined);
      }
    });
  }
}
