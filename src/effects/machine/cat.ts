// Dürüm: a small tabby with green eyes, dark stripes and a ringed tail, who works here in no
// capacity at all.
import { curve, nib, oval, type Context, type Path, type Point } from './ink';
import { block, page, quad, stroke } from './live';

const fur = '#a48a6ab8';
const pale = '#e8dcc6';
const dark = '#2b241f';
const eye = '#7fae4e';

export type CatPose = 'walk' | 'stalk' | 'run' | 'sit' | 'sleep' | 'bat' | 'loaf';
export interface CatLook {
  face?: 1 | -1;
  pose: CatPose;
  /** Seconds, for steps, breath and tail. */
  t: number;
  size?: number;
  /** A stolen page. */
  carry?: boolean;
}

/** Stripes swell in the middle and end in a point. */
const stripes = (ctx: Context, lines: readonly Path[], width = 3.4): void => {
  ctx.fillStyle = dark;
  for (const line of lines) {
    const path = line.length > 4 ? line : curve(line);
    const edge = (k: number): Point[] =>
      path.map((p, i) => {
        const [a, c] = [path[Math.max(0, i - 1)] ?? p, path[Math.min(path.length - 1, i + 1)] ?? p];
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        const w = (width / 2) * Math.sin((Math.PI * (i + 0.6)) / (path.length + 0.2)) ** 0.7 * k;
        return [p[0] - ((c[1] - a[1]) / l) * w, p[1] + ((c[0] - a[0]) / l) * w];
      });
    ctx.beginPath();
    for (const [x, y] of [...edge(1), ...edge(-1).reverse()]) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
};

function tail(ctx: Context, path: readonly Point[]): void {
  const line = curve(path);
  ctx.lineCap = 'round';
  stroke(ctx, line, 3.6 + 1.7 * nib.scale);
  stroke(ctx, line, 3.6, '#b39c7e');
  // The rings.
  for (let i = 3; i < line.length - 1; i += 5) {
    const [a, b] = [line[i], line[i + 1]];
    if (!a || !b) continue;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(-(b[1] - a[1]) / l) * 2, ((b[0] - a[0]) / l) * 2];
    stroke(
      ctx,
      [
        [a[0] - nx, a[1] - ny],
        [a[0] + nx, a[1] + ny],
      ],
      2,
      dark,
    );
  }
  const tip = line.slice(-4);
  stroke(ctx, tip, 4.4, dark);
}

/** The head, looking to the right, with its zero between the ears and the neck. */
export function catHead(ctx: Context, t: number, asleep = false): void {
  for (const [x, k] of [
    [-5, -1],
    [5, 1],
  ] as const) {
    block(ctx, quad([x - 3.4, -5], [x + k * 1.8, -12.5], [x + 3.6, -5.4]), 0.95, fur);
    block(ctx, quad([x - 1.6, -5.6], [x + k * 1.4, -9.8], [x + 1.8, -5.8]), 0.4, '#d9a89a');
  }
  block(
    ctx,
    curve(
      [
        [-8.4, -1],
        [-6, -7],
        [0, -8.4],
        [6, -7],
        [8.6, -1],
        [6, 5],
        [0.6, 6.8],
        [-5.6, 5],
      ],
      true,
    ),
    1.05,
    fur,
  );
  // Forehead: the M every tabby is born with.
  stripes(
    ctx,
    [
      [
        [-3.6, -7.6],
        [-2.8, -4],
      ],
      [
        [-1, -8.2],
        [-0.6, -4.4],
      ],
      [
        [1.8, -8],
        [1.6, -4.4],
      ],
      [
        [4.2, -7.2],
        [3.6, -4],
      ],
    ],
    1.05,
  );
  stripes(
    ctx,
    [
      [
        [-8, -0.6],
        [-5, 0],
      ],
      [
        [-7.6, 2],
        [-5, 1.8],
      ],
      [
        [8.2, -0.4],
        [6, 0.2],
      ],
    ],
    0.9,
  );
  ctx.fillStyle = pale;
  ctx.beginPath();
  ctx.ellipse(1.6, 3.4, 4.2, 2.8, 0, 0, 7);
  ctx.fill();
  const shut = asleep || t % 5.3 < 0.16;
  for (const x of [-2.6, 4.4]) {
    if (shut)
      stroke(
        ctx,
        curve([
          [x - 1.8, -0.6],
          [x, 0.6],
          [x + 1.8, -0.6],
        ]),
        0.9,
      );
    else {
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(x, -0.7, 1.9, 1.7, 0, 0, 7);
      ctx.fill();
      stroke(ctx, oval(x, -0.7, 1.95, 1.75), 0.6);
      ctx.fillStyle = '#1d1a17';
      ctx.beginPath();
      ctx.ellipse(x + 0.2, -0.7, 0.55, 1.35, 0, 0, 7);
      ctx.fill();
    }
  }
  block(ctx, quad([0.4, 1.8], [2.8, 1.8], [1.6, 3.1]), 0.5, '#c98079');
  stroke(
    ctx,
    curve([
      [-0.6, 4.6],
      [0.8, 4.9],
      [1.6, 3.2],
      [2.5, 4.9],
      [3.8, 4.4],
    ]),
    0.6,
  );
  for (const y of [2.4, 3.8]) {
    stroke(
      ctx,
      [
        [-2, y],
        [-10.5, y - 1 + (y - 2.4)],
      ],
      0.4,
    );
    stroke(
      ctx,
      [
        [5.4, y],
        [13, y - 1.4 + (y - 2.4)],
      ],
      0.4,
    );
  }
}

