import { describe, expect, it } from 'vitest';
import { isEnter } from './keys';

describe('isEnter', () => {
  it('is a plain Enter', () => {
    expect(isEnter({ key: 'Enter', keyCode: 13, nativeEvent: { isComposing: false } })).toBe(true);
  });
  it('is not the Enter that ends an IME composition', () => {
    expect(isEnter({ key: 'Enter', keyCode: 13, nativeEvent: { isComposing: true } })).toBe(false);
    expect(isEnter({ key: 'Enter', keyCode: 229 })).toBe(false);
  });
  it('is not another key', () => {
    expect(isEnter({ key: 'a' })).toBe(false);
  });
});
