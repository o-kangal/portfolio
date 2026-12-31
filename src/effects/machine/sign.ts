// The first thing anybody sees: clouds, and behind them a carved sign on two ropes.
import { putCat } from './cat';
import { box, curve, gear, ink, oval, random, type Context, type Path, type Point } from './ink';
import { advance, strokesOf, write } from './letters';
import { block, quad, stroke } from './live';
import { black, closed, dot, hair, paper } from './pen';

export const signSize = { width: 800, height: 420 } as const;
/** Where the ropes hold it. */
const ropes = [172, 628] as const;

/** Large letters as a sign painter cuts them: a dark edge, a coloured face and a worn shine. */
function carve(ctx: Context, text: string, x: number, y: number, size: number, seed: number): void {
  const unit = size / 6;
  const chance = random(seed);
  let at = x;
  for (const [i, letter] of Array.from(text).entries()) {
    if (letter === ' ') {
      at += size * 0.62;
      continue;
    }
    const lift = (chance() - 0.5) * size * 0.07;
    const lines = strokesOf(letter).map((line) =>
      line.map(([gx, gy]): Point => [at + gx * unit, y + lift + gy * unit]),
    );
    const layer = (width: number, colour: string, dx = 0, dy = 0): void => {
      for (const [k, line] of lines.entries()) {
        ink(
          ctx,
          line.map(([px, py]) => [px + dx, py + dy]),
          { seed: seed + i * 9 + k, width, wobble: 0.9, colour },
        );
      }
    };
    layer(size * 0.27, '#8d7a63', size * 0.045, size * 0.055);
    layer(size * 0.27, black);
    layer(size * 0.19, '#d98f6d');
    layer(size * 0.03, '#f6e3cd', -size * 0.03, -size * 0.02);
    at += size * advance;
  }
}
const carvedWidth = (text: string, size: number): number =>
  Array.from(text).reduce((sum, letter) => sum + size * (letter === ' ' ? 0.62 : advance), 0) -
  size * 0.25;

function leaf(ctx: Context, x: number, y: number, a: number, long: number, seed: number): void {
  const [c, d] = [Math.cos(a), Math.sin(a)];
  const at = (px: number, py: number): Point => [x + px * c - py * d, y + px * d + py * c];
  const shape = curve(
    [at(0, 0), at(long * 0.35, -long * 0.24), at(long, 0), at(long * 0.4, long * 0.2)],
    true,
  );
  block(ctx, shape, 1.2, '#8f9a6b77');
  stroke(ctx, [at(0, 0), at(long * 0.86, 0)], 0.8);
  const chance = random(seed);
  for (let i = 1; i < 4; i++) {
    const [p, q] = [
      at(long * 0.2 * i, 0),
      at(long * (0.2 * i + 0.12), (i % 2 ? -1 : 1) * long * 0.12),
    ];
    hair(ctx, ...p, ...q, chance, 0.6);
  }
}

