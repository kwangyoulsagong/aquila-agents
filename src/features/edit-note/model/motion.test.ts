import { describe, expect, it } from 'vitest';
import { isSvgSrc } from './livePreview';

describe('isSvgSrc', () => {
  it('is an SVG file served by the app, whatever its query', () => {
    expect(isSvgSrc('aquila-note://local/%2Fn%2Fattachments%2Ftiles.svg')).toBe(true);
    expect(isSvgSrc('aquila-note://local/%2Fn%2Fa.SVG?run=2')).toBe(true);
    expect(isSvgSrc('aquila-note://local/%2Fn%2Fa.png')).toBe(false);
    expect(isSvgSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  });
});
