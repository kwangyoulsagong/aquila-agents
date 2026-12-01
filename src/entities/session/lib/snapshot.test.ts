import { describe, expect, it } from 'vitest';
import { snapshotText, type BufferLike } from './snapshot';

const buffer = (rows: [string, boolean?][]): BufferLike => ({
  length: rows.length,
  getLine: (y) => {
    const r = rows[y];
    return r && { isWrapped: !!r[1], translateToString: () => r[0] };
  },
});

describe('snapshotText', () => {
  it('joins wrapped rows and drops trailing blank lines', () => {
    expect(snapshotText(buffer([['$ echo '], ['hello', true], ['hello'], [''], ['  ']]))).toBe(
      '$ echo hello\nhello',
    );
  });

  it('keeps the newest lines', () => {
    expect(snapshotText(buffer([['a'], ['b'], ['c']]), 2)).toBe('b\nc');
    expect(snapshotText(buffer([]))).toBe('');
  });

  it('keeps blank lines in the middle and wrapped lines across the cut', () => {
    const rows: [string, boolean?][] = [['old'], ['x'], ['', false], ['long-', false], ['line', true], ['end'], ['']];
    expect(snapshotText(buffer(rows), 3)).toBe('\nlong-line\nend');
    expect(snapshotText(buffer(rows), 10)).toBe('old\nx\n\nlong-line\nend');
  });

  it('reads only the rows it keeps, not the whole scrollback', () => {
    let reads = 0;
    const big: BufferLike = {
      length: 10_000,
      getLine: (y) => {
        reads++;
        return { isWrapped: false, translateToString: () => `row ${y}` };
      },
    };
    const text = snapshotText(big, 2000);
    expect(text.split('\n')).toHaveLength(2000);
    expect(text.endsWith('row 9999')).toBe(true);
    expect(reads).toBe(2000);
  });
});
