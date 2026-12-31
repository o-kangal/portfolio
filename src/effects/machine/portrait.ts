// The chief and his cat for close views, made as everybody else in this house is made: one unsteady
// outline, one flat colour that is mostly water, a few short strokes, and dots for eyes.
import { oval } from './atelier';
import { curve, ink, nib, random, type Context, type Path, type Point } from './ink';
import { black, closed, dot, hair, paper, trace } from './pen';

const line = (ctx: Context, path: Path, seed: number, width = 1): void => {
  ink(ctx, path, { seed, width, wobble: 0.4, colour: black });
};
/** Something with an outline: paper, a flat colour, and the line. */
const shape = (ctx: Context, path: Path, seed: number, colour?: string, width = 1): void => {
  trace(ctx, path);
  ctx.fillStyle = paper;
  ctx.fill();
  if (colour) {
    ctx.fillStyle = colour;
    ctx.fill();
  }
  line(ctx, closed(path), seed, width);
};

/** A thin arm that bends where it likes, and a round hand: the arm of every engineer. */
function arm(ctx: Context, from: Point, to: Point, sleeve: string): void {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const elbow: Point = [
    (to[0] + from[0]) / 2 - 1.5,
    (to[1] + from[1]) / 2 + Math.max(0, 15 - far * 0.55),
  ];
  const at = (t: number): Point => {
    const u = 1 - t;
    return [
      u * u * from[0] + 2 * u * t * elbow[0] + t * t * to[0],
      u * u * from[1] + 2 * u * t * elbow[1] + t * t * to[1],
    ];
  };
  const path = Array.from({ length: 17 }, (_, i) => at(i / 16));
  const tube = (points: Path, width: number, colour: string): void => {
    for (const [w, c] of [
      [width + 1.7 * nib.scale, black],
      [width, paper],
      [width, colour],
    ] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.strokeStyle = black;
  };
  tube(path, 3.7, paper);
  // The short sleeve of a T-shirt: one shape, that begins at the shoulder without a line.
  const cut = path.slice(0, 7);
  const side = (k: 1 | -1): Point[] =>
    cut.map((p, i) => {
      const [a, b] = [cut[Math.max(0, i - 1)] ?? p, cut[Math.min(cut.length - 1, i + 1)] ?? p];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * 3.3 * k, p[1] + ((b[0] - a[0]) / l) * 3.3 * k];
    });
  const [one, two] = [side(1), side(-1)];
  const [p, q] = [cut[0] ?? from, cut[1] ?? to];
  const way = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const shoulder = oval(p[0], p[1], 3.3, 3.3, way - Math.PI / 2, way - Math.PI * 1.5);
  trace(ctx, [...shoulder, ...one, ...[...two].reverse()]);
  for (const colour of [paper, sleeve]) {
    ctx.fillStyle = colour;
    ctx.fill();
  }
  line(ctx, one, 6, 0.95);
  line(ctx, two, 7, 0.95);
  const [e, f] = [one.at(-1), two.at(-1)];
  if (e && f) line(ctx, [e, [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2], f], 9, 0.9);
  shape(ctx, oval(...to, 2.15), 8, undefined, 0.8);
}

const shirt = '#5f575066';

export interface ChiefPose {
  /** The right hand, which is the nearer one, and the left; both from the neck. */
  hand: Point;
  other: Point;
  nod?: number;
  /** How far his mouth is open. */
  talk?: number;
  /** Whether he is blinking. */
  shut?: boolean;
  /** What the hands hold, drawn with zero at the hand. */
  tool?: (ctx: Context) => void;
  cup?: (ctx: Context) => void;
}
const holding = (ctx: Context, at: Point, thing: ((ctx: Context) => void) | undefined): void => {
  if (!thing) return;
  ctx.save();
  ctx.translate(...at);
  thing(ctx);
  ctx.restore();
  shape(ctx, oval(...at, 2.15), 8, undefined, 0.8);
};

