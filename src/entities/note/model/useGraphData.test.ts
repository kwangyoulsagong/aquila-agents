import { describe, expect, it } from 'vitest';
import { typingHold } from './useGraphData';

describe('typingHold', () => {
  const quiet = 1500;
  it('holds a due refetch while keys are going, until a pause', () => {
    // Last key 200 ms ago, version wanted 3 s ago: wait out the rest of the quiet time.
    expect(typingHold(10_000, 9_800, 7_000, quiet)).toBe(1300);
  });
  it('does not hold when idle, or past the cap', () => {
    expect(typingHold(10_000, 0, 7_000, quiet)).toBe(0);
    expect(typingHold(10_000, 8_000, 7_000, quiet)).toBe(0);
    expect(typingHold(40_000, 39_900, 9_000, quiet)).toBe(0);
  });
  it('never holds beyond 30 s after the version was first wanted', () => {
    expect(typingHold(38_900, 38_800, 10_000, quiet)).toBe(1100);
    expect(typingHold(39_500, 39_400, 10_000, quiet)).toBe(500);
  });
});
