// The labels under the sign swing when they are knocked on, and only then does the link open.

/** How long one watches the swing before the link opens, in milliseconds. */
const pause = 320;

export function hangLabels(scene: HTMLElement): void {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  for (const link of scene.querySelectorAll<HTMLAnchorElement>('a[data-tag]')) {
    const plate = link.querySelector('svg');
    let ready = false;
    let waiting = false;
    link.addEventListener('click', (event) => {
      // The second click is our own. And who asks the browser for something special gets it at once.
      const special = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (ready || !plate || still.matches || special) return;
      event.preventDefault();
      if (waiting) return;
      waiting = true;
      const lean = (deg: number, offset: number): Keyframe => ({
        transform: `perspective(240px) rotateX(${String(deg)}deg) scale(1.1)`,
        offset,
      });
      plate.animate(
        [lean(0, 0), lean(46, 0.14), lean(-26, 0.36), lean(15, 0.58), lean(-7, 0.8), lean(0, 1)],
        { duration: 1100, easing: 'ease-out' },
      );
      setTimeout(() => {
        waiting = false;
        ready = true;
        link.click();
        ready = false;
      }, pause);
    });
  }
}
