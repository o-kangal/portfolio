// The home page as a hub (TASKS.md Task 9c): the introduction in the centre,
// a card for every section branching from it, and a click that opens the section as a full panel.
// Enhancement only: the linear page is the HTML, and it stays for small screens, reduced motion
// and visitors who prefer everything on one page. The cards are read from the sections themselves.
import { approach } from './compile/progress';
import { introductionTurn } from './opening';
import { compileSection } from './reveal';

// public/hub-first.js decides with the same key and media query, before the first paint.
export const viewKey = 'home-view';
export const roomy =
  '(min-width: 64rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)';

/** Sent on the document when the hub opens or closes a panel, or is turned on or off. */
export const hubChanged = 'hub:change';

/** Sent on the document when the visitor pauses or resumes the motion. */
export const motionChanged = 'motion:change';

/** The share of the background that is left to compile when a panel opens; scrolling does it. */
const leftToScroll = 0.45;

export type HubState = 'off' | 'overview' | 'panel';
let state: HubState = 'off';

/** The scroll progress as the background should see it: the overview counts as the top. */
export function hubProgress(scrolled: number, now: HubState = state): number {
  if (now === 'off') return scrolled;
  return now === 'overview' ? 0 : 1 - leftToScroll * (1 - scrolled);
}

interface Area {
  section: HTMLElement;
  title: HTMLElement;
  card: HTMLAnchorElement;
  /** The card's place in the list, which stays put while the card moves. */
  item: HTMLLIElement;
  line: SVGPathElement;
  /** 1 in focus, -1 while another card is, 0 at rest. */
  nearness: number;
}

const svg = 'http://www.w3.org/2000/svg';

/** A card for a section: its title, and the first names found in it as a hint. */
function areaOf(section: HTMLElement): Area | undefined {
  const title = section.querySelector<HTMLElement>(':scope > h2');
  if (!title) return undefined;
  const card = document.createElement('a');
  card.href = `#${section.id || title.id}`;
  const name = document.createElement('strong');
  name.textContent = title.textContent.trim();
  const names = [...section.querySelectorAll('h3, p > strong')];
  const hint = document.createElement('span');
  hint.textContent = (names.length > 0 ? names : [...section.querySelectorAll('a')])
    .slice(0, 3)
    .map((element) => element.textContent.trim())
    .join(' · ');
  card.append(name, hint);
  const item = document.createElement('li');
  item.append(card);
  title.tabIndex = -1;
  return { section, title, card, item, line: document.createElementNS(svg, 'path'), nearness: 0 };
}

