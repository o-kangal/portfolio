// Cards lean a little toward a fine pointer and catch a soft light where it rests. Enhancement
// only: without the script, or with reduced motion or a touch screen, cards keep their plain
// hover border. The light sits in the card's background, under the text, so contrast holds.

/** The cards that lean. */
export const tiltCards = '.project-summary, .article-summary, .certifications > li';

/** The most a card leans, in degrees, at its edge. */
export const maxTilt = 4;

/**
 * The lean for a pointer at (px, py) within a card, each 0 to 1 from the top left: the card's
 * near edge dips toward the pointer, as if pressed there.
 */
export function tiltFor(px: number, py: number, max = maxTilt): { rx: number; ry: number } {
  const clamp = (v: number): number => Math.min(1, Math.max(0, v));
  return { rx: (0.5 - clamp(py)) * 2 * max, ry: (clamp(px) - 0.5) * 2 * max };
}

export function startCardTilt(root: Document): void {
  const fine = matchMedia('(pointer: fine)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || still) return;
  root.documentElement.classList.add('tilt-live');

  for (const card of root.querySelectorAll<HTMLElement>(tiltCards)) {
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width;
      const py = (event.clientY - box.top) / box.height;
      const { rx, ry } = tiltFor(px, py);
      card.style.setProperty('--tilt-x', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${ry.toFixed(2)}deg`);
      card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      for (const name of ['--tilt-x', '--tilt-y', '--glare-x', '--glare-y']) {
        card.style.removeProperty(name);
      }
    });
  }
}
