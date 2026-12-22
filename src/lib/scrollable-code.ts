// A code block wider than the page scrolls sideways; the keyboard can only scroll it with the
// focus on it. Blocks that fit stay out of the tab order, so an article isn't a row of stops.
export function startScrollableCode(root: Document): void {
  const blocks = root.querySelectorAll<HTMLElement>('main pre');
  if (blocks.length === 0) return;
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.scrollWidth > target.clientWidth) target.setAttribute('tabindex', '0');
      else target.removeAttribute('tabindex');
    }
  });
  for (const block of blocks) observer.observe(block);
}