/** The whole cat, its feet at the given place. */
export function putCat(ctx: Context, x: number, y: number, look: CatLook): void {
  const { face = 1, pose, t, size = 1, carry = false } = look;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const swish = Math.sin(t * 2.2);
  const leg = (from: Point, foot: Point, back = false): void => {
    const path = curve([
      from,
      [(from[0] + foot[0]) / 2 + (back ? -2 : 1.2), (from[1] + foot[1]) / 2],
      foot,
    ]);
    stroke(ctx, path, 3.9 + 1.6 * nib.scale);
    stroke(ctx, path, 3.9, '#b39c7e');
    stripes(
      ctx,
      [
        [
          [foot[0] - 2, foot[1] - 5.5],
          [foot[0] + 2, foot[1] - 5],
        ],
      ],
      1.1,
    );
    block(ctx, oval(foot[0] + 1, foot[1] - 1.2, 3.1, 1.7), 0.75, pale);
  };

  if (pose === 'walk' || pose === 'run' || pose === 'stalk') {
    const fast = pose === 'run';
    const low = pose === 'stalk';
    const step = t * (fast ? 26 : low ? 5 : 11);
    const reach = fast ? 12 : low ? 4 : 6;
    const hop = fast ? Math.abs(Math.sin(step / 2)) * 6 : 0;
    ctx.translate(0, -hop);
    // Close to the ground, the hind part already dancing.
    if (low) ctx.transform(1, Math.sin(t * 13) * 0.02, 0, 0.8, 0, 0);
    tail(
      ctx,
      fast
        ? [
            [-16, -15],
            [-26, -17],
            [-37, -14 + swish * 2],
          ]
        : [
            [-16, -16],
            [-24, -20],
            [-25, -30],
            [-20 + swish * 3, -37],
          ],
    );
    for (const [i, at] of [
      [-12, 0],
      [9, Math.PI],
    ].entries()) {
      const s = Math.sin(step + (at[1] ?? 0) + 0.8) * reach;
      leg(
        [at[0] ?? 0, -11],
        [(at[0] ?? 0) + s, -Math.max(0, Math.cos(step + (at[1] ?? 0) + 0.8)) * 3],
        i === 0,
      );
    }
    const stretch = fast ? 1.12 : 1;
    block(
      ctx,
      curve(
        [
          [-18 * stretch, -14],
          [-13, -21],
          [0, -20],
          [12, -21],
          [16 * stretch, -15],
          [12, -8],
          [-1, -7.4],
          [-14, -8],
        ],
        true,
      ),
      1.15,
      fur,
    );
    stripes(
      ctx,
      [-11, -6.4, -1.8, 2.8, 7.4].map((dx): Path =>
        curve([
          [dx, -20],
          [dx - 1.4, -15.5],
          [dx + 0.4, -11.6],
        ]),
      ),
    );
    stroke(
      ctx,
      curve([
        [-15 * stretch, -18.6],
        [-10, -20.4],
        [0, -19.4],
        [12, -20.2],
      ]),
      2.4,
      dark,
    );
    for (const [i, at] of [
      [-14, Math.PI],
      [11, 0],
    ].entries()) {
      const s = Math.sin(step + (at[1] ?? 0)) * reach;
      leg(
        [at[0] ?? 0, -11],
        [(at[0] ?? 0) + s, -Math.max(0, Math.cos(step + (at[1] ?? 0))) * 3],
        i === 0,
      );
    }
    ctx.translate(18 * stretch, -23 + Math.sin(step) * 0.7);
    catHead(ctx, t);
    if (carry) page(ctx, 5, 13, 0.2 + Math.sin(step) * 0.12, 0.9);
  } else if (pose === 'sleep' || pose === 'loaf') {
    const breath = Math.sin(t * 1.3) * 0.7;
    if (pose === 'sleep') {
      block(
        ctx,
        curve(
          [
            [-17, -3],
            [-16, -12 - breath],
            [-4, -17 - breath],
            [9, -14 - breath],
            [17, -6],
            [13, -0.5],
            [-8, 0],
          ],
          true,
        ),
        1.15,
        fur,
      );
      stripes(
        ctx,
        [-10, -5, 0, 5].map((dx): Path =>
          curve([
            [dx, -15.4 - breath],
            [dx + 1.4, -11],
            [dx + 0.4, -7],
          ]),
        ),
      );
      tail(ctx, [
        [-15, -2],
        [-6, 0.5],
        [5, -0.6],
        [13, -2.4],
      ]);
      ctx.translate(11, -7);
      ctx.rotate(0.35);
      catHead(ctx, t, true);
    } else {
      tail(ctx, [
        [-14, -2],
        [-22, -1],
        [-27, -5 + swish * 2],
      ]);
      block(
        ctx,
        curve(
          [
            [-17, -2],
            [-15, -13],
            [-2, -16 - breath],
            [10, -14],
            [14, -4],
            [10, 0],
            [-12, 0],
          ],
          true,
        ),
        1.15,
        fur,
      );
      stripes(
        ctx,
        [-11, -6, -1, 4].map((dx): Path =>
          curve([
            [dx, -14.6],
            [dx - 1, -10],
            [dx + 0.4, -6],
          ]),
        ),
      );
      ctx.translate(12, -17);
      catHead(ctx, t);
    }
  } else {
    // Sitting, and perhaps reaching for something.
    tail(ctx, [
      [-9, -2],
      [-18, 0],
      [-24, -4],
      [-25 + swish * 2, -11],
    ]);
    block(
      ctx,
      curve(
        [
          [-11, -1],
          [-12, -11],
          [-6, -22],
          [3, -26],
          [9, -20],
          [10, -8],
          [8, 0],
          [-4, 0],
        ],
        true,
      ),
      1.15,
      fur,
    );
    ctx.fillStyle = pale;
    ctx.beginPath();
    ctx.ellipse(6, -14, 2.6, 6.4, 0.1, 0, 7);
    ctx.fill();
    stripes(ctx, [
      curve([
        [-10, -9],
        [-6, -9.6],
        [-3.4, -8],
      ]),
      curve([
        [-8.6, -14.5],
        [-4.6, -14.6],
        [-2, -12.6],
      ]),
      curve([
        [-5.6, -19.6],
        [-2, -19],
        [0.4, -17],
      ]),
    ]);
    leg([4, -11], [5, 0]);
    if (pose === 'bat') {
      const reach = Math.max(0, Math.sin(t * 6.5));
      leg([8, -15], [17 + reach * 5, -17 - reach * 9]);
    } else leg([8, -11], [9.6, 0]);
    ctx.translate(5, -30);
    ctx.rotate(pose === 'bat' ? Math.sin(t * 6.5) * 0.08 : Math.sin(t * 0.7) * 0.06);
    catHead(ctx, t);
  }
  ctx.restore();
}