export function startHub(root: HTMLElement, toggle: HTMLButtonElement): void {
  const list = root.querySelector('ul');
  const lines = root.querySelector('svg');
  const close = root.querySelector<HTMLButtonElement>('[data-hub-close]');
  const main = root.closest('main');
  const introduction = main?.querySelector<HTMLElement>(':scope > section');
  if (!list || !lines || !close || !main || !introduction) return;
  const html = document.documentElement;

  const areas = [...main.querySelectorAll<HTMLElement>(':scope > section')]
    .map(areaOf)
    .filter((area) => area !== undefined);
  let focused: Area | undefined;
  for (const area of areas) {
    const { item } = area;
    list.append(item);
    area.line.setAttribute('pathLength', '1');
    lines.append(area.line);
    // The item stays in place while its card moves, so the pointer never falls off an edge.
    const focus = (on: boolean) => () => {
      if (on) focused = area;
      else if (focused === area) focused = undefined;
      root.classList.toggle('focusing', focused !== undefined);
      for (const other of areas) {
        other.card.classList.toggle('focused', other === focused);
        other.line.classList.toggle('lit', other === focused);
      }
      wake();
    };
    item.addEventListener('pointerenter', focus(true));
    item.addEventListener('pointerleave', focus(false));
    // Closing a panel with the mouse gives its card the focus, too, but shouldn't keep it forward.
    area.card.addEventListener('focus', () => {
      if (area.card.matches(':focus-visible')) focus(true)();
    });
    area.card.addEventListener('blur', focus(false));
  }

  const room = matchMedia(roomy);
  let open: Area | undefined;

  /**
   * One frame of the overview: the lines sway, the focused card comes forward and floats, the
   * others step back and the introduction leans toward it. Positions come from the layout, which
   * the cards' own movement doesn't change.
   */
  let swaying = 0;
  let last = 0;
  /** Measured when the layout changes: reading it in every frame would make the browser redo it. */
  let layout = {
    centre: { left: 0, top: 0, width: 0, height: 0 },
    ends: [] as { x: number; y: number }[],
  };
  // Both ends of a line go a little under what they join, so no gap opens while things move.
  const under = 12;
  const measure = (): void => {
    layout = {
      centre: {
        left: introduction.offsetLeft - root.offsetLeft,
        top: introduction.offsetTop - root.offsetTop,
        width: introduction.offsetWidth,
        height: introduction.offsetHeight,
      },
      ends: areas.map(({ item }, index) => ({
        x: index % 2 === 0 ? item.offsetLeft + item.offsetWidth - under : item.offsetLeft + under,
        y: item.offsetTop + item.offsetHeight / 2,
      })),
    };
  };
  let running = false;
  const frame = (now: number): void => {
    if (state !== 'overview' || document.hidden) {
      running = false;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const seconds = now / 1000;
    // The background's pause button stops this motion as well; without the button there is none.
    const sways =
      html.classList.contains('compile-live') && !html.classList.contains('motion-paused');
    swaying = approach(swaying, sways ? 1 : 0, dt);

    let settled = !sways && swaying < 0.01;
    const lean = { x: 0, y: 0 };
    areas.forEach((area, index) => {
      const target = area === focused ? 1 : focused ? -1 : 0;
      area.nearness = approach(area.nearness, target, dt, 9);
      if (Math.abs(area.nearness - target) > 0.01) settled = false;
      const near = Math.max(0, area.nearness);
      const float = near * swaying;
      const scale = 1 + (area.nearness > 0 ? 0.05 : 0.03) * area.nearness;
      area.card.style.transform = `translateY(${Math.sin(seconds * 2.6) * 4 * float}px) rotate(${Math.sin(seconds * 1.9) * 0.5 * float}deg) scale(${scale})`;
      lean.x += near * (index % 2 === 0 ? -1 : 1) * 10;
      lean.y +=
        near * (Math.floor(index / 2) / Math.max(1, Math.ceil(areas.length / 2) - 1) - 0.5) * 12;
    });
    introduction.style.transform = `translate(${lean.x}px, ${lean.y}px)`;

    const centre = {
      ...layout.centre,
      left: layout.centre.left + lean.x,
      top: layout.centre.top + lean.y,
    };
    areas.forEach(({ line }, index) => {
      const end = layout.ends[index];
      if (!end) return;
      const left = index % 2 === 0;
      const side = areas.filter((_, other) => other % 2 === index % 2).length;
      const wave = (speed: number, size: number): number =>
        Math.sin(seconds * speed + index * 1.7) * size * swaying;
      const from = {
        x: left ? centre.left + under : centre.left + centre.width - under,
        y: centre.top + (centre.height * (Math.floor(index / 2) + 1)) / (side + 1) + wave(0.7, 5),
      };
      const to = {
        x: end.x,
        y: end.y + wave(0.9, 3),
      };
      const reach = (to.x - from.x) * 0.6;
      line.setAttribute(
        'd',
        `M${from.x} ${from.y}C${from.x + reach} ${from.y + wave(1.1, 16)} ${to.x - reach} ${to.y - wave(1.3, 16)} ${to.x} ${to.y}`,
      );
    });

    running = !settled;
    if (running) requestAnimationFrame(frame);
  };
  /** Draws the overview, and keeps drawing while anything in it moves. */
  function wake(): void {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  const areaInUrl = (): Area | undefined => {
    const target = document.getElementById(location.hash.slice(1));
    return target ? areas.find(({ section }) => section.contains(target)) : undefined;
  };

  /** Grows the section from its card to its place while it compiles. */
  const grow = (section: HTMLElement, from: DOMRect | undefined): void => {
    compileSection(section);
    if (from) moveFrom(section, from, 420);
  };

  /** Brings the card back to its place from where its panel was, as far as that was on screen. */
  const shrink = (item: HTMLElement, panel: DOMRect): void => {
    const top = Math.max(0, panel.top);
    const height = Math.min(innerHeight, panel.bottom) - top;
    if (height <= 0) return;
    item.classList.add('returning');
    moveFrom(item, new DOMRect(panel.left, top, panel.width, height), 320)?.finished.then(
      () => item.classList.remove('returning'),
      () => item.classList.remove('returning'),
    );
  };

  /** Moves an element to its place from another box; only the compositor has work to do. */
  function moveFrom(element: HTMLElement, from: DOMRect, duration: number): Animation | undefined {
    const to = element.getBoundingClientRect();
    if (from.width === 0 || to.width === 0) return undefined;
    const move = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
    return element.animate(
      [
        {
          transformOrigin: '0 0',
          transform: `${move} scale(${from.width / to.width}, ${from.height / to.height})`,
        },
        { transformOrigin: '0 0', transform: 'none' },
      ],
      { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }

  // Where the browser can, closed sections stay findable with its own search (Ctrl+F) and by links
  // to a text; elsewhere the styles hide them.
  const findable = 'onbeforematch' in document.body;

  /** Makes the page match the screen, the visitor's choice and the URL; `calm` skips the show. */
  const render = (calm = false): void => {
    const on = room.matches && localStorage.getItem(viewKey) !== 'all';
    const next = on ? areaInUrl() : undefined;
    const before = { state, open };
    const from = (next?.card ?? open?.section)?.getBoundingClientRect();
    state = !on ? 'off' : next ? 'panel' : 'overview';
    open = next;
    if (state === before.state && open === before.open) return;

    html.classList.toggle('hub-on', on);
    html.classList.toggle('hub-open', state === 'panel');
    if (next) html.classList.add('hub-visited');
    root.hidden = !on;
    close.hidden = state !== 'panel';
    for (const area of areas) {
      area.section.classList.toggle('hub-panel', area === next);
      if (findable && on && area !== next) area.section.setAttribute('hidden', 'until-found');
      else area.section.removeAttribute('hidden');
    }
    if (state !== 'overview') introduction.style.transform = '';
    // Sections that aren't shown don't count, so the open one is told its number.
    main.style.counterReset = next ? `section ${areas.indexOf(next)}` : '';

    if (next) {
      scrollTo({ top: 0, behavior: 'instant' });
      if (calm) {
        next.section.classList.add('revealed');
      } else {
        grow(next.section, from);
        next.title.focus({ preventScroll: true });
      }
    } else if (state === 'overview') {
      scrollTo({ top: 0, behavior: 'instant' });
      measure();
      wake();
      if (before.open && from) shrink(before.open.item, from);
      before.open?.card.focus({ preventScroll: true });
    }
    document.dispatchEvent(new Event(hubChanged));
  };

  const showToggle = (): void => {
    toggle.hidden = !room.matches;
    const all = localStorage.getItem(viewKey) === 'all';
    toggle.textContent = (all ? toggle.dataset['overview'] : toggle.dataset['all']) ?? '';
  };

  /**
   * Opens a section under its own URL. The entry in the history remembers that it came from the
   * overview, so closing can go back to it instead of adding another one.
   */
  const visit = (hash: string, calm = false): void => {
    if (hash !== location.hash) {
      history.pushState(state === 'overview' ? { fromHub: true } : null, '', hash);
    }
    render(calm);
  };
  // Every link to a section opens its panel: the cards, the header and the introduction.
  document.addEventListener('click', (event) => {
    if (state === 'off' || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (link?.pathname !== location.pathname) return;
    // The skip link leads to the open panel, not out of it.
    if (open && link.hash === `#${main.id}`) {
      event.preventDefault();
      open.title.focus();
      return;
    }
    if (!areas.some(({ card }) => card.hash === link.hash)) return;
    event.preventDefault();
    visit(link.hash);
  });
  for (const { section, card } of areas) {
    section.addEventListener('beforematch', () => visit(card.hash, true));
  }
  const leave = (): void => {
    const entry: unknown = history.state;
    if (typeof entry === 'object' && entry !== null && 'fromHub' in entry) {
      history.back();
      return;
    }
    history.pushState(null, '', location.pathname + location.search);
    render();
  };
  close.addEventListener('click', leave);
  document.addEventListener(
    'keydown',
    (event) => {
      // Esc closes the settings of the background first, when they are open.
      const settings = document.querySelector('[data-compile-settings][aria-expanded="true"]');
      if (event.key === 'Escape' && state === 'panel' && !settings) leave();
    },
    true,
  );
  addEventListener('popstate', () => render());

  toggle.addEventListener('click', () => {
    localStorage.setItem(viewKey, localStorage.getItem(viewKey) === 'all' ? 'hub' : 'all');
    showToggle();
    render();
    scrollTo({ top: 0, behavior: 'instant' });
  });
  room.addEventListener('change', () => {
    showToggle();
    render();
  });
  const observer = new ResizeObserver(() => {
    if (state !== 'overview') return;
    measure();
    wake();
  });
  observer.observe(root);
  observer.observe(introduction);
  document.addEventListener(motionChanged, wake);
  document.addEventListener('visibilitychange', wake);

  showToggle();
  render();
  html.classList.add('hub-built');
  // The cards branch off when the introduction compiles.
  void introductionTurn().then(() => html.classList.add('hub-ready'));
}
