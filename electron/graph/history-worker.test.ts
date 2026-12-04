import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Config } from '../../src/shared/api/types';
import type { CacheItem } from '../history';
import { WorkScanner, type WorkScanIn } from './history-worker';

const config = { projects: [] } as unknown as Config;
const item = (mtimeMs: number): CacheItem => ({ mtimeMs, size: 10, parsed: null });

describe('WorkScanner scan cache on disk', () => {
  const dirs: string[] = [];
  const tmp = () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aquila-scan-cache-'));
    dirs.push(d);
    return path.join(d, 'graph', 'scan-cache.json');
  };
  afterEach(() => dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

  it('starts the next launch from the cache the last one saved', async () => {
    const file = tmp();
    const first = new WorkScanner(async () => ({ entries: [], work: [], cache: [['/a.jsonl', item(1)]] }), {
      file,
      version: '1.7.0',
    });
    await first.scan(config);
    await first.flush();

    const seen: WorkScanIn[] = [];
    const next = new WorkScanner(
      async (input) => {
        seen.push(input);
        return { entries: [], work: [], cache: input.cache };
      },
      { file, version: '1.7.0' },
    );
    await next.scan(config);
    expect(seen[0].cache).toEqual([['/a.jsonl', item(1)]]);
  });

  it('drops a cache saved by another version, and an unreadable one', async () => {
    const file = tmp();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ version: '1.6.0', cache: [['/a.jsonl', item(1)]] }));
    const seen: WorkScanIn[] = [];
    const run = async (input: WorkScanIn) => {
      seen.push(input);
      return { entries: [], work: [], cache: [] };
    };
    await new WorkScanner(run, { file, version: '1.7.0' }).scan(config);
    fs.writeFileSync(file, '{ not json');
    await new WorkScanner(run, { file, version: '1.7.0' }).scan(config);
    expect(seen.map((s) => s.cache)).toEqual([[], []]);
  });

  it('keeps working without a store, and a failed scan saves nothing', async () => {
    const file = tmp();
    const failing = new WorkScanner(async () => ({ error: 'boom' }), { file, version: '1' });
    await expect(failing.scan(config)).rejects.toThrow('boom');
    await failing.flush();
    expect(fs.existsSync(file)).toBe(false);
    const bare = new WorkScanner(async () => ({ entries: [], work: [], cache: [] }));
    await expect(bare.scan(config)).resolves.toEqual({ entries: [], work: [] });
  });
});
