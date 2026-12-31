// Looking at the machine: a pale drawing, a lens that shows what the eye misses, paint that
// spreads over the part one looks at, and a camera that goes in.
import { drawBack, drawFront, drawLife, drawTurning, regions, world, type Region } from './corner';
import { random } from './ink';
import { black, type Sheet } from './pen';

const zoom = 2.5;
const pale = 0.24;

const canvasOf = (
  w: number,
  h: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
};

interface Camera {
  x: number;
  y: number;
  k: number;
}

export function startLens(root: HTMLElement): void {
  const view = root.querySelector('canvas');
  const out = view?.getContext('2d');
  if (!view || !out) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches || root.dataset['lens'] === 'on';

  // --- The drawing, once, large enough for the lens ---
  const sheetOf = (
    draw: (s: Sheet) => void,
    water: CanvasRenderingContext2D,
  ): HTMLCanvasElement => {
    const { canvas, ctx } = canvasOf(world.width * zoom, world.height * zoom);
    ctx.scale(zoom, zoom);
    ctx.strokeStyle = black;
    ctx.lineCap = 'round';
    draw({ ink: ctx, water });
    return canvas;
  };
  const paint = canvasOf(world.width, world.height);
  const back = sheetOf(drawBack, paint.ctx);
  const front = sheetOf(drawFront, paint.ctx);

  let ratio = 1;
  let near: { back: HTMLCanvasElement; front: HTMLCanvasElement } = { back, front };
  let mixing = canvasOf(1, 1);
  const lensMixing = canvasOf(10, 10);
  const home: Camera = { x: 0, y: 0, k: 1 };
  /** Thin lines survive being made smaller only when it is done in steps. */
  const shrink = (source: HTMLCanvasElement, scale: number): HTMLCanvasElement => {
    let from = source;
    while (from.width / 2 > world.width * scale) {
      const half = canvasOf(from.width / 2, from.height / 2);
      half.ctx.drawImage(from, 0, 0, half.canvas.width, half.canvas.height);
      from = half.canvas;
    }
    const last = canvasOf(world.width * scale, world.height * scale);
    last.ctx.drawImage(from, 0, 0, last.canvas.width, last.canvas.height);
    return last.canvas;
  };
  const resize = (): void => {
    ratio = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [root.clientWidth, root.clientHeight];
    view.width = Math.round(w * ratio);
    view.height = Math.round(h * ratio);
    home.k = Math.min(w / world.width, (h - 8) / world.height);
    home.x = (w - world.width * home.k) / 2;
    home.y = (h - world.height * home.k) / 2;
    near = { back: shrink(back, home.k * ratio), front: shrink(front, home.k * ratio) };
    mixing = canvasOf(view.width, view.height);
    root.style.setProperty('--k', String(home.k));
    root.style.setProperty('--x', `${String(home.x)}px`);
    root.style.setProperty('--y', `${String(home.y)}px`);
  };

  // --- Paint that spreads ---
  const wet = regions.map((region, i) => {
    const chance = random(40 + i);
    const drops = Array.from({ length: 46 }, () => ({
      x: region.x + (0.06 + chance() * 0.88) * region.w,
      y: region.y + (0.04 + chance() * 0.92) * region.h,
      r: 62 + chance() * 62,
    }));
    return { region, drops, spread: 0, from: { x: 0, y: 0 } };
  });
  const mask = canvasOf(world.width / 2, world.height / 2);
  const soak = (): void => {
    const { ctx, canvas } = mask;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(0.5, 0.5);
    for (const { drops, spread, from } of wet) {
      if (spread < 0.01) continue;
      for (const drop of drops) {
        const far = Math.hypot(drop.x - from.x, drop.y - from.y) / 820;
        const t = Math.min(1, Math.max(0, (spread * 1.75 - far) / 0.75));
        if (t <= 0) continue;
        const r = drop.r * (0.25 + 0.75 * t);
        const g = ctx.createRadialGradient(drop.x, drop.y, r * 0.55, drop.x, drop.y, r);
        g.addColorStop(0, `rgba(0,0,0,${String(t)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(drop.x - r, drop.y - r, r * 2, r * 2);
      }
    }
  };

  /** The whole picture, as seen by a camera, onto a canvas of `w` by `h` device pixels. */
  const picture = (
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    scale: number,
    mix: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D },
    base: number,
    time: number,
  ): void => {
    const sharp = camera.k > home.k * 1.05;
    const place = (target: CanvasRenderingContext2D): void =>
      target.setTransform(
        camera.k * scale,
        0,
        0,
        camera.k * scale,
        camera.x * scale,
        camera.y * scale,
      );
    place(ctx);
    ctx.lineCap = 'round';
    ctx.drawImage(sharp ? back : near.back, 0, 0, world.width, world.height);
    drawTurning(ctx, time);
    ctx.drawImage(sharp ? front : near.front, 0, 0, world.width, world.height);
    drawLife(ctx, time);
    mix.ctx.setTransform(1, 0, 0, 1, 0, 0);
    mix.ctx.globalCompositeOperation = 'copy';
    mix.ctx.fillStyle = `rgba(0,0,0,${String(base)})`;
    mix.ctx.fillRect(0, 0, mix.canvas.width, mix.canvas.height);
    mix.ctx.globalCompositeOperation = 'source-over';
    place(mix.ctx);
    mix.ctx.drawImage(mask.canvas, 0, 0, world.width, world.height);
    mix.ctx.globalCompositeOperation = 'source-in';
    mix.ctx.drawImage(paint.canvas, 0, 0, world.width, world.height);
    mix.ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(mix.canvas, 0, 0);
    ctx.restore();
  };

  // --- Where one looks, and going in ---
  const pointer = { x: -999, y: -999, tx: -999, ty: -999, seen: 0, over: false };
  let active: Region | undefined;
  let inside: Region | undefined;
  let travel = 0;
  const links = [...root.querySelectorAll<HTMLElement>('[data-region]')];
  const card = root.querySelector<HTMLElement>('[data-card]');

  const look = (region: Region | undefined, x: number, y: number): void => {
    if (region === active) return;
    active = region;
    const target = wet.find((w) => w.region === region);
    if (target && target.spread < 0.05) target.from = { x, y };
    for (const link of links)
      link.toggleAttribute('data-on', link.dataset['region'] === region?.id);
  };
  const toWorld = (x: number, y: number): [number, number] => [
    (x - home.x) / home.k,
    (y - home.y) / home.k,
  ];
  const regionAt = (x: number, y: number): Region | undefined =>
    regions.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h + 30);
  const enter = (region: Region): void => {
    look(region, region.x + region.w / 2, region.y + region.h / 2);
    inside = region;
    root.dataset['inside'] = region.id;
    for (const part of card?.querySelectorAll<HTMLElement>('[data-about]') ?? [])
      part.hidden = part.dataset['about'] !== region.id;
    card?.querySelector('button')?.focus({ preventScroll: true });
  };
  const leave = (): void => {
    const link = links.find((l) => l.dataset['region'] === inside?.id);
    inside = undefined;
    delete root.dataset['inside'];
    link?.focus({ preventScroll: true });
  };

  root.addEventListener('pointermove', (event) => {
    const box = root.getBoundingClientRect();
    [pointer.tx, pointer.ty] = [event.clientX - box.left, event.clientY - box.top];
    if (!pointer.over) [pointer.x, pointer.y] = [pointer.tx, pointer.ty];
    pointer.over = event.pointerType === 'mouse' || root.dataset['lens'] === 'on';
    if (!inside && pointer.over) {
      const at = toWorld(pointer.tx, pointer.ty);
      look(regionAt(...at), ...at);
    }
  });
  root.addEventListener('pointerleave', () => {
    pointer.over = false;
    if (!inside) look(undefined, 0, 0);
  });
  view.addEventListener('click', (event) => {
    if (inside) {
      leave();
      return;
    }
    const box = root.getBoundingClientRect();
    const at = toWorld(event.clientX - box.left, event.clientY - box.top);
    const region = regionAt(...at);
    if (!region) {
      look(undefined, 0, 0);
      return;
    }
    // Without a pointer the first tap shows a part, the second goes in.
    if (fine || region === active) enter(region);
    else look(region, ...at);
  });
  for (const link of links) {
    const region = regions.find((r) => r.id === link.dataset['region']);
    if (!region) continue;
    link.addEventListener('focus', () =>
      look(region, region.x + region.w / 2, region.y + region.h * 0.8),
    );
    link.addEventListener('click', () => enter(region));
  }
  card?.querySelector('button')?.addEventListener('click', leave);
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && inside) leave();
  });

  const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  let target: Region = regions[0];
  const cameraNow = (): Camera => {
    if (travel <= 0) return home;
    const [w, h] = [root.clientWidth, root.clientHeight];
    const wide = w > 800;
    const k = Math.min((w * (wide ? 0.56 : 1)) / target.w, h / (target.h * 0.62));
    const [cx, cy] = [target.x + target.w / 2, target.y + target.h * 0.44];
    const to: Camera = {
      k,
      x: w * (wide ? 0.34 : 0.5) - cx * k,
      y: h * (wide ? 0.5 : 0.3) - cy * k,
    };
    const t = ease(travel);
    // The scale grows evenly to the eye, and the target stays on a straight path.
    const now = home.k * (to.k / home.k) ** t;
    const share = (now - home.k) / (to.k - home.k || 1);
    const [hx, hy] = [home.x + cx * home.k, home.y + cy * home.k];
    const [tx, ty] = [to.x + cx * k, to.y + cy * k];
    return { k: now, x: hx + (tx - hx) * share - cx * now, y: hy + (ty - hy) * share - cy * now };
  };

  const lens = (time: number): void => {
    const size = Math.min(132, root.clientWidth * 0.13) * pointer.seen;
    if (size < 4) return;
    const power = 2.35;
    const [wx, wy] = toWorld(pointer.x, pointer.y);
    const box = Math.ceil(size * 2 * ratio);
    const { canvas, ctx } = glass;
    if (canvas.width < box) {
      canvas.width = canvas.height = box;
      lensMixing.canvas.width = lensMixing.canvas.height = box;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#f8f4ea';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const k = home.k * power;
    picture(ctx, { k, x: size - wx * k, y: size - wy * k }, ratio, lensMixing, 0.72, time);
    out.save();
    out.setTransform(ratio, 0, 0, ratio, 0, 0);
    const [x, y] = [pointer.x, pointer.y];
    // The handle goes away from what one looks at.
    out.strokeStyle = black;
    out.lineCap = 'round';
    for (const [w, c] of [
      [15, black],
      [11.5, '#a98352'],
      [3, '#c6a474'],
    ] as const) {
      out.lineWidth = w;
      out.strokeStyle = c;
      out.beginPath();
      out.moveTo(x + size * 0.79, y + size * 0.79);
      out.lineTo(x + size * 1.32, y + size * 1.32);
      out.stroke();
    }
    out.beginPath();
    out.arc(x, y, size, 0, 7);
    out.save();
    out.clip();
    out.drawImage(
      canvas,
      0,
      0,
      canvas.width,
      canvas.height,
      x - size,
      y - size,
      canvas.width / ratio,
      canvas.height / ratio,
    );
    const shine = out.createRadialGradient(x, y, size * 0.72, x, y, size);
    shine.addColorStop(0, 'rgba(60,45,25,0)');
    shine.addColorStop(1, 'rgba(60,45,25,.24)');
    out.fillStyle = shine;
    out.fillRect(x - size, y - size, size * 2, size * 2);
    out.restore();
    for (const [w, c] of [
      [9, black],
      [6.4, '#bd9a55'],
      [1.6, '#e6cd95'],
    ] as const) {
      out.lineWidth = w;
      out.strokeStyle = c;
      out.beginPath();
      out.arc(x, y, size + 2, 0, 7);
      out.stroke();
    }
    out.restore();
  };
  const glass = canvasOf(10, 10);

  const draw = (time: number): void => {
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.globalCompositeOperation = 'source-over';
    out.clearRect(0, 0, view.width, view.height);
    soak();
    picture(out, cameraNow(), ratio, mixing, pale, time);
    if (fine) lens(time);
  };

  let last = performance.now();
  let frame = 0;
  const step = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const toward = (value: number, goal: number, rate: number): number =>
      value + (goal - value) * (1 - Math.exp(-dt * rate));
    pointer.x = toward(pointer.x, pointer.tx, 22);
    pointer.y = toward(pointer.y, pointer.ty, 22);
    pointer.seen = toward(pointer.seen, pointer.over && !inside && travel < 0.02 ? 1 : 0, 14);
    for (const w of wet) {
      const goal = w.region === active ? 1 : 0;
      w.spread +=
        Math.sign(goal - w.spread) * Math.min(Math.abs(goal - w.spread), dt / (goal ? 1.1 : 0.7));
    }
    if (inside) target = inside;
    const going = inside ? 1 : 0;
    travel += Math.sign(going - travel) * Math.min(Math.abs(going - travel), still ? 1 : dt / 1.25);
    root.toggleAttribute('data-arrived', travel > 0.72 && inside !== undefined);
    draw(still ? 4 : now / 1000);
    frame = requestAnimationFrame(step);
  };

  resize();
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry?.isIntersecting) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }).observe(view);
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(resize, 150);
  });
  root.toggleAttribute('data-ready', true);
}
