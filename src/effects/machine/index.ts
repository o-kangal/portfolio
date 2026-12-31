// Puts the room on the page: the still layers are drawn once per size, the moving parts on every
// frame. The story follows the scroll and never holds it.
import {
  chapters,
  depth,
  drawBoard,
  drawCloud,
  drawFace,
  drawGears,
  drawHousehold,
  drawKey,
  drawLamp,
  drawLock,
  drawMarble,
  drawShackle,
  drawSign,
  drawSmallLife,
  drawTail,
  drawTape,
  lamp,
  layers,
  paint,
  world,
  type Layer,
  type Moment,
} from './room';

export function startMachine(root: HTMLElement): void {
  const canvas = root.querySelector('canvas');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const captions = [...root.querySelectorAll<HTMLElement>('[data-chapter]')];
  const text = canvas.dataset['text'] ?? '';
  const name = canvas.dataset['name'] ?? '';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let scale = 1;
  const drawn = new Map<Layer, HTMLCanvasElement>();
  const resize = (): void => {
    const width = canvas.clientWidth;
    const next = Math.min(2, (width / world.width) * Math.min(2, window.devicePixelRatio || 1));
    if (Math.abs(next - scale) < 0.01 && drawn.size > 0) return;
    scale = next;
    canvas.width = Math.round(world.width * scale);
    canvas.height = Math.round(world.height * scale);
    for (const layer of layers) {
      const sheet = document.createElement('canvas');
      sheet.width = canvas.width;
      sheet.height = canvas.height;
      const pen = sheet.getContext('2d');
      if (!pen) continue;
      pen.setTransform(scale, 0, 0, scale, 0, world.top * scale);
      paint[layer](pen);
      if (layer === 'shell') drawSign(pen, name);
      drawn.set(layer, sheet);
    }
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let p = 0;
  let pokedAt = -99;
  let dark = 0;
  let lightsOff = false;

  const goal = (): number => {
    const box = root.getBoundingClientRect();
    return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
  };

  const draw = (seconds: number): void => {
    const time = still ? 0 : seconds;
    const moment: Moment = {
      p,
      time,
      redraw: still ? 0 : Math.floor(seconds * 7) % 4,
      poked: seconds - pokedAt,
    };
    const near = (d: number, action: () => void): void => {
      ctx.save();
      ctx.translate(-pointer.x * d * 9, -pointer.y * d * 5);
      action();
      ctx.restore();
    };
    const sheet = (layer: Layer, dy = 0): void =>
      near(depth[layer], () => {
        const image = drawn.get(layer);
        if (image) ctx.drawImage(image, 0, dy - world.top, world.width, world.height);
      });

    ctx.setTransform(scale, 0, 0, scale, 0, world.top * scale);
    ctx.clearRect(0, -world.top, world.width, world.height);
    sheet('shell');
    near(depth.shell, () => drawSmallLife(ctx, { ...moment }));
    sheet('furniture');
    near(depth.furniture, () => {
      drawCloud(ctx, moment);
      drawGears(ctx, moment);
      drawBoard(ctx, text, moment);
      drawLamp(ctx, moment);
      drawHousehold(ctx, { ...moment });
    });
    near(depth.body, () => drawShackle(ctx, moment));
    near(depth.rails, () => drawMarble(ctx, moment));
    sheet('rails');
    const breath = Math.sin(time * 1.5) * 1.2;
    near(depth.body, () => {
      ctx.translate(0, breath * 0.4);
      drawTail(ctx, moment);
    });
    sheet('body', breath * 0.4);
    near(depth.body, () => {
      ctx.translate(0, breath * 0.4);
      drawLock(ctx, moment);
      drawTape(ctx, moment);
      drawKey(ctx, moment);
    });
    sheet('head', breath);
    near(depth.head, () => {
      ctx.translate(0, breath);
      drawFace(ctx, moment);
    });
    sheet('front');
    if (dark > 0.01) night();
  };

  /** With the lamp off, only the moon in the window and the lock are left to see by. */
  const night = (): void => {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = dark * 0.72;
    ctx.fillStyle = '#1d2547';
    ctx.fillRect(0, -world.top, world.width, world.height);
    ctx.globalCompositeOperation = 'soft-light';
    for (const [x, y, r] of [
      [331, 415, 190],
      [600, 532, 150],
    ] as const) {
      const glow = ctx.createRadialGradient(x, y, 10, x, y, r);
      glow.addColorStop(0, '#fff2b8');
      glow.addColorStop(1, 'transparent');
      ctx.globalAlpha = dark;
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  };

  let shown = -1;
  const tell = (): void => {
    const now = chapters.filter((from) => p >= from - 0.002).length - 1;
    if (now === shown) return;
    shown = now;
    for (const [i, caption] of captions.entries()) {
      if (i === now) caption.setAttribute('aria-current', 'step');
      else caption.removeAttribute('aria-current');
    }
  };

  let frame = 0;
  let last = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    p += (goal() - p) * (1 - Math.exp(-dt * 9));
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 5));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 5));
    dark += ((lightsOff ? 1 : 0) - dark) * (1 - Math.exp(-dt * 8));
    draw(now / 1000);
    tell();
    frame = requestAnimationFrame(loop);
  };
  const run = (on: boolean): void => {
    cancelAnimationFrame(frame);
    if (!on) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  resize();
  p = goal();
  tell();
  if (still) {
    const show = (): void => {
      p = goal();
      draw(0);
      tell();
    };
    show();
    addEventListener('scroll', show, { passive: true });
  } else {
    new IntersectionObserver(([entry]) => run(entry?.isIntersecting === true)).observe(canvas);
    addEventListener(
      'pointermove',
      (event) => {
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true },
    );
  }
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      resize();
      draw(performance.now() / 1000);
    }, 150);
  });
  canvas.addEventListener('click', (event) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [
      ((event.clientX - box.left) / box.width) * world.width,
      ((event.clientY - box.top) / box.height) * world.height - world.top,
    ];
    if (Math.hypot(x - lamp[0], y - lamp[1]) < 60) lightsOff = !lightsOff;
    else if (x > 340 && x < 760 && y > 410 && y < 700) pokedAt = performance.now() / 1000;
    if (still) draw(0);
  });
}
