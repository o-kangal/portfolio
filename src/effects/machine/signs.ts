// The names of the rooms: boards that hang from arms reaching out of the house, into the open sky,
// where they can be read from afar. Each is made of what its room has plenty of.
import { box, curve, oval, random, type Context, type Point } from './ink';
import { advance, write } from './letters';
import { block, rod, stroke } from './live';
import { black, dot, hair } from './pen';

interface Post {
  /** The edge of the board nearest to the house, and which way it grows from there. */
  x: number;
  y: number;
  way: 1 | -1;
  /** The arm, from the house outwards; its end follows the board. */
  arm: readonly Point[];
  /** What holds it from below or above. */
  brace?: readonly Point[];
  wood: string;
  board: 'plank' | 'plate' | 'print' | 'slate' | 'arrow' | 'cage' | 'plaque';
  tint: string;
}

const beam = '#dcc79c';
const iron = '#c3ccd0';
const posts: Readonly<Record<string, Post>> = {
  contact: {
    x: 552,
    y: 34,
    way: -1,
    arm: [
      [583, 58],
      [584, 24],
    ],
    wood: iron,
    board: 'arrow',
    tint: '#b9694a',
  },
  about: {
    x: 730,
    y: 76,
    way: 1,
    arm: [
      [717, 222],
      [716, 66],
    ],
    wood: beam,
    board: 'plaque',
    tint: '#c2963f',
  },
  articles: {
    x: 1332,
    y: 230,
    way: 1,
    arm: [[1299, 220]],
    brace: [
      [1302, 252],
      [1326, 221],
    ],
    wood: beam,
    board: 'print',
    tint: '#c98f86',
  },
  experience: {
    x: 238,
    y: 318,
    way: -1,
    arm: [[289, 304]],
    brace: [
      [291, 344],
      [250, 305],
    ],
    wood: iron,
    board: 'cage',
    tint: '#8d7f97',
  },
  projects: {
    x: 1290,
    y: 552,
    way: 1,
    arm: [[1165, 538]],
    brace: [
      [1167, 580],
      [1216, 539],
    ],
    wood: beam,
    board: 'plank',
    tint: '#c9a56a',
  },
  skills: {
    x: 212,
    y: 728,
    way: -1,
    arm: [[304, 716]],
    wood: iron,
    board: 'plate',
    tint: '#7d93a3',
  },
  education: {
    x: 1318,
    y: 842,
    way: 1,
    arm: [[1281, 830]],
    brace: [
      [1283, 866],
      [1314, 831],
    ],
    wood: beam,
    board: 'slate',
    tint: '#8f9a6b',
  },
};

const letters = 20;
const pad = 15;
const high = 41;

/** Where the board of a room hangs, for its name; the page puts its button there. */
export function signBox(id: string, name: string): { x: number; y: number; w: number; h: number } {
  const post = posts[id];
  const w = Array.from(name).length * letters * advance - letters * 0.3 + pad * 2;
  return post
    ? { x: post.way > 0 ? post.x : post.x - w, y: post.y, w, h: high }
    : { x: 0, y: 0, w, h: high };
}

const strength = (alpha: number): string =>
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');

/** How far back a board leans, so many seconds after somebody has knocked on it. */
const knocked = (since: number): number =>
  since < 0 || since > 2.4 ? 0 : Math.exp(-2.3 * since) * Math.sin(since * 9.5) * 0.85;

/**
 * `notice` is how much somebody is looking at the room it belongs to, `since` how long ago the
 * board was knocked on.
 */
