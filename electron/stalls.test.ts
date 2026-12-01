import { describe, expect, it } from 'vitest';
import { lateBy, STALL_MS } from './stalls';

describe('stall watch', () => {
  it('measures how late a tick ran', () => {
    expect(lateBy(1000, 1050)).toBe(50);
    expect(lateBy(1000, 990)).toBe(0);
    expect(lateBy(1000, 1000 + STALL_MS)).toBe(STALL_MS);
  });
});
