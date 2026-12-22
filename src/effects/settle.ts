// On the home page, a slow scroll that stops near the start of a section settles onto it; a fast
// one (a flick, a free-spinning wheel) goes where it was sent, without catching on each section.
// CSS scroll snapping can't tell the two apart, which is why this is a script. Enhancement only:
// without it, or with reduced motion, the page scrolls as usual.

/**
 * How near a stop must be to a section's start (a share of the screen height), and what counts
 * as fast: a peak speed in screens per second, or a gesture longer than this many screens.
 */
export const settle = { near: 0.18, fastSpeed: 2.5, farTravel: 1.2, quiet: 140 } as const;

export interface Gesture {
  /** Where the scroll stopped, the screen height and the page's scrollable end. */
  scrollY: number;
  viewport: number;
  maxScroll: number;
  /** The top of every section, as a scroll position that puts it under the header. */
  starts: number[];
  /** The gesture's peak speed in px/ms, and how far it went in all. */
  peakSpeed: number;
  travelled: number;
}

/** Where to settle after a gesture, or undefined to stay put. */
export function settleTarget(g: Gesture): number | undefined {
  const fast =
    g.peakSpeed * 1000 > settle.fastSpeed * g.viewport ||
    g.travelled > settle.farTravel * g.viewport;
  if (fast || g.scrollY <= 0 || g.scrollY >= g.maxScroll - 1) return undefined;
  let best: number | undefined;
  for (const start of g.starts) {
    const target = Math.min(Math.max(0, start), g.maxScroll);
    const distance = Math.abs(target - g.scrollY);
    if (distance > settle.near * g.viewport || distance < 1) continue;
    if (best === undefined || distance < Math.abs(best - g.scrollY)) best = target;
  }
  return best;
}

export function startSettle(root: Document, sections: string): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const header = parseFloat(getComputedStyle(root.documentElement).scrollPaddingTop) || 0;
  let last = { y: scrollY, at: performance.now() };
  let peakSpeed = 0;
  let travelled = 0;
  let settling = false;
  let quietTimer = 0;
  // Read once: a negated 'in' check would narrow window to never for the type checker.
  const hasScrollEnd = 'onscrollend' in window;

  const done = (): void => {
    if (settling) {
      settling = false;
    } else if (!root.activeElement?.matches('a:focus-visible, button:focus-visible')) {
      // The browser scrolled to what the keyboard reached; settling could move it out of sight.
      const target = settleTarget({
        scrollY,
        viewport: innerHeight,
        maxScroll: root.documentElement.scrollHeight - innerHeight,
        starts: [...root.querySelectorAll(sections)]
          .filter((s) => !s.hasAttribute('hidden') && s.getClientRects().length > 0)
          .map((s) => s.getBoundingClientRect().top + scrollY - header),
        peakSpeed,
        travelled,
      });
      if (target !== undefined) {
        settling = true;
        scrollTo({ top: target, behavior: 'smooth' });
      }
    }
    peakSpeed = 0;
    travelled = 0;
  };

  addEventListener(
    'scroll',
    () => {
      const now = performance.now();
      const step = Math.abs(scrollY - last.y);
      if (!settling) {
        travelled += step;
        peakSpeed = Math.max(peakSpeed, step / Math.max(1, now - last.at));
      }
      last = { y: scrollY, at: now };
      // Where the scrollend event is missing, a quiet moment ends the gesture.
      if (!hasScrollEnd) {
        clearTimeout(quietTimer);
        quietTimer = window.setTimeout(done, settle.quiet);
      }
    },
    { passive: true },
  );
  if (hasScrollEnd) addEventListener('scrollend', done);
}