export function drawNameSign(
  ctx: Context,
  id: string,
  name: string,
  notice: number,
  t: number,
  since: number,
): void {
  const post = posts[id];
  if (!post || !name) return;
  const { x, y, w, h } = signBox(id, name);
  const { way, arm, brace, wood, board, tint } = post;
  const last = arm.at(-1) ?? [x, y];
  const tip: Point = [way > 0 ? x + w + 9 : x - 9, last[1] - 2];
  if (brace) rod(ctx, brace, 4.6, wood);
  rod(ctx, [...arm, tip], 6.6, wood);
  block(ctx, oval(...tip, 4.4), 1, wood);
  if (wood === iron)
    for (const k of [0.25, 0.75]) {
      const px = last[0] + (tip[0] - last[0]) * k;
      block(ctx, box(px - 2.6, last[1] - 6.6, 5.2, 11.5), 0.9, wood);
    }

  // What holds the arm to the house.
  const [foot] = arm;
  if (foot) {
    const [fx, fy] = foot;
    const plate = arm.length > 1 ? box(fx - 8, fy - 3, 16, 6) : box(fx - 3, fy - 9, 6, 18);
    block(ctx, plate, 1.1, wood);
    for (const d of [-5.5, 5.5])
      dot(ctx, arm.length > 1 ? fx + d : fx, arm.length > 1 ? fy : fy + d, 1.1);
    const low = brace?.[0];
    if (low) block(ctx, box(low[0] - 2.6, low[1] - 5, 5.2, 10), 1, wood);
  }

  // It hangs from two short chains and is never quite still.
  const from = last[1] + 2;
  const seed = x + y;
  ctx.save();
  ctx.translate(x + w / 2, from);
  ctx.rotate(Math.sin(t * 0.9 + seed) * 0.011 + Math.sin(t * 5) * 0.022 * notice);
  // Knocked on, it swings away from the visitor and back: shorter and smaller, then larger.
  const lean = knocked(since);
  const size = 1 - Math.sin(lean) * 0.09;
  ctx.scale(size, size * Math.cos(lean));
  ctx.translate(-w / 2, y - from);
  for (const px of [w * 0.16, w * 0.84]) {
    if (board === 'print') continue;
    for (let i = 0; i < 3; i++)
      stroke(ctx, oval(px, from - y + 2 + ((y - from) / 3) * (i + 0.4), 1.7, 2.9), 0.9);
  }
  const wash = `${tint}${strength(0.3 + notice * 0.4)}`;
  const chance = random(Math.round(seed));
  const bump = (): number => (chance() - 0.5) * 2.4;
  const plain: Point[] = [
    [bump(), bump()],
    [w + bump(), bump()],
    [w + bump(), h + bump()],
    [bump(), h + bump()],
  ];
  const rivets = (inset: number): void => {
    for (const [px, py] of [
      [inset, inset],
      [w - inset, inset],
      [w - inset, h - inset],
      [inset, h - inset],
    ] as const)
      dot(ctx, px, py, 1.3);
  };
  if (board === 'arrow') {
    // It points at the tower.
    block(
      ctx,
      [
        [0, 0],
        [w - 3, 1],
        [w + 15, h / 2],
        [w - 3, h],
        [1, h - 1],
      ],
      1.7,
      wash,
    );
    rivets(5);
  } else if (board === 'plaque') {
    const [a, b] = [w / 2, h / 2];
    const shape = curve(
      Array.from({ length: 16 }, (_, i): Point => {
        const u = (i / 16) * Math.PI * 2;
        const round = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.42;
        return [a + round(Math.cos(u)) * (a + 1), b + round(Math.sin(u)) * (b + 1)];
      }),
      true,
    );
    block(ctx, shape, 1.7, wash);
    for (const px of [6, w - 6]) dot(ctx, px, h / 2, 1.5);
  } else if (board === 'print') {
    // Hung up to dry; one corner has curled.
    block(
      ctx,
      [
        [0, 0],
        [w, 1],
        [w - 1, h],
        [11, h + 1],
        [0, h - 9],
      ],
      1.4,
      wash,
    );
    block(
      ctx,
      [
        [0, h - 9],
        [10, h - 8],
        [11, h + 1],
      ],
      1,
    );
    for (const px of [w * 0.16, w * 0.84])
      block(ctx, box(px - 2.4, from - y - 6, 4.8, 17), 1, beam);
  } else {
    block(ctx, plain, 1.7, wash);
    if (board === 'plank') {
      ctx.strokeStyle = '#8a7155';
      for (let i = 0; i < 9; i++) {
        const [px, py] = [8 + chance() * (w - 50), 4 + chance() * (h - 8)];
        hair(ctx, px, py, px + 16 + chance() * 24, py + bump() * 0.4, chance, 0.6);
      }
      ctx.strokeStyle = black;
      rivets(5);
    } else if (board === 'plate') rivets(5);
    else {
      const inset = board === 'slate' ? 4 : 3.4;
      stroke(
        ctx,
        [
          [inset, inset],
          [w - inset, inset],
          [w - inset, h - inset],
          [inset, h - inset],
          [inset, inset],
        ],
        0.9,
      );
      if (board === 'slate') {
        // A piece of chalk on its edge.
        block(ctx, box(w * 0.7, h - 1, 13, 3.6), 0.9);
      }
    }
  }
  write(ctx, name, pad, (h - letters) / 2, letters, {
    seed: Math.round(seed),
    width: 3.5,
    colour: black,
  });
  ctx.restore();
}
