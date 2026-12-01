import type { Lang } from '../i18n/ui';

/**
 * Guide media, rebuilt by `npm run capture` in the repo root:
 * - the app's own set (src/features/guide/media, 960×600, small enough to bundle) — used by the docs;
 * - the website set (site/src/captures, the same frames at 1920×1200 and higher quality) — used by the homepage,
 *   whose frames are large on Retina screens. Missing there → the app's file.
 * Every loop (.webm) has a still (.webp) with the same name, used as its poster.
 */
const index = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));

const app = index(
  import.meta.glob<string>('../../../src/features/guide/media/*.{webp,webm}', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);
const hd = index(
  import.meta.glob<string>('../captures/*.{webp,webm}', { eager: true, query: '?url', import: 'default' }),
);

export interface MediaSrc {
  kind: 'image' | 'video';
  src: string;
  poster: string;
}

/** A guide item's loop (or still) in a language; `sharp` prefers the website's 2× set. */
export function media(id: string, lang: Lang, sharp = false): MediaSrc {
  const set = sharp && hd.has(`${id}.${lang}.webp`) ? hd : app;
  const still = set.get(`${id}.${lang}.webp`);
  if (!still) throw new Error(`No guide media for "${id}" (${lang}). Run npm run capture in the app.`);
  const loop = set.get(`${id}.${lang}.webm`);
  return loop ? { kind: 'video', src: loop, poster: still } : { kind: 'image', src: still, poster: still };
}