export function drawSign(ctx: Context, name: string, title: string): void {
  const chance = random(5);
  ctx.strokeStyle = black;
  // Ropes, up and out of the picture.
  for (const x of ropes) {
    for (const [dx, seed] of [
      [-2.4, 1],
      [2.4, 2],
    ] as const) {
      ink(
        ctx,
        [
          [x + dx, -620],
          [x + dx * 1.2, -300],
          [x + dx, 74],
        ],
        { seed: seed + x, width: 1.5, wobble: 1.4, colour: black },
      );
    }
    for (let y = -620; y < 72; y += 11) hair(ctx, x - 2.4, y, x + 2.6, y + 6, chance, 0.9);
  }
  // The board: old wood that was once a door.
  const edge = curve(
    [
      [44, 92],
      [150, 78],
      [300, 86],
      [400, 70],
      [500, 86],
      [650, 78],
      [756, 92],
      [768, 160],
      [758, 240],
      [770, 322],
      [752, 372],
      [640, 382],
      [520, 374],
      [400, 392],
      [280, 374],
      [160, 384],
      [48, 372],
      [30, 322],
      [42, 240],
      [32, 160],
    ],
    true,
  );
  const drop = edge.map(([x, y]): Point => [x + 6, y + 8]);
  ctx.fillStyle = '#6b5a4422';
  ctx.beginPath();
  for (const [x, y] of drop) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  block(ctx, edge, 2.6, '#c9a56a66');
  // Boards and their grain.
  for (const y of [146, 206, 268, 330])
    ink(
      ctx,
      [
        [46, y + (chance() - 0.5) * 6],
        [300, y + (chance() - 0.5) * 6],
        [754, y + (chance() - 0.5) * 6],
      ],
      { seed: y, width: 1.1, wobble: 1.6, colour: '#7a6248' },
    );
  ctx.strokeStyle = '#8a7155';
  for (let i = 0; i < 90; i++) {
    const [x, y] = [56 + chance() * 640, 96 + chance() * 276];
    hair(ctx, x, y, x + 14 + chance() * 46, y + (chance() - 0.5) * 3, chance, 0.6);
  }
  ctx.strokeStyle = black;
  // A carved frame inside the edge.
  const frame = curve(
    [
      [70, 116],
      [240, 106],
      [400, 100],
      [560, 106],
      [730, 116],
      [738, 230],
      [730, 346],
      [560, 354],
      [400, 362],
      [240, 354],
      [70, 346],
      [62, 230],
    ],
    true,
  );
  ink(ctx, closed(frame), { seed: 31, width: 2, wobble: 1, colour: black });
  ink(
    ctx,
    closed(frame.map(([x, y]): Point => [400 + (x - 400) * 0.976, 231 + (y - 231) * 0.95])),
    { seed: 33, width: 0.9, wobble: 1, colour: black },
  );
  // Machinery in the corners, since this is that kind of house.
  for (const [i, [x, y, r, teeth]] of (
    [
      [74, 120, 30, 13],
      [726, 120, 30, 13],
      [76, 344, 26, 11],
      [724, 344, 26, 11],
    ] as const
  ).entries()) {
    block(ctx, gear(x, y, r, teeth, i * 0.3), 1.8, i % 2 ? '#c2963f77' : '#7d93a366');
    ink(ctx, closed(oval(x, y, r * 0.66)), { seed: 40 + i, width: 1, wobble: 0.6, colour: black });
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + i;
      ink(
        ctx,
        [
          [x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2],
          [x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64],
        ],
        { seed: 50 + k, width: 2, wobble: 0.5, colour: black },
      );
    }
    dot(ctx, x, y, 5);
  }
  // A pipe along the top with its joints, and a gauge that nobody reads.
  const pipe = curve([
    [112, 92],
    [230, 84],
    [400, 78],
    [570, 84],
    [688, 92],
  ]);
  stroke(ctx, pipe, 13);
  stroke(ctx, pipe, 9.6, '#dcc79c');
  for (const x of [150, 262, 538, 650]) {
    const y = 78 + Math.abs(x - 400) * 0.045;
    block(ctx, box(x - 4, y - 9, 8, 19), 1.4, '#c2963f77');
    for (const dy of [-5, 0.5, 6]) dot(ctx, x, y + dy, 1.1);
  }
  block(ctx, oval(400, 80, 21), 2, '#c2963f88');
  block(ctx, oval(400, 80, 15), 1.2, paper);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.8 + i * 0.175);
    hair(
      ctx,
      400 + Math.cos(a) * 10.5,
      80 + Math.sin(a) * 10.5,
      400 + Math.cos(a) * 14,
      80 + Math.sin(a) * 14,
      chance,
      1,
    );
  }
  stroke(
    ctx,
    [
      [397, 83],
      [407, 71],
    ],
    2,
    '#a4452a',
  );
  // Leaves have begun to climb it.
  const vine = curve([
    [118, 372],
    [220, 366],
    [310, 380],
    [400, 372],
    [490, 380],
    [580, 366],
    [682, 372],
  ]);
  ink(ctx, vine, { seed: 70, width: 1.7, wobble: 0.9, colour: '#5f6a45' });
  for (let i = 0; i < 17; i++) {
    const p = vine[4 + i * 4];
    if (p)
      leaf(
        ctx,
        ...p,
        (i % 2 ? 0.7 : -0.9) + chance() * 0.5 + (i > 8 ? Math.PI * 0.12 : Math.PI * 0.9),
        17 + chance() * 9,
        80 + i,
      );
  }
  // Eyelets for the ropes.
  for (const x of ropes) {
    ink(ctx, closed(oval(x, 82, 8, 10)), { seed: x + 5, width: 3, wobble: 0.4, colour: black });
    for (let i = 0; i < 4; i++)
      stroke(
        ctx,
        [
          [x - 6, 62 + i * 3.4],
          [x + 6, 59 + i * 3.4],
        ],
        1.7,
        '#8a7155',
      );
  }
  // The name, and under it what he does.
  const size = Math.min(76, (76 * 600) / carvedWidth(name, 76));
  carve(ctx, name, 400 - carvedWidth(name, size) / 2, 166 + (76 - size) / 2, size, 7);
  const small = 25;
  const wide = title.length * small * advance;
  write(ctx, title, 400 - wide / 2 + small * 0.1, 290, small, {
    seed: 60,
    width: 3,
    colour: black,
  });
  for (const [from, to] of [
    [96, 400 - wide / 2 - 18],
    [400 + wide / 2 + 14, 704],
  ] as const) {
    if (to - from < 16) continue;
    ink(
      ctx,
      curve([
        [from, 303],
        [(from + to) / 2, 299],
        [to, 303],
      ]),
      { seed: from, width: 1.5, wobble: 1, colour: black },
    );
    dot(ctx, from < 400 ? to : from, 303, 2.6);
  }
}

