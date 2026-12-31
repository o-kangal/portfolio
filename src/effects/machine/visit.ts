// A visit to the machine: a pale drawing that never stops, a lens that shows what the eye misses,
// paint that spreads where one looks, engineers who notice, and doors that open.
//
// What moves is worked out a little over twenty times a second, as in a film drawn by hand. The
// lens and the camera keep to the screen's own rhythm: they only look at what is there.
import { board } from './boards';
import type { Drawn, Situation } from './crew';
import { random, type Context, type Point } from './ink';
import { black } from './pen';
import { officeSpots } from './house';
import type { Part, Scene } from './scene';
import { startTalk } from './talk';
import { openStage, type Camera, type Engraved, type Look, type Sheet } from './stage';
import { drawSign, drawTag, isTag, signSize, tags } from './sign';
import type { Area, Finished } from './still';
import crewWorker from './crew.worker.ts?worker&url';
import { employ } from './hands';
import stillWorker from './still.worker.ts?worker&url';

/** The finest pen, for the doors. */
const finest = 0.3;
/**
 * How much is asked of the machine it runs on. The picture is always the same one: `light` moves
 * less often and is a little less sharp, `still` only moves where somebody touches it.
 */
const levels = ['full', 'light', 'still'] as const;
type Level = (typeof levels)[number];
/** Below this many pictures a second, over a while, less is asked. Savers of power give 30. */
const enough = 25;
/**
 * How much of the small things there is at some magnification: evenly over the whole way in, as the
 * eye measures it, so that nothing ever arrives all at once.
 */
export const nearness = (times: number): number =>
  Math.min(1, Math.max(0, Math.log(Math.max(1, times)) / Math.log(6.5)));
/** How much larger things are under the lens. */
const power = 2.3;

