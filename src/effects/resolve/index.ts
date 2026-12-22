// Project visuals on cards: code at rest, resolving to the real screenshot while the card is
// hovered or holds the focus. The featured one sweeps from left to right the first time and then
// stays. On a project's page, and where nothing can hover, each resolves once, when it is in view.
// Enhancement only: with reduced motion or without JavaScript the screenshot simply shows.
import { prepare, type Painter } from './painter';
import { advance, sweepPhase, timedPhase, visual } from './phases';

export function startResolve(root: Document): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hovers = matchMedia('(hover: hover)').matches;

  for (const box of root.querySelectorAll<HTMLElement>('[data-visual]')) {
    const mode = box.dataset['visual'];
    const sweeps = mode !== 'hover';
    const duration = sweeps ? visual.sweep : visual.duration;
    const card = box.closest<HTMLElement>('article') ?? box;
    let painter: Painter | undefined;
    let progress = 0;
    let target = 0;
    let frameId = 0;

    const draw = (): void =>
      painter?.draw((cell) =>
        sweeps
          ? sweepPhase(cell.x, painter?.width ?? 1, progress, cell.noise)
          : timedPhase(progress, cell.row, cell.noise),
      );
    const aim = (to: number): void => {
      target = to;
      if (frameId || !painter) return;
      let last = performance.now();
      const frame = (now: number): void => {
        progress = advance(progress, target, Math.max(0, now - last) / 1000, duration);
        last = now;
        draw();
        frameId = progress === target ? 0 : requestAnimationFrame(frame);
      };
      frameId = requestAnimationFrame(frame);
    };

    prepare(box, (ready) => {
      painter = ready;
      draw();
      if (progress !== target) aim(target);
    });

    if (hovers && mode !== 'sweep-in-view') {
      let hovered = false;
      let focused = false;
      const update = (): void => aim(hovered || focused || (sweeps && target === 1) ? 1 : 0);
      card.addEventListener('pointerenter', () => {
        hovered = true;
        update();
      });
      card.addEventListener('pointerleave', () => {
        hovered = false;
        update();
      });
      card.addEventListener('focusin', () => {
        focused = true;
        update();
      });
      card.addEventListener('focusout', () => {
        focused = false;
        update();
      });
    } else {
      const seen = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          seen.disconnect();
          aim(1);
        },
        { threshold: 0.6 },
      );
      seen.observe(box);
      card.addEventListener('focusin', () => aim(1));
    }
  }
}
