/**
 * Site-wide motion: reveal-on-scroll (IntersectionObserver), loops that play only on screen, card spotlights,
 * the shortcut "presses", a reading progress line, and screens that tilt up once as they come into view
 * (GSAP ScrollTrigger). ScrollStory.astro runs its own sticky section.
 * Nothing here trails the scroll with a lag (`scrub: <seconds>`): a mouse wheel scrolls in discrete jumps and
 * often sends small reverse ticks, and a lagging scrubbed transform turned each one into a visible bounce.
 * Entrances play once forward instead; what still follows the scroll does so 1:1 (`scrub: true`).
 * Under prefers-reduced-motion none of it runs: content is shown in its final state.
 * Scrolling itself stays native: a smooth-scroll library on top of a trackpad's own momentum (MacBooks) felt
 * laggy and floaty, so anchors use CSS `scroll-behavior: smooth` instead.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Reveal ── */
const revealIO = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      revealIO.unobserve(e.target);
    }
  },
  { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

/* ── Loops: play while visible, pause otherwise ── */
const loops = [...document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]')];
if (!reduce) {
  const loopIO = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting && v.offsetParent !== null) {
          if (v.preload === 'none') v.preload = 'auto';
          void v.play().catch(() => {});
        } else {
          v.pause();
        }
      }
    },
    { threshold: 0.25 },
  );
  loops.forEach((v) => loopIO.observe(v));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) loops.forEach((v) => v.pause());
  });
}

/* ── Spotlight cards ── */
document.querySelectorAll<HTMLElement>('[data-spot]').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

/* ── Shortcuts: press one key combo at a time while the strip is visible ── */
const keyItems = [...document.querySelectorAll<HTMLElement>('[data-key-item]')];
if (!reduce && keyItems.length) {
  let i = 0;
  let timer = 0;
  const step = () => {
    keyItems.forEach((k) => k.classList.remove('is-pressed'));
    keyItems[i % keyItems.length].classList.add('is-pressed');
    i++;
  };
  new IntersectionObserver(([e]) => {
    window.clearInterval(timer);
    if (e.isIntersecting) timer = window.setInterval(step, 900);
    else keyItems.forEach((k) => k.classList.remove('is-pressed'));
  }).observe(keyItems[0].parentElement!);
}

/* ── Scroll-driven motion ── */
if (!reduce) {
  gsap.registerPlugin(ScrollTrigger);

  /** Plays once, forward, when `trigger` comes into view; never runs backwards on a reverse wheel tick. */
  const enter = (
    target: gsap.TweenTarget,
    trigger: gsap.DOMTarget,
    from: gsap.TweenVars,
    to: gsap.TweenVars,
  ) =>
    gsap.fromTo(target, from, {
      ...to,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger, start: 'top 85%', once: true },
    });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 48rem)', () => {
    // The app window tilts back, then lies flat as it comes into view.
    enter(
      '[data-hero-mock]',
      '[data-hero-stage]',
      { rotateX: 22, scale: 0.9, y: -20 },
      { rotateX: 0, scale: 1, y: 0 },
    );
  });

  // The constellation drifts slower than the page (parallax).
  gsap.to('[data-eagle]', {
    yPercent: 30,
    rotate: -6,
    ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: '+=900', scrub: true },
  });

  // Big footer word rises in.
  enter('.foot__word', '.foot', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1 });

  // Reading progress: a hairline across the top of the page.
  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);
  gsap.to(progress, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: true },
  });

  // Screens tilt up and settle as they come into view.
  mm.add('(min-width: 48rem)', () => {
    gsap.utils.toArray<HTMLElement>('.film__screen, .showcase__panels, [data-tilt]').forEach((el) => {
      enter(
        el,
        el,
        { rotateX: 14, scale: 0.93, transformPerspective: 1400, transformOrigin: '50% 100%' },
        { rotateX: 0, scale: 1 },
      );
    });
  });

  // Images and fonts change layout height: recompute triggers once settled.
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