/** The chief engineer behind his desk; zero is his neck, and he looks to the right. */
export function paintChief(ctx: Context, pose: ChiefPose): void {
  const { hand, other, nod = 0, talk = 0, shut = false, tool, cup } = pose;
  // Up close everybody in this house is drawn with this pen.
  const before = nib.scale;
  nib.scale = Math.max(0.42, before);
  const chance = random(8);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = black;
  // Reaching across, his shoulder stays behind him.
  arm(ctx, [other[0] > 0 ? -3.4 : -6.4, 4.8], other, shirt);

  const body = curve(
    [
      [-4.8, -2],
      [-9, 7],
      [-10.8, 21],
      [-3, 23],
      [5, 22.6],
      [10.8, 21],
      [9.2, 7],
      [4.4, -2],
    ],
    true,
  );
  shape(ctx, body, 1, shirt, 1);
  line(
    ctx,
    curve([
      [-4.2, -0.4],
      [-0.4, 2],
      [4, -0.2],
    ]),
    2,
    0.55,
  );
  for (let i = 0; i < 8; i++) {
    const [x, y] = [-3.4 - chance() * 4.6, 6 + chance() * 11];
    hair(ctx, x, y, x - 1.1, y + 3 + chance() * 3, chance, 0.4);
  }
  for (let i = 0; i < 3; i++)
    hair(ctx, 5.6 + i * 1.1, 13 + i * 1.6, 5.2 + i * 1.1, 17.4 + i, chance, 0.4);

  // The head of an engineer, only that this one has hair.
  ctx.save();
  ctx.rotate(nod);
  const skull = curve(
    [
      [-5.5, -11],
      [-5.8, -4],
      [-2, 1],
      [3, 1],
      [5.8, -4],
      [5.4, -12],
      [0, -16],
    ],
    true,
  );
  shape(ctx, skull, 10, undefined, 0.95);
  line(ctx, oval(-5.5, -7, 1.5, 2.3, 0.6, 6.4), 20, 0.7);

  // A short beard: strokes along the jaw, as others wear a moustache.
  for (let i = 0; i < 19; i++) {
    const a = 2.86 - (i / 18) * 2.62;
    const [x, y] = [0.2 + Math.cos(a) * 5, -4.2 + Math.sin(a) * 4.7];
    hair(ctx, x, y - 0.5, x + Math.cos(a) * 0.9, y + 1.1 + chance() * 0.5, chance, 0.45);
  }
  for (let i = 0; i < 6; i++)
    hair(ctx, 0.9 + i * 0.66, -3.6, 0.5 + i * 0.76, -2.5 + chance() * 0.4, chance, 0.45);
  line(
    ctx,
    curve([
      [0.6, -1.7],
      [2.2, -1],
      [4, -1.8],
    ]),
    22,
    0.6,
  );

  if (talk > 0.05) {
    ctx.fillStyle = '#6d4038';
    ctx.beginPath();
    ctx.ellipse(2.4, -1.1, 1.3, 0.2 + talk * 0.8, 0, 0, 7);
    ctx.fill();
  }

  // The nose is a family matter; his is one of the smaller ones.
  const nose = curve([
    [2.8, -9],
    [5.6, -6.6],
    [8, -4.4],
    [6, -3.2],
    [3, -4.2],
  ]);
  trace(ctx, nose);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.fillStyle = '#c98f8655';
  ctx.fill();
  line(ctx, nose, 11, 0.9);

  // Square glasses, and behind them the usual dots.
  for (const [i, [x, w]] of (
    [
      [-2.7, 4.7],
      [2.9, 3.7],
    ] as const
  ).entries()) {
    const glass = curve(
      [
        [x + 0.2, -11.3],
        [x + w - 0.2, -11.3],
        [x + w, -8.4],
        [x + w * 0.72, -7.1],
        [x + w * 0.28, -7.1],
        [x, -8.4],
      ],
      true,
    );
    trace(ctx, glass);
    ctx.fillStyle = paper;
    ctx.fill();
    line(ctx, closed(glass), 30 + i, 1.15);
    if (shut)
      line(
        ctx,
        [
          [x + w * 0.34, -9],
          [x + w * 0.58, -8.8],
          [x + w * 0.82, -9],
        ],
        33 + i,
        0.7,
      );
    else dot(ctx, x + w * 0.58, -9.1, 0.72);
    line(
      ctx,
      [
        [x + 0.3, -12.7],
        [x + w - 0.4, -12.9 + i * 0.3],
      ],
      34 + i,
      0.7,
    );
  }
  line(
    ctx,
    [
      [2, -9.6],
      [2.9, -9.6],
    ],
    36,
    0.9,
  );
  line(
    ctx,
    [
      [-2.7, -10],
      [-5, -9.4],
    ],
    37,
    0.8,
  );

  const hairs = curve(
    [
      [-6, -8.6],
      [-6.6, -13],
      [-4.6, -17.4],
      [0.6, -19],
      [5.2, -16.6],
      [6.2, -13],
      [4.6, -14.4],
      [0, -14.6],
      [-3.4, -13.4],
      [-4.6, -10.8],
      [-4.8, -8.4],
    ],
    true,
  );
  shape(ctx, hairs, 40, '#4b423bd0', 0.95);
  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    const [x, y] = [-5.4 + u * 10.4, -13.8 - Math.sin(u * 2.7) * 2.4];
    hair(ctx, x, y, x + 1.5 + chance() * 0.8, y - 1.9 - chance() * 0.9, chance, 0.45);
  }

  // The pencil that he will be looking for later.
  ctx.save();
  ctx.translate(-5.4, -11.2);
  ctx.rotate(-0.3);
  shape(
    ctx,
    [
      [-3.6, -0.55],
      [4, -0.55],
      [5.6, 0],
      [4, 0.55],
      [-3.6, 0.55],
    ],
    50,
    '#c2963faa',
    0.6,
  );
  line(
    ctx,
    [
      [4, -0.55],
      [4, 0.55],
    ],
    51,
    0.4,
  );
  line(
    ctx,
    [
      [-2.8, -0.55],
      [-2.8, 0.55],
    ],
    52,
    0.4,
  );
  dot(ctx, 5.4, 0, 0.22);
  ctx.restore();

  // One small ring in his ear.
  line(ctx, oval(-6, -4.2, 0.62, 0.78, -1.2, 4.4), 21, 0.6);

  ctx.restore();
  holding(ctx, other, cup);
  arm(ctx, [6.2, 4.8], hand, shirt);
  holding(ctx, hand, tool);
  nib.scale = before;
}