/** Starts the machine; the promise is kept once its drawing is there. */
export function startVisit(root: HTMLElement, scene: Scene): Promise<void> {
  let drawn: () => void = () => undefined;
  const arrival = new Promise<void>((resolve) => {
    drawn = resolve;
  });
  const place = root.querySelector<HTMLElement>('[data-stage]');
  if (!place) return arrival;
  const canvas = document.createElement('canvas');
  place.append(canvas);
  const { width, height, parts } = scene;
  const stage = openStage(canvas, scene);
  const query = new URLSearchParams(location.search);
  // While this is an experiment, `?level=light`, `still` or `plain` shows the simpler ones.
  if (!stage || query.get('level') === 'plain') {
    canvas.remove();
    return import('./plain').then(({ startPlain }) => startPlain(root, scene));
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let level: Level = calm ? 'still' : (levels.find((l) => l === query.get('level')) ?? 'full');
  let still = level === 'still';
  /** Everything that listens stops listening when this visit ends. */
  const ending = new AbortController();
  const { signal } = ending;
  const fine = matchMedia('(pointer: fine)').matches;
  const whole: Area = { x: 0, y: 0, w: width, h: height };

  // --- The still drawing comes from somebody else, who doesn't keep the page waiting ---
  const artist = employ(stillWorker);
  let house: { back: Engraved; front: Engraved } | undefined;
  /** The same from afar, as the card itself has drawn it: nothing there ever changes. */
  let afar: { back: Sheet; front: Sheet } | undefined;
  const forget = (): void => {
    stage.drop(afar?.back);
    stage.drop(afar?.front);
    afar = undefined;
  };
  artist.onmessage = ({ data }: MessageEvent<Finished>) => {
    stage.setPaint(data.paint);
    house = { back: stage.plate(data.back), front: stage.plate(data.front) };
    forget();
    artist.terminate();
    changed = true;
    drawn();
  };

  // --- What each part knows and feels ---
  const states = new Map(
    parts.map((part, i) => {
      const chance = random(40 + i);
      const drops = Array.from({ length: Math.round((part.w * part.h) / 3400) }, () => ({
        x: part.x + (0.05 + chance() * 0.9) * part.w,
        y: part.y + (0.05 + chance() * 0.9) * part.h,
        r: 48 + chance() * 46,
      }));
      return [
        part.id,
        {
          part,
          drops,
          from: [0, 0] as Point,
          clock: 20 + i * 3.1,
          spread: 0,
          notice: 0,
          pull: 0,
          open: 0,
        },
      ];
    }),
  );
  let gaze: Point | undefined;
  // While this is an experiment, `?now=30` starts the day later.
  let world = Number(query.get('now') ?? 0);
  let visitor = 0;
  let stillFor = 0;
  /** What is in the picture, and what is under the lens. */
  let seen: Area = whole;
  let under: Area | undefined;
  // --- Sizes ---
  const home: Camera = { x: 0, y: 0, k: 1 };
  const size = { w: 0, h: 0, ratio: 0 };
  const radius = (): number => Math.min(128, size.w * 0.12);
  const resize = (): void => {
    const ratio = Math.min(level === 'full' ? 2 : 1, window.devicePixelRatio || 1);
    const [w, h] = [root.clientWidth, root.clientHeight];
    // Browsers also say "resize" when nothing has changed; then everything stays as it is.
    if (w === size.w && h === size.h && ratio === size.ratio) return;
    Object.assign(size, { w, h, ratio });
    home.k = Math.min(w / width, h / height);
    home.x = Math.round(((w - width * home.k) / 2) * ratio) / ratio;
    home.y = Math.round(((h - height * home.k) / 2) * ratio) / ratio;
    stage.resize(w, h, ratio);
    stage.drop(rim);
    rim = drawRim();
    forget();
    root.style.setProperty('--k', String(home.k));
    root.style.setProperty('--x', `${String(home.x)}px`);
    root.style.setProperty('--y', `${String(home.y)}px`);
    changed = true;
  };

  // --- Paint that spreads: a small mask, for it has no detail to lose ---
  const mask = board(width / 4, height / 4);
  let soaked = '';
  const soak = (): void => {
    const now = [...states.values()].map(({ spread }) => spread.toFixed(2)).join();
    if (now === soaked) return;
    soaked = now;
    const { ctx } = mask;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, mask.canvas.width, mask.canvas.height);
    ctx.scale(0.25, 0.25);
    for (const { part, drops, spread, from } of states.values()) {
      if (spread < 0.01) continue;
      const reach = Math.hypot(part.w, part.h);
      for (const drop of drops) {
        const far = Math.hypot(drop.x - from[0], drop.y - from[1]) / reach;
        const t = Math.min(1, Math.max(0, (spread * 1.75 - far) / 0.75));
        if (t <= 0) continue;
        const r = drop.r * (0.25 + 0.75 * t);
        const g = ctx.createRadialGradient(drop.x, drop.y, r * 0.5, drop.x, drop.y, r);
        g.addColorStop(0, `rgba(0,0,0,${String(t)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(drop.x - r, drop.y - r, r * 2, r * 2);
      }
    }
    stage.setMask(mask.canvas);
  };

  // --- Looking ---
  /** Everything that moves is worked out elsewhere; the page only shows the latest of it. */
  const crew = employ(crewWorker);
  let life: Drawn | undefined;
  let busy = false;
  let arrived = false;
  crew.onmessage = ({ data }: MessageEvent<Drawn>) => {
    for (const { id, picture: small } of data.pictures) stage.keep(id, small);
    busy = false;
    if (data.rehearsal) return;
    life = data;
    arrived = true;
  };
  /** The nearer, the finer the pen. */
  const penAt = (k: number): number => Math.max(finest, Math.max(1, k / home.k / 1.6) ** -0.85);
  const picture = (look: Look, detail: boolean): void => {
    const { k } = look.camera;
    const nib = detail ? 1 : penAt(k);
    // The smallest marks come out little by little on the way.
    const fine = detail ? 1 : nearness(k / home.k);
    if (life) stage.drawLife(life.sky, look);
    if (house && look.camera === home)
      afar ??= {
        back: stage.keepView(house.back, home, nib, fine),
        front: stage.keepView(house.front, home, nib, fine),
      };
    const kept = look.camera === home ? afar : undefined;
    if (kept) stage.drawSheet(kept.back, 1, look);
    else if (house) stage.drawPlate(house.back, look, nib, fine);
    if (life) stage.drawLife(life.inside, look);
    if (kept) stage.drawSheet(kept.front, 1, look);
    else if (house) stage.drawPlate(house.front, look, nib, fine);
    if (life) stage.drawLife(life.outside, look);
  };
  const live = (camera: Camera, rehearsal = false): void => {
    // A little more than is in the picture, for the camera moves on before the next drawing.
    const spare = 0.35;
    const [w, h] = [size.w / camera.k, size.h / camera.k];
    seen = {
      x: -camera.x / camera.k - w * spare,
      y: -camera.y / camera.k - h * spare,
      w: w * (1 + 2 * spare),
      h: h * (1 + 2 * spare),
    };
    const ago = (then: number): number => (still ? 1e3 : (performance.now() - then) / 1000);
    const situation: Situation = {
      now: world,
      visitor,
      painted,
      gaze,
      names,
      knock,
      office: {
        here: welcome,
        topic: talk.topic,
        since: ago(talk.asked),
        pulled: talk.pulled < 0 ? 1e6 : ago(talk.pulled),
        left: talk.left < 0 ? 1e6 : ago(talk.left),
      },
      seen,
      under,
      nib: penAt(camera.k),
      rehearsal,
      states: Object.fromEntries(
        [...states].map(([id, { clock, notice, pull, open, spread }]) => [
          id,
          { clock, notice, pull, open, spread },
        ]),
      ),
    };
    crew.postMessage(situation);
    busy = true;
  };

  // --- The lens ---
  /** The brass, the handle and the shine, once. */
  const drawRim = (): Sheet => {
    const r = radius();
    const across = r * 3.2;
    const sharp = size.ratio;
    const { canvas: made, ctx } = board(across * sharp, across * sharp);
    ctx.setTransform(sharp, 0, 0, sharp, (across / 2) * sharp, (across / 2) * sharp);
    for (const [w, c] of [
      [14, black],
      [10.5, '#a98352'],
      [2.6, '#c6a474'],
    ] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(r * 0.79, r * 0.79);
      ctx.lineTo(r * 1.3, r * 1.3);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    const shine = ctx.createRadialGradient(0, 0, r * 0.74, 0, 0, r);
    shine.addColorStop(0, 'rgba(60,45,25,0)');
    shine.addColorStop(1, 'rgba(60,45,25,.22)');
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    for (const [w, c] of [
      [8.5, black],
      [6, '#bd9a55'],
      [1.5, '#e6cd95'],
    ] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, r + 2, 0, 7);
      ctx.stroke();
    }
    return stage.sheet(made, { x: -across / 2, y: -across / 2, w: across, h: across });
  };
  let rim: Sheet | undefined;

  // The sign belongs to the page, so that it is there before any script. Under the lens it is
  // drawn here, and the page's own makes way: a hole in it has the shape of the lens.
  const hung = document.querySelector<HTMLElement>('[data-opening]');
  let signs: { of: Element; sheet: Sheet; box: Area; at: Area }[] | undefined;
  let hole = '';
  const hang = (): void => {
    const plate = hung?.querySelector('.board');
    const { name = '', title = '' } =
      hung?.querySelector<HTMLElement>('[data-sign]')?.dataset ?? {};
    if (!hung || !plate) return;
    const make = (of: Element, box: Area, sharp: number, draw: (ctx: Context) => void) => {
      const { canvas: made, ctx } = board(box.w * sharp, box.h * sharp);
      ctx.lineJoin = 'round';
      ctx.setTransform(sharp, 0, 0, sharp, -box.x * sharp, -box.y * sharp);
      draw(ctx);
      return { of, box, at: box, sheet: stage.sheet(made, box) };
    };
    signs = [
      make(plate, { x: 0, y: -80, w: signSize.width, h: signSize.height + 80 }, 2, (ctx) => {
        drawSign(ctx, name, title);
      }),
    ];
    for (const label of hung.querySelectorAll<HTMLElement>('[data-tag]')) {
      const [kind, of] = [label.dataset['tag'], label.querySelector('svg')];
      if (of && isTag(kind))
        signs.push(
          make(of, tags[kind], 5, (ctx) => {
            drawTag(ctx, kind);
          }),
        );
    }
    placeSigns();
  };
  /** Where they hang on the page. */
  const placeSigns = (): void => {
    for (const sign of signs ?? []) {
      const of = sign.of.getBoundingClientRect();
      const { box } = sign;
      const k = of.width / box.w;
      const h = box.h * k;
      sign.at = { x: of.left - origin[0], y: of.bottom - origin[1] - h, w: of.width, h };
    }
  };
  /** The outline of the lens and its handle; empty when it is nowhere near the sign. */
  const holeAt = (x: number, y: number, r: number): string => {
    const near = signs?.some(
      ({ at }) =>
        x + r * 1.5 > at.x && x - r < at.x + at.w && y + r * 1.5 > at.y && y - r < at.y + at.h,
    );
    if (!near) return '';
    const n = (v: number): string => v.toFixed(1);
    const [out, side, long] = [r + 6, 5, r * 1.84 + 5];
    const deep = Math.sqrt(out * out - side * side);
    const turn = (along: number, across: number): string =>
      `${n(x + (along - across) * Math.SQRT1_2)} ${n(y + (along + across) * Math.SQRT1_2)}`;
    const lens = `M${turn(deep, side)}A${n(out)} ${n(out)} 0 1 1 ${turn(deep, -side)}L${turn(long, -side)}L${turn(long, side)}Z`;
    return `path(evenodd, "M-99 -99H9999V9999H-99Z${lens}")`;
  };
  const pointer = {
    x: -999,
    y: -999,
    vx: 0,
    vy: 0,
    at: 0,
    seen: 0,
    over: false,
    moved: false,
    hand: false,
  };
  /** Where the hand will be when the picture is on the screen: a page is always a moment late. */
  const hand = (now: number): Point => {
    const age = now - pointer.at;
    if (age > 40) return [pointer.x, pointer.y];
    const ahead = 15 * Math.max(0, 1 - Math.max(0, age - 16) / 24);
    const reach = (v: number): number => Math.max(-26, Math.min(26, v * ahead));
    return [pointer.x + reach(pointer.vx), pointer.y + reach(pointer.vy)];
  };
  const drawLens = ([x, y]: Point): void => {
    const r = radius() * pointer.seen;
    if (r < 3 || !rim) return;
    const [wx, wy] = toWorld(x, y);
    const k = home.k * power;
    const camera = { k, x: x - wx * k, y: y - wy * k };
    const round = { x, y, r };
    stage.drawSheet(blank, 1, { camera: { x: 0, y: 0, k: 1 }, round, painted: 0 });
    picture({ camera, round, wettest: 0.88, painted }, true);
    for (const { sheet, box, at } of signs ?? []) {
      const s = (at.w / box.w) * power;
      const [sx, sy] = [x + (at.x - x) * power - box.x * s, y + (at.y - y) * power - box.y * s];
      stage.drawSheet(sheet, 1, { camera: { x: sx, y: sy, k: s }, round, painted: 0 });
    }
    stage.drawSheet(rim, 1, { camera: { x, y, k: pointer.seen }, painted: 0 });
    if (life && life.cat.count > 0)
      stage.drawLife(life.cat, { camera: { x: x - r * 0.1, y: y - r + 3, k: 1.75 } });
  };
  const blank = ((): Sheet => {
    const { canvas: made, ctx } = board(2, 2);
    ctx.fillStyle = '#f8f4ea';
    ctx.fillRect(0, 0, 2, 2);
    return stage.sheet(made, { x: 0, y: 0, w: 9000, h: 6000 });
  })();

  // --- Where one looks, and going in ---
  let active: Part | undefined;
  let inside: Part | undefined;
  let target: Part | undefined;
  let travel = 0;
  let through = 0;
  const links = [...root.querySelectorAll<HTMLElement>('[data-part]')];
  const card = root.querySelector<HTMLElement>('[data-card]');
  const veil = document.createElement('div');
  veil.className = 'veil';
  place.append(veil);
  const names = Object.fromEntries(
    links.map(({ dataset }) => [dataset['part'] ?? '', dataset['name'] ?? '']),
  );
  /** Where the page itself stands. */
  let origin: Point = [0, 0];

  const look = (part: Part | undefined, from: Point): void => {
    if (part === active) return;
    active = part;
    changed = true;
    const state = part && states.get(part.id);
    if (state && state.spread < 0.05) state.from = from;
    for (const link of links) link.toggleAttribute('data-on', link.dataset['part'] === part?.id);
  };
  const toWorld = (x: number, y: number): Point => [(x - home.x) / home.k, (y - home.y) / home.k];
  const partAt = ([x, y]: Point): Part | undefined =>
    parts.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  const centre = (part: Part): Point => [part.x + part.w / 2, part.y + part.h / 2];
  /** In the office the bubble takes one side of the page, he and his desk the other. */
  const talkWidth = (): number => Math.min(size.w * 0.47, 340 + size.w * 0.2);
  const cameraAt = ({ gate, stay }: Part): Camera => {
    if (stay) {
      const [mx, my] = officeSpots.middle;
      const free = size.w - talkWidth();
      const k = Math.min((size.h * 0.92) / 106, (free - 24) / 90);
      return { k, x: free / 2 - mx * k, y: size.h / 2 - my * k };
    }
    const k = Math.min((size.w * 0.74) / gate.w, (size.h * 0.74) / gate.h);
    return { k, x: size.w / 2 - gate.cx * k, y: size.h / 2 - gate.cy * k };
  };
  /** The sign that was knocked on last. */
  let knock: Situation['knock'];
  /** How long the sign may swing before one sets off. */
  const swing = 0.3;
  const enter = (part: Part): void => {
    if (travel > 0 && target !== part) return;
    look(part, centre(part));
    byKeyboard = document.activeElement?.matches(':focus-visible') === true;
    inside = target = part;
    root.dataset['inside'] = part.id;
    for (const text of card?.querySelectorAll<HTMLElement>('[data-about]') ?? []) {
      text.hidden = text.dataset['about'] !== part.id;
    }
  };
  const leave = (): void => {
    const link = links.find((l) => l.dataset['part'] === inside?.id);
    inside = undefined;
    delete root.dataset['inside'];
    if (root.contains(document.activeElement)) link?.focus({ preventScroll: true });
  };
  /** Tells the page where the switch and his mouth will be once the camera is there. */
  const furnish = (): void => {
    const part = parts.find(({ stay }) => stay);
    if (!part) return;
    const { k, x, y } = cameraAt(part);
    const { lever, mouth } = officeSpots;
    const set = (name: string, value: number): void => {
      root.style.setProperty(name, `${value.toFixed(1)}px`);
    };
    set('--talk-w', talkWidth());
    set('--lever-x', lever.from[0] * k + x);
    set('--lever-y', lever.from[1] * k + y);
    set('--lever-w', (lever.to[0] - lever.from[0]) * k);
    set('--lever-h', (lever.to[1] - lever.from[1]) * k);
    set('--mouth-x', mouth[0] * k + x);
    set('--mouth-y', mouth[1] * k + y);
  };
  const talk = startTalk(root, signal, () => {
    changed = true;
  });
  let byKeyboard = false;
  const measure = (): void => {
    furnish();
    const box = root.getBoundingClientRect();
    origin = [box.left, box.top];
    placeSigns();
  };
  /** The labels under the sign and what is between them: one place for the hand. */
  const amongLabels = ([x, y]: Point): boolean => {
    const all = (signs ?? []).filter(({ of }) => of.closest('a')).map(({ at }) => at);
    if (all.length === 0) return false;
    const spare = 12;
    return (
      x > Math.min(...all.map((a) => a.x)) - spare &&
      x < Math.max(...all.map((a) => a.x + a.w)) + spare &&
      y > Math.min(...all.map((a) => a.y)) - spare / 2 &&
      y < Math.max(...all.map((a) => a.y + a.h)) + spare
    );
  };
  /** Whether something there can be pressed. The lens is for looking, the hand is for pressing. */
  const pressable = (target: EventTarget | null, at: Point): boolean =>
    (target instanceof Element && target.closest('a, button') !== null) || amongLabels(at);
  root.addEventListener(
    'pointermove',
    (event) => {
      const now = performance.now();
      const [px, py] = [event.clientX - origin[0], event.clientY - origin[1]];
      const dt = now - pointer.at;
      if (Math.hypot(px - pointer.x, py - pointer.y) > 3) stillFor = 0;
      if (dt > 0 && dt < 60) {
        pointer.vx = pointer.vx * 0.4 + ((px - pointer.x) / dt) * 0.6;
        pointer.vy = pointer.vy * 0.4 + ((py - pointer.y) / dt) * 0.6;
      } else pointer.vx = pointer.vy = 0;
      Object.assign(pointer, {
        x: px,
        y: py,
        at: now,
        moved: true,
        over: event.pointerType === 'mouse',
        hand: pressable(event.target, [px, py]),
      });
      root.toggleAttribute('data-hand', pointer.hand);
      // The page's own label is given back at once, so that the mouse finds it.
      if (hung && pointer.hand) hung.style.clipPath = hole = '';
      if (inside || !pointer.over) return;
      gaze = toWorld(px, py);
      const link = event.target instanceof Element && event.target.closest('[data-part]');
      const named = link && parts.find(({ id }) => id === link.getAttribute('data-part'));
      look(named || partAt(gaze), gaze);
    },
    { signal },
  );
  root.addEventListener(
    'pointerleave',
    () => {
      pointer.over = false;
      if (!inside) look(undefined, [0, 0]);
    },
    { signal },
  );
  place.addEventListener(
    'click',
    (event) => {
      if (inside) {
        // In the office one may touch things without being thrown out.
        if (!inside.stay) leave();
        return;
      }
      const [px, py] = [event.clientX - origin[0], event.clientY - origin[1]];
      const at = toWorld(px, py);
      const part = partAt(at);
      gaze = at;
      // Without a mouse the first tap shows a part, the second goes in.
      if (part && (fine || part === active)) enter(part);
      else look(part, at);
    },
    { signal },
  );
  for (const link of links) {
    const part = parts.find((r) => r.id === link.dataset['part']);
    if (!part) continue;
    link.addEventListener(
      'focus',
      () => {
        gaze = undefined;
        look(part, centre(part));
      },
      { signal },
    );
    link.addEventListener(
      'click',
      () => {
        knock = { id: part.id, since: 0 };
        enter(part);
      },
      { signal },
    );
  }
  for (const back of root.querySelectorAll('[data-back]'))
    back.addEventListener('click', leave, { signal });
  addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && inside) leave();
    },
    { signal },
  );

  const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const cameraNow = (): Camera => {
    if (travel <= 0 || !target) return home;
    const to = cameraAt(target);
    const { cx, cy } = target.gate;
    const t = ease(travel);
    // The scale grows evenly to the eye, and the doors stay on a straight path.
    const k = home.k * (to.k / home.k) ** t;
    const share = (k - home.k) / (to.k - home.k || 1);
    const [hx, hy] = [home.x + cx * home.k, home.y + cy * home.k];
    const [tx, ty] = [to.x + cx * to.k, to.y + cy * to.k];
    const opening = states.get(target.id)?.open ?? 0;
    // While the door opens the camera keeps leaning forward a little, so nothing ever stops dead.
    const deep = k * (1 + 0.06 * opening * opening * (3 - 2 * opening) + through * through * 2.6);
    return {
      k: deep,
      x: hx + (tx - hx) * share - cx * deep,
      y: hy + (ty - hy) * share - cy * deep,
    };
  };

  // --- The clockwork ---
  let last = performance.now();
  let due = 1;
  let changed = true;
  /** Whether what moves has to be worked out again, where it otherwise stands still. */
  let stale = true;
  let frame = 0;
  /** How much of the paint is on the paper yet: the house appears in ink first. */
  let painted = 0;
  let shownFor = 0;
  let before = '';
  // Only what this device really does counts, not what it calls itself.
  let [frames, spent] = [0, 0];
  const judge = (took: number): void => {
    // Not while the house is still being built, and not after a rest.
    if (shownFor < 3 || took > 400 || query.has('level')) return;
    frames++;
    spent += took;
    if (spent < 2500) return;
    const slow = (frames / spent) * 1000 < enough;
    frames = spent = 0;
    const next = levels[levels.indexOf(level) + 1];
    if (!slow || !next) return;
    level = next;
    still = level === 'still';
    root.dataset['level'] = level;
    resize();
  };
  /** Doors whose surroundings have been rehearsed, one at a time, while nothing else is going on. */
  let rehearsed = 0;
  /** How much the chief has turned to his visitor. */
  let welcome = 0;
  const step = (now: number): void => {
    judge(now - last);
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    const slide = (value: number, goal: number, seconds: number): number =>
      still
        ? goal
        : value + Math.sign(goal - value) * Math.min(Math.abs(goal - value), dt / seconds);
    if (root.dataset['shown'] !== undefined) {
      shownFor += dt;
      const had = painted;
      if (shownFor > 0.7 || still) painted = slide(painted, 1, 1.1);
      if (painted !== had) changed = true;
    }
    pointer.seen = slide(
      pointer.seen,
      pointer.over && !pointer.hand && !inside && travel < 0.02 ? 1 : 0,
      0.12,
    );
    const fire = states.get('skills')?.notice ?? 0;
    const pace = scene.pace(world);
    if (!still) world += dt;
    stillFor += dt;
    // The cat comes to see why nothing moves.
    const bored = fine && pointer.over && !pointer.hand && !inside && stillFor > 6 && stillFor < 17;
    visitor = slide(visitor, bored ? 1 : 0, bored ? 0.5 : 0.18);
    for (const [id, state] of states) {
      const on = active?.id === id;
      const here = inside?.id === id;
      state.spread = slide(state.spread, on ? 1 : 0, on ? 1 : 0.7);
      state.notice = slide(state.notice, on ? 1 : 0, 0.3);
      // One thing after the other: arrive, pull the lever, open, go through; and back the same way.
      const mine = target?.id === id && !target.stay;
      state.pull = slide(
        state.pull,
        (here && !inside?.stay && travel > 0.86) || (mine && through > 0) ? 1 : 0,
        0.3,
      );
      const goes = (here && !inside?.stay && travel > 0.985) || (mine && through > 0);
      state.open = slide(state.open, goes ? 1 : 0, 0.6);
      // Watched engineers hurry; when it is the stokers, the whole house does.
      if (!still) {
        state.clock += dt * pace * (1 + state.notice * 0.9 + (id === 'skills' ? 0 : fire * 0.4));
      }
    }
    const openness = target ? (states.get(target.id)?.open ?? 0) : 0;
    through = slide(through, inside && travel === 1 && openness > 0.8 ? 1 : 0, 0.6);
    // On the way out the door is shut before anybody walks away from it.
    if (knock) knock.since += dt;
    const waits = !still && travel === 0 && knock !== undefined && knock.since < swing;
    if (inside ? !waits : openness < 0.06 && through === 0)
      travel = slide(travel, inside ? 1 : 0, 1.25);
    // He looks up while one is still on the way.
    welcome = slide(welcome, inside?.stay && travel > 0.7 ? 1 : 0, 0.5);
    talk.visit(inside?.stay === true && travel > 0.93, byKeyboard);
    root.toggleAttribute('data-away', inside !== undefined || travel > 0.04);
    if (travel === 0 && !inside) target = undefined;

    if (!signs && hung?.dataset['state'] === 'up' && shownFor > 3) hang();
    const camera = cameraNow();
    const at = `${camera.k.toFixed(4)} ${camera.x.toFixed(1)} ${camera.y.toFixed(1)}`;
    const underway = at !== before;
    if (underway) {
      before = at;
      veil.style.opacity = String(Math.min(1, through * 1.5));
      root.toggleAttribute('data-arrived', inside !== undefined && through > 0.75);
    }
    const point = hand(now);
    const lens = fine && pointer.seen > 0.01;
    due += dt;
    if (changed) stale = true;
    const beat = level === 'full' ? 1 / 24 : 1 / 12;
    const tick = due >= beat && (!still || stale);
    // Behind the veil nobody sees them work.
    if (tick && !busy && through < 0.7) {
      due %= beat;
      const r = (radius() / (home.k * power)) * 1.5;
      const [wx, wy] = toWorld(...point);
      under = lens ? { x: wx - r, y: wy - r, w: r * 2, h: r * 2 } : undefined;
      stale = false;
      live(camera);
      soak();
    } else if (!busy && !still && travel === 0 && shownFor > 2.6 + rehearsed * 0.25) {
      const next = parts[rehearsed];
      if (next) {
        rehearsed++;
        live(cameraAt(next), true);
      }
    }
    const predicting = lens && now - pointer.at < 60;
    if (arrived || underway || changed || (lens && pointer.moved) || predicting) {
      stage.clear();
      picture({ camera, painted, soft: travel === 1 }, false);
      if (lens) drawLens(point);
      const cut = lens && !pointer.hand ? holeAt(...point, radius() * pointer.seen) : '';
      if (hung && cut !== hole) hung.style.clipPath = hole = cut;
      changed = arrived = false;
    }
    pointer.moved = false;
    frame = requestAnimationFrame(step);
  };

  resize();
  measure();
  const watcher = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry?.isIntersecting) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  });
  watcher.observe(root);
  // Cards forget everything now and then, for instance when a laptop wakes up. Then it all begins
  // again, where the visitor left it.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    watcher.disconnect();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    ending.abort();
    artist.terminate();
    crew.terminate();
    canvas.remove();
    veil.remove();
    leave();
    void startVisit(root, scene);
  });
  let timer = 0;
  addEventListener(
    'resize',
    () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        resize();
        measure();
      }, 150);
    },
    { signal },
  );
  return arrival;
}