/** Two paws and a face over the rim of the lens. `up` is how far it has climbed. */
export function peekingCat(
  ctx: Context,
  x: number,
  y: number,
  up: number,
  t: number,
  size: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.rect(-40, -50, 80, 52);
  ctx.clip();
  ctx.translate(0, (1 - up) * 26);
  block(
    ctx,
    curve(
      [
        [-9, 8],
        [-8, -4],
        [0, -8],
        [8, -4],
        [9, 8],
      ],
      true,
    ),
    1.1,
    fur,
  );
  ctx.save();
  ctx.translate(-1, -13);
  ctx.rotate(Math.sin(t * 1.7) * 0.1);
  catHead(ctx, t);
  ctx.restore();
  ctx.restore();
  // One paw holds on, the other wants to know what the glass is made of.
  const pat = Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 0.9) > -0.2 ? 1 : 0);
  for (const [px, py] of [
    [-12, 0],
    [11 - pat * 3, -pat * 13],
  ] as const) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = Math.min(1, up * 2);
    block(ctx, oval(px, py, 4.2, 3.4), 0.95, pale);
    for (const d of [-1.5, 0, 1.5])
      stroke(
        ctx,
        [
          [px + d, py + 0.6],
          [px + d, py + 2.6],
        ],
        0.6,
      );
    ctx.restore();
  }
}
