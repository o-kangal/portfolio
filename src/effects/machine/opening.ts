// The opening: the sign has been read, the house is drawn, and two engineers haul the one up so
// that the other can be seen.
import { hire, put, type Engineer } from './engineers';
import { nib, oval, type Context, type Point } from './ink';
import { clamp, soft, stroke } from './live';
import { closed } from './pen';

/** When the sign may go, in milliseconds after the page began: long enough to be read. */
const read = 2500;
const hauling = 1.25;

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms));
  });

/** Runs the opening once `ready` is; resolves when the house belongs to the visitor. */
export async function runOpening(
  scene: HTMLElement,
  house: HTMLElement,
  ready: Promise<void>,
): Promise<void> {
  const sign = scene.querySelector<HTMLElement>('[data-sign]');
  const hands = scene.querySelector<HTMLCanvasElement>('[data-hands]');
  if (!sign) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Measured by the page's own clock, so a slow script doesn't make anybody read twice.
  await Promise.all([ready, wait(read - 900 - performance.now())]);
  const finish = (): void => {
    scene.dataset['state'] = 'up';
    sign.style.transform = '';
  };
  if (still || !hands) {
    house.dataset['shown'] = '';
    finish();
    return;
  }

  const from = sign.getBoundingClientRect();
  // Where the sign will hang: asked of the stylesheet, not repeated here.
  const style = getComputedStyle(scene);
  const size = parseFloat(style.getPropertyValue('--up-size')) * window.innerWidth * 0.01;
  const small = Math.max(parseFloat(style.getPropertyValue('--up-least')), size) / from.width;
  const goal = {
    x: parseFloat(style.getPropertyValue('--up-x')) + (from.width * small) / 2,
    y: parseFloat(style.getPropertyValue('--up-y')),
  };

  const ctx = hands.getContext('2d');
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [hands.clientWidth, hands.clientHeight];
  hands.width = w * ratio;
  hands.height = h * ratio;
  const crew = [hire(1, 92, 'cap'), hire(7, 96, 'helmet')];

  const began = performance.now();
  await new Promise<void>((done) => {
    const frame = (now: number): void => {
      const t = (now - began) / 1000;
      // They walk in, take hold, and heave three times.
      const arrive = soft(t / 0.9);
      const haul = clamp((t - 0.95) / hauling);
      const beats = 3;
      const b = haul * beats;
      const up = haul >= 1 ? 1 : (Math.floor(b) + soft((b % 1) * 1.25)) / beats;
      const gone = clamp((t - 0.95 - hauling) / 0.55);
      if (haul > 0) {
        if (scene.dataset['state'] !== 'hauling') {
          scene.dataset['state'] = 'hauling';
          house.dataset['shown'] = '';
        }
        const k = 1 + (small - 1) * up;
        const x = (goal.x - (from.left + from.width / 2)) * soft(up);
        const y = (goal.y - from.top) * up;
        const swing = Math.sin(t * 9) * (1 - gone) * 1.1 * Math.min(1, haul * 4);
        sign.style.transform = `translate(${String(x)}px,${String(y)}px) rotate(${String(swing)}deg) scale(${String(k)})`;
      }
      if (ctx) drawHands(ctx, crew, { t, arrive, haul, pull: b % 1, gone, w, h, ratio });
      if (gone < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });
  finish();
  hands.remove();
}

interface Hauling {
  t: number;
  arrive: number;
  haul: number;
  pull: number;
  gone: number;
  w: number;
  h: number;
  ratio: number;
}

function drawHands(ctx: Context, crew: readonly Engineer[], s: Hauling): void {
  const { t, arrive, haul, pull, gone, w, h, ratio } = s;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  nib.scale = 1;
  const busy = haul > 0 && haul < 1;
  const effort = busy ? Math.sin(Math.min(1, pull * 1.25) * Math.PI) : 0;
  const rope = w - 118;
  ctx.globalAlpha = Math.min(1, arrive * 3) * (1 - gone);
  // The rope they pull comes from a pulley somewhere above.
  stroke(
    ctx,
    [
      [rope, -10],
      [rope + effort * 3, h * 0.5],
      [rope, h - 46],
      [rope + 1, h - 12],
    ],
    2.4,
    '#7a6248',
  );
  // What has come down already lies between their feet.
  for (let i = 0; i < 1 + Math.floor(haul * 3); i++)
    stroke(
      ctx,
      closed(oval(rope + (i % 2 ? 3 : -2), h - 9 - i * 2.6, 13 - i, 3.4)),
      2.2,
      '#7a6248',
    );
  for (const [i, who] of crew.entries()) {
    const walking = arrive < 1 || gone > 0;
    // One on each side of the rope, as sailors do it.
    const side = i === 0 ? 1 : -1;
    const x = rope + side * 27 - (1 - arrive) * (250 + i * 10) - gone * 300;
    const k = who.size / 60;
    // One hand above the other. While the rope comes down both go with it; then they reach up
    // again, one after the other.
    const heave = walking ? 0 : effort;
    const down = busy ? soft(Math.min(1, pull / 0.62)) : 0;
    const again = (from: number): number => (busy ? soft((pull - from) / 0.2) : 0);
    const grip = (from: number, base: number): Point => {
      const up = down - again(from);
      // Where the rope is, seen from a neck that leans back.
      const turn = 0.1 + heave * 0.22;
      const neck: Point = [
        -(3 + heave * 8) - Math.sin(turn) * 19,
        -(19 - heave * 4) - Math.cos(turn) * 19,
      ];
      const [dx, dy] = [Math.abs(rope - x) / k - neck[0], base + up * 17 - 39 - neck[1]];
      return [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];
    };
    put(ctx, who, x, h - 8, {
      face: gone > 0 || (side > 0 && !walking) ? -1 : 1,
      hand: walking ? [9, 11] : grip(0.62, -13 - i * 5),
      other: walking ? [-6, 12] : grip(0.8, -3 - i * 5),
      ...(walking ? { lean: 0.08, walk: t * 4.6 } : { heave }),
    });
  }
  ctx.globalAlpha = 1;
}