/** Dürüm on top of it: asleep, and a moment after somebody pulled the rope. */
export function drawSleeper(ctx: Context): void {
  putCat(ctx, 0, 0, { pose: 'sleep', t: 0.4, size: 1.7 });
}
export function drawLeaper(ctx: Context): void {
  putCat(ctx, 0, 0, { pose: 'run', t: 0.31, size: 1.7 });
}

/** A cloud of the thin-lined kind; `seed` decides its shape. */
export function drawCloud(ctx: Context, width: number, seed: number): void {
  const chance = random(seed);
  const height = width * (0.3 + chance() * 0.08);
  const bumps = 5 + Math.floor(chance() * 2);
  const top: Point[] = Array.from({ length: bumps }, (_, i) => {
    const u = (i + 0.5) / bumps;
    return [
      width * (0.06 + u * 0.88),
      height * (0.62 - Math.sin(u * Math.PI) * (0.46 + chance() * 0.16)),
    ];
  });
  const outline: Point[] = [[0, height * 0.86]];
  for (const [i, [x, y]] of top.entries()) {
    const r = (width / bumps) * (0.62 + chance() * 0.16);
    const [from, to] = [Math.PI * (i === 0 ? 0.9 : 1.12), Math.PI * (i === bumps - 1 ? 2.1 : 1.88)];
    outline.push(...oval(x, y + r * 0.55, r, r * 0.92, from, to));
  }
  outline.push([width, height * 0.86]);
  const base = curve([
    [width, height * 0.86],
    [width * 0.8, height * 0.98],
    [width * 0.5, height * 0.92],
    [width * 0.2, height],
    [0, height * 0.86],
  ]);
  const shape: Path = [...outline, ...base];
  block(ctx, shape, Math.max(1.4, width / 300), '#c4d3e333');
  // A second, thinner paint on the underside, and curls where the wind has been.
  ctx.fillStyle = '#9db4c633';
  ctx.beginPath();
  for (const [x, y] of [
    ...base,
    [width * 0.12, height * 0.68] as Point,
    [width * 0.5, height * 0.74] as Point,
    [width * 0.88, height * 0.66] as Point,
  ])
    ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const [x, y, r] = [
      width * (0.18 + i * 0.2 + chance() * 0.06),
      height * (0.5 + chance() * 0.22),
      width * (0.03 + chance() * 0.025),
    ];
    ink(
      ctx,
      curve([
        [x - r * 1.6, y],
        [x - r * 0.3, y - r],
        [x + r, y - r * 0.1],
        [x + r * 0.3, y + r * 0.6],
        [x - r * 0.2, y + r * 0.1],
      ]),
      { seed: seed + i, width: Math.max(1.1, width / 420), wobble: 0.8, colour: black },
    );
  }
  for (let i = 0; i < 9; i++) {
    const x = width * (0.1 + chance() * 0.76);
    hair(
      ctx,
      x,
      height * (0.78 + chance() * 0.1),
      x + width * 0.05,
      height * (0.77 + chance() * 0.1),
      chance,
      Math.max(0.7, width / 640),
    );
  }
}

/** The labels that hang from the sign once it is up, and the paper each of them is drawn on. */
export const tags = {
  mail: { x: -4, y: -20, w: 56, h: 64 },
  linkedin: { x: -4, y: -30, w: 56, h: 74 },
  github: { x: -4, y: -17, w: 56, h: 61 },
  cv: { x: -4, y: -14, w: 96, h: 64 },
} as const;
export type Tag = keyof typeof tags;
export const isTag = (kind: string | undefined): kind is Tag => kind !== undefined && kind in tags;