// --- Dürüm ----------------------------------------------------------------------------------

const fur = '#a48a6a70';

/** A stripe: a few strokes side by side, long in the middle. */
function stripe(
  ctx: Context,
  x: number,
  y: number,
  angle: number,
  wide: number,
  long: number,
  seed: number,
): void {
  const chance = random(seed);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const n = Math.round(wide / 0.62);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const l = long * (0.35 + 0.65 * Math.sin(u * Math.PI)) * (0.8 + chance() * 0.4);
    const [px, py] = [x + c * (u - 0.5) * wide, y + s * (u - 0.5) * wide];
    hair(
      ctx,
      px - -s * l * 0.5,
      py - c * l * 0.5,
      px + -s * l * 0.5 + 0.25,
      py + c * l * 0.5,
      chance,
      0.85,
    );
  }
}

/** Dürüm, sitting; its feet at zero, about 48 units high. */
export function paintCat(
  ctx: Context,
  { t = 0, paw = 0 }: { t?: number; paw?: number } = {},
): void {
  const before = nib.scale;
  nib.scale = Math.max(0.42, before);
  // The end of the tail has thoughts of its own.
  const sway = Math.sin(t * 1.7) * 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = black;
  const w = 1.6;
  const spine = curve([
    [-9, -3],
    [-18, -2.6],
    [-24.6, -5],
    [-26.6 + sway * 0.6, -12],
    [-23.6 + sway, -17],
  ]);
  const tube = (k: 1 | -1): Point[] =>
    spine.map((p, i) => {
      const [a, b] = [
        spine[Math.max(0, i - 1)] ?? p,
        spine[Math.min(spine.length - 1, i + 1)] ?? p,
      ];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * 2.9 * k, p[1] + ((b[0] - a[0]) / l) * 2.9 * k];
    });
  shape(
    ctx,
    [...tube(1), ...oval(-23.4 + sway, -17.4, 2.9, 2.6, 0.4, -3.4), ...tube(-1).reverse()],
    100,
    fur,
    w,
  );
  for (const i of [9, 16, 23, 30, 37, 44]) {
    const [p, q] = [spine[i], spine[i + 1]];
    if (p && q)
      stripe(ctx, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), i > 40 ? 4.4 : 2.5, 5, 110 + i);
  }

  const body = curve(
    [
      [-1, -30],
      [-8, -24],
      [-12.6, -14],
      [-13.4, -5],
      [-9, 0],
      [2, 0.2],
      [10, -0.6],
      [11, -12],
      [9.8, -23],
      [6.6, -29],
    ],
    true,
  );
  shape(ctx, body, 101, fur, w);
  const bib = curve(
    [
      [3.4, -26],
      [8.8, -24],
      [9.6, -14],
      [7, -8],
      [4, -14],
    ],
    true,
  );
  trace(ctx, bib);
  ctx.fillStyle = paper;
  ctx.fill();
  for (const [i, [x, y, a, wide, long]] of (
    [
      [-5.8, -24, -0.75, 5.4, 4.6],
      [-7.6, -19, -0.45, 7, 4.8],
      [-8.4, -13.4, -0.2, 7.6, 4.6],
      [-8.2, -7.6, 0.05, 7.6, 4.2],
      [-6.6, -2.8, 0.2, 6, 3],
    ] as const
  ).entries())
    stripe(ctx, x, y, a + 0.5, wide, long, 130 + i);
  line(
    ctx,
    curve([
      [-4, -14.6],
      [1.4, -11.6],
      [2.4, -6],
      [0.6, -1],
    ]),
    102,
    1.1,
  );
  const chance = random(9);
  for (let i = 0; i < 5; i++)
    hair(ctx, 5 + i * 0.8, -21 + (i % 3) * 3.4, 4.8 + i * 0.8, -18.6 + (i % 3) * 3.4, chance, 0.6);
  for (const [i, x] of [4.4, 9.2].entries()) {
    // One paw goes out to whatever stands too close to the edge.
    if (i === 1 && paw > 0.02) {
      const reach: Point = [x + 1 + paw * 11, -13 + (1 - paw) * 12 + paw * 6];
      const path = curve([[x - 0.6, -13], [x + 2 + paw * 5, -13 - paw * 2], reach]);
      for (const [w2, c] of [
        [4.6 + 2.6 * nib.scale, black],
        [4.6, paper],
        [4.6, fur],
      ] as const) {
        ctx.lineWidth = w2;
        ctx.strokeStyle = c;
        ctx.beginPath();
        for (const [px, py] of path) ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.strokeStyle = black;
      shape(ctx, oval(reach[0] + 1, reach[1], 2.8, 2.1), 109, undefined, w * 0.8);
      continue;
    }
    shape(
      ctx,
      curve(
        [
          [x - 2.3, -13],
          [x + 2, -13],
          [x + 2, -4],
          [x + 2.2, -1],
          [x - 2.2, -1],
          [x - 2.2, -5],
        ],
        true,
      ),
      103 + i,
      fur,
      w * 0.8,
    );
    stripe(ctx, x, -9.4, 0, 3.4, 1.5, 150 + i);
    stripe(ctx, x, -5.8, 0, 3.4, 1.5, 153 + i);
    shape(
      ctx,
      curve(
        [
          [x - 2.8, -0.8],
          [x - 1.4, -2.9],
          [x + 1.8, -2.9],
          [x + 3.2, -0.9],
          [x + 2, 0.4],
          [x - 2, 0.4],
        ],
        true,
      ),
      106 + i,
      undefined,
      w * 0.8,
    );
    for (const d of [-0.5, 1]) hair(ctx, x + d, 0.1, x + d + 0.1, -1.3, chance, 0.6);
  }

  ctx.save();
  ctx.translate(3.6, -34);
  for (const [i, ear] of (
    [
      [
        [-9.4, -3.6],
        [-8.6, -14.6],
        [-1.6, -8.2],
      ],
      [
        [2.2, -8.2],
        [9, -14.4],
        [9.8, -3.4],
      ],
    ] as const
  ).entries()) {
    shape(ctx, ear, 160 + i, fur, w * 0.85);
    const inner = i
      ? [
          [4.6, -8],
          [8.2, -11.8],
          [8.6, -5.6],
        ]
      : [
          [-8, -5.6],
          [-7.6, -11.8],
          [-3.8, -8],
        ];
    trace(ctx, inner as unknown as Path);
    ctx.fillStyle = '#c98f8655';
    ctx.fill();
  }
  shape(
    ctx,
    curve(
      [
        [-10, -1],
        [-8, -7],
        [-2.6, -9.4],
        [3, -9.4],
        [8.2, -7],
        [10.2, -1],
        [8.8, 4.6],
        [4.6, 7.8],
        [0.2, 8.4],
        [-4.4, 7.8],
        [-8.8, 4.6],
      ],
      true,
    ),
    162,
    fur,
    w,
  );
  // The M every tabby is born with, and lines on the cheeks.
  for (const [i, [x, l]] of (
    [
      [-4.4, 3.4],
      [-1.6, 4.4],
      [1.6, 4.4],
      [4.6, 3.4],
    ] as const
  ).entries())
    stripe(ctx, x + 0.2, -6.4, 0, 1.5, l, 165 + i);
  for (const k of [-1, 1])
    for (let i = 0; i < 3; i++)
      hair(ctx, k * 9.4, 0.4 + i * 1.7, k * 6.2, 0.7 + i * 1.5, chance, 0.95);
  trace(ctx, oval(0.3, 4.3, 4.3, 3));
  ctx.fillStyle = paper;
  ctx.fill();
  for (const x of [-4, 4.5]) {
    const eye = oval(x, -0.6, 2.2, 1.7);
    trace(ctx, eye);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.fillStyle = '#8f9a6bcc';
    ctx.fill();
    line(ctx, closed(eye), 170 + x, 1);
    if (t % 5.3 > 0.16) dot(ctx, x + 0.2, -0.6, 0.95);
  }
  shape(
    ctx,
    [
      [-0.9, 2.2],
      [1.6, 2.2],
      [0.4, 3.7],
    ],
    172,
    '#c98f86aa',
    0.8,
  );
  line(
    ctx,
    curve([
      [-2.2, 5],
      [-0.6, 5.5],
      [0.4, 3.8],
      [1.5, 5.5],
      [3.2, 4.8],
    ]),
    173,
    0.85,
  );
  for (const k of [-1, 1])
    for (let i = 0; i < 3; i++)
      hair(ctx, 0.3 + k * 3.6, 4 + i * 0.7, 0.3 + k * 11.4, 2.8 + i * 1.7, chance, 0.6);
  ctx.restore();
  nib.scale = before;
}