export function drawTag(ctx: Context, kind: Tag): void {
  const from = tags[kind].y + 1;
  for (const x of kind === 'cv' ? [22, 66] : [13, 35])
    stroke(
      ctx,
      [
        [x, from],
        [x + 0.6, 9],
      ],
      1.2,
    );
  if (kind === 'cv') {
    block(ctx, quad([5, 9], [83, 7], [86, 42], [3, 44]), 1.7, '#d98f6d66');
    dot(ctx, 22, 13, 1.7);
    dot(ctx, 67, 12, 1.7);
    write(ctx, 'CV', 28, 17, 18, { seed: 90, width: 2.6, colour: black });
    return;
  }
  const wash = { mail: '#c9a56a66', linkedin: '#7d93a377', github: '#8d7f9755' }[kind];
  block(ctx, quad([2, 7], [46, 8], [47, 41], [1, 42]), 1.7, wash);
  dot(ctx, 13, 11, 1.3);
  dot(ctx, 35, 11, 1.3);
  if (kind === 'mail') {
    block(ctx, quad([10, 17], [38, 17], [38, 35], [10, 35]), 1.5);
    stroke(
      ctx,
      [
        [10, 17.5],
        [24, 28],
        [38, 17.5],
      ],
      1.5,
    );
  } else if (kind === 'linkedin') {
    stroke(
      ctx,
      [
        [15, 24],
        [15, 36],
      ],
      4,
    );
    dot(ctx, 15, 18, 2.6);
    stroke(
      ctx,
      [
        [23, 24],
        [23, 36],
      ],
      4,
    );
    stroke(
      ctx,
      curve([
        [23, 29],
        [26, 25.4],
        [31, 25],
        [33.6, 28.4],
        [33.8, 36],
      ]),
      4,
    );
  } else {
    // A cat looking over its shoulder out of a round window.
    ctx.fillStyle = black;
    ctx.beginPath();
    ctx.ellipse(24, 26, 12.4, 12.4, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = paper;
    ctx.beginPath();
    for (const [x, y] of curve(
      [
        [16.6, 18],
        [20.4, 19.6],
        [27.6, 19.6],
        [31.4, 18],
        [32, 22.4],
        [32.2, 27],
        [27.6, 31],
        [28, 38],
        [20, 38],
        [20.4, 31],
        [15.8, 27],
        [16, 22.4],
      ],
      true,
    ))
      ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    stroke(
      ctx,
      curve([
        [20.6, 35.6],
        [17, 35.8],
        [14.6, 32.4],
      ]),
      1.9,
      paper,
    );
  }
}

/** Where the finger of the drawn hand points, in its own picture of 40 by 46. */
export const fingertip = { x: 15, y: 4 } as const;
/** The hand that says: this can be pressed. */
export function drawPointer(ctx: Context, pressed: boolean): void {
  const low = pressed ? 2.4 : 0;
  // It begins and ends at the wrist, where the sleeve hides the seam.
  const hand = curve(
    [
      [24, 40],
      [16.4, 39],
      [9.6, 32],
      [4.6, 26.6],
      [6, 23.4],
      [9.6, 24.8],
      [11.8, 27],
      [11.4, 7 + low],
      [15, 3 + low],
      [18.6, 7 + low],
      [18.8, 19],
      [21.8, 17],
      [24.8, 19.4],
      [27.8, 18.8],
      [30.2, 21.4],
      [33.4, 21.8],
      [35.4, 25],
      [34.6, 33],
      [31.4, 39],
    ],
    true,
  );
  block(ctx, hand, 1.9, '#fffaf0');
  block(ctx, quad([14, 38], [33.4, 38], [34.6, 45], [13, 45]), 1.7, '#7d93a3');
  for (const [x, y] of [
    [18.9, 21],
    [24.9, 21.6],
    [30.4, 23.4],
  ] as const)
    stroke(
      ctx,
      [
        [x, y],
        [x, y + 5.4],
      ],
      1.3,
    );
  if (pressed)
    for (const [x1, y1, x2, y2] of [
      [8.4, 4, 4.6, 1.8],
      [21.6, 4, 25.4, 1.8],
      [7.6, 9.4, 3.4, 10],
      [22.4, 9.4, 26.6, 10],
    ] as const)
      stroke(
        ctx,
        [
          [x1, y1],
          [x2, y2],
        ],
        1.6,
      );
}
