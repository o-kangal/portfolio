// The tiny engineers who keep the machine running. Their clothes and faces are drawn once; arms,
// legs, eyes and hats move, so a whole crew costs little.
import { board } from './boards';
import { curve, ink, nib, oval, random, type Context, type Path, type Point } from './ink';
import { black, closed, dot, hair, paper, trace } from './pen';

/** Everything below is measured in units of a sixtieth of an engineer. */
const span = 44;

interface Sprite {
  canvas: HTMLCanvasElement;
  /** Where its own zero is, in units. */
  x: number;
  y: number;
}

export type Hat = 'cap' | 'bowler' | 'none' | 'helmet';
interface Clothes {
  coat: Sprite;
  head: Sprite;
  hat: Sprite;
}
export interface Engineer {
  size: number;
  /** As seen from afar or through the lens, and as seen at the door. */
  far: Clothes;
  near: Clothes;
}

function sprite(draw: (ctx: Context) => void, unit: number, sharp: number): Sprite {
  const side = Math.ceil(span * unit * sharp);
  const { canvas, ctx } = board(side, side);
  ctx.strokeStyle = black;
  ctx.scale(unit * sharp, unit * sharp);
  ctx.translate(span / 2, span / 2);
  draw(ctx);
  return { canvas, x: span / 2, y: span / 2 };
}

const cloth = ['#7d93a3', '#c9a56a', '#8d7f97', '#8f9a6b', '#b9694a'] as const;

/** `size` is the height in the drawing; `seed` decides who it is. */
export function hire(seed: number, size: number, hat: Hat): Engineer {
  const far = dress(seed, size, hat, 5);
  const before = nib.scale;
  nib.scale = 0.42;
  const near = dress(seed, size, hat, 11);
  nib.scale = before;
  return { size, far, near };
}

function dress(seed: number, size: number, hat: Hat, sharp: number): Clothes {
  const unit = size / 60;
  const thin = 1 / Math.max(0.75, unit);
  const chance = random(seed);
  const stout = 0.9 + chance() * 0.35;
  const line = (ctx: Context, path: Path, i: number, width = 0.8): void =>
    ink(ctx, path, { seed: seed + i, width: width * thin, wobble: 0.4, colour: black });
  const shape = (ctx: Context, path: Path, i: number, fill: string = paper, width = 0.9): void => {
    trace(ctx, path);
    ctx.fillStyle = paper;
    ctx.fill();
    if (fill !== paper) {
      ctx.fillStyle = `${fill}66`;
      ctx.fill();
    }
    line(ctx, closed(path), i, width);
  };
  const colour = cloth[Math.floor(chance() * cloth.length)] ?? cloth[0];

  // The coat hangs from its zero, the neck.
  const coat = sprite(
    (ctx) => {
      const w = stout;
      const form = curve(
        [
          [-5 * w, -2],
          [-9 * w, 8],
          [-10.5 * w, 20],
          [-3, 22],
          [5, 21.5],
          [10.5 * w, 20],
          [9 * w, 7],
          [4.5 * w, -2],
        ],
        true,
      );
      shape(ctx, form, 1, colour, 1);
      line(
        ctx,
        [
          [1.5, -1],
          [2.4, 21],
        ],
        2,
        0.6,
      );
      for (const y of [4, 10, 16]) dot(ctx, 4, y, 0.6);
      for (let i = 0; i < 7; i++) {
        const [x, y] = [-3 - chance() * 5, 3 + chance() * 13];
        hair(ctx, x, y, x - 1.2, y + 3 + chance() * 3, chance, 0.35 * thin);
      }
      line(
        ctx,
        [
          [4.6, 14],
          [8.6, 14.4],
          [8.4, 18.4],
        ],
        3,
        0.55,
      );
      {
        const luck = random(seed + 500);
        // Mended at the elbow of last winter, stitched along the hem, and never without a rule.
        const [px, py] = [-6.6 * w + luck() * 2, 12.6 + luck() * 2];
        const patch = [
          [px, py],
          [px + 3.4, py + 0.4],
          [px + 3.1, py + 3.8],
          [px - 0.3, py + 3.4],
        ] as const;
        shape(ctx, patch, 60, cloth[Math.floor(luck() * cloth.length)] ?? cloth[0], 0.4);
        for (const [i, [qx, qy]] of patch.entries()) {
          const [tx, ty] = patch[(i + 1) % 4] ?? [qx, qy];
          for (const u of [0.25, 0.7])
            hair(
              ctx,
              qx + (tx - qx) * u - 0.35,
              qy + (ty - qy) * u - 0.35,
              qx + (tx - qx) * u + 0.35,
              qy + (ty - qy) * u + 0.35,
              luck,
              0.32 * thin,
            );
        }
        for (let i = 0; i < 11; i++) {
          const u = -0.86 + i * 0.172;
          const y = 20.1 - Math.abs(u) * 1.1;
          hair(ctx, u * 10 * w, y, u * 10 * w + 0.9, y + 0.05, luck, 0.3 * thin);
        }
        line(
          ctx,
          curve([
            [-3.8 * w, -1],
            [-0.6, 1.4],
            [3.6, -0.8],
          ]),
          61,
          0.4,
        );
        shape(
          ctx,
          [
            [5.4, 14.2],
            [5.9, 10.4],
            [7.1, 10.5],
            [6.9, 14.2],
          ],
          62,
          '#c9a56a',
          0.35,
        );
        for (let i = 0; i < 4; i++)
          hair(ctx, 5.8, 11.2 + i * 0.8, 6.4, 11.2 + i * 0.8, luck, 0.28 * thin);
      }
      // A tool in the pocket, always.
      line(
        ctx,
        [
          [6, 14],
          [7, 9.6],
        ],
        4,
        1,
      );
      line(
        ctx,
        [
          [6, 9.8],
          [8.2, 9.2],
        ],
        5,
        1,
      );
    },
    unit,
    sharp,
  );

  const nose = 0.85 + chance() * 0.45;
  const head = sprite(
    (ctx) => {
      shape(
        ctx,
        curve(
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
        ),
        10,
      );
      const big = curve([
        [2.5, -9.5],
        [2.5 + 4.5 * nose, -6.5],
        [2.5 + 8 * nose, -3.4],
        [2.5 + 5 * nose, -2],
        [3, -4],
      ]);
      trace(ctx, big);
      ctx.fillStyle = paper;
      ctx.fill();
      ctx.fillStyle = '#c98f8655';
      ctx.fill();
      line(ctx, big, 11, 0.85);
      for (const x of [0.4, 4]) {
        line(ctx, oval(x, -9, 1.7, 1.5, 0.3, 2.8), 12 + x, 0.4);
        line(ctx, oval(x, -8.7, 1.9, 2, 0.5, 2.6), 14 + x, 0.35);
      }
      if (chance() < 0.7)
        for (let i = 0; i < 9; i++)
          hair(ctx, 0.5 + i * 0.75, -3, -0.6 + i * 0.75, chance() * 2.4, chance, 0.5 * thin);
      line(ctx, oval(-5.4, -7, 1.5, 2.3), 20, 0.6);
      {
        const luck = random(seed + 501);
        line(
          ctx,
          curve([
            [-5.9, -8.2],
            [-4.9, -7.4],
            [-5.5, -5.9],
          ]),
          63,
          0.35,
        );
        for (let i = 0; i < 3; i++)
          hair(
            ctx,
            -3.4 + i * 0.9,
            -4.6 + (i % 2) * 0.7,
            -3.2 + i * 0.9,
            -4.4 + (i % 2) * 0.7,
            luck,
            0.35 * thin,
          );
        for (const d of [0, 1])
          hair(ctx, -3.6, -13.2 + d * 1.1, 1.4, -13.5 + d * 1.1, luck, 0.28 * thin);
      }
    },
    unit,
    sharp,
  );

  const top = sprite(
    (ctx) => {
      if (hat === 'cap') {
        shape(
          ctx,
          curve(
            [
              [-6.5, 0],
              [-5, -5.6],
              [2, -7],
              [6.5, -3],
              [6, 0],
            ],
            true,
          ),
          30,
          colour,
        );
        line(
          ctx,
          [
            [4, -0.4],
            [10, 0.6],
          ],
          31,
          1.3,
        );
      } else if (hat === 'bowler') {
        shape(
          ctx,
          curve(
            [
              [-5, 0],
              [-4.8, -6],
              [0, -9],
              [4.8, -6],
              [5, 0],
            ],
            true,
          ),
          32,
          '#6b625a',
        );
        line(ctx, oval(0, 0, 8.5, 1.6), 33);
      } else if (hat === 'helmet') {
        shape(
          ctx,
          curve(
            [
              [-6.6, 0.6],
              [-6, -5],
              [0, -8.6],
              [6, -5],
              [6.6, 0.6],
            ],
            true,
          ),
          34,
          '#c2963f',
        );
        line(
          ctx,
          [
            [-7.5, 0.8],
            [8.8, 0.8],
          ],
          35,
          1.2,
        );
        line(
          ctx,
          curve([
            [-1, -8],
            [0.6, -4],
            [0.4, 0],
          ]),
          36,
          0.6,
        );
      } else {
        for (let i = 0; i < 6; i++)
          hair(ctx, -4 + i * 1.4, -1, -5.5 + i * 1.9, -5.5, chance, 0.5 * thin);
      }
      if (hat !== 'none' && seed % 3 !== 0) {
        const luck = random(seed + 520);
        line(
          ctx,
          curve([
            [-5.8, -2.6],
            [0, -3.6],
            [6, -2.4],
          ]),
          70,
          0.9,
        );
        for (const gx of [0.4, 4]) {
          shape(ctx, oval(gx, -3.2, 1.6, 1.45, 0, Math.PI * 2), 71 + gx, '#7d93a3', 0.6);
          hair(ctx, gx - 0.6, -2.8, gx + 0.3, -3.9, luck, 0.3 * thin);
        }
      }
    },
    unit,
    sharp,
  );
  return { coat, head, hat: top };
}

export interface Pose {
  /** 1 faces right, -1 faces left. */
  face?: 1 | -1;
  /** Hands, in units from the neck, as if facing right. */
  hand?: Point;
  other?: Point;
  /** Leans the upper body, in radians. */
  lean?: number;
  /** Pulling with the whole weight, 0 to 1: feet ahead, hips back, knees bent, head forward. */
  heave?: number;
  /** Walking: how far along, in steps. */
  walk?: number;
  /** How much they have noticed being watched, 0 to 1, and from where. */
  notice?: number;
  /** Out of coffee, 0 to 1. */
  tired?: number;
  gaze?: Point | undefined;
  /** What the first hand holds, drawn with zero at the hand. */
  tool?: (ctx: Context) => void;
}

export function put(ctx: Context, who: Engineer, x: number, y: number, pose: Pose = {}): void {
  const {
    face = 1,
    hand = [10, 10],
    other,
    lean = 0,
    walk,
    heave,
    notice = 0,
    tired = 0,
    gaze,
    tool,
  } = pose;
  const u = who.size / 60;
  const clothes = nib.scale < 0.6 ? who.near : who.far;
  const place = (s: Sprite, dx: number, dy: number, turn = 0): void => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(turn);
    ctx.drawImage(s.canvas, -s.x, -s.y, span, span);
    ctx.restore();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u * face, u);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = black;

  // Whoever pulls sits back into it.
  const [back, down] = heave === undefined ? [0, 0] : [3 + heave * 8, 1 + heave * 4];

  // Legs.
  for (const k of [0, 1]) {
    const swing = walk === undefined ? (k ? 4 : -4) : Math.sin((walk + k) * Math.PI) * 9;
    const lift = walk === undefined ? 0 : Math.max(0, Math.cos((walk + k) * Math.PI)) * 4;
    const [hip, foot]: [Point, Point] = [
      [(k ? 3 : -3) - back, -20 + down],
      [heave === undefined ? swing : k ? 10 : -3, -1.5 - lift],
    ];
    const knee: Point = [
      (hip[0] + foot[0]) / 2 +
        (walk === undefined ? 0 : 2.5) +
        (heave === undefined ? 0 : 4 + down),
      (hip[1] + foot[1]) / 2,
    ];
    for (const [w, c] of [
      [3 + 1.6 * nib.scale, black],
      [3, paper],
    ] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(...hip);
      ctx.quadraticCurveTo(...knee, ...foot);
      ctx.stroke();
    }
    ctx.fillStyle = '#4b423b';
    ctx.strokeStyle = black;
    ctx.lineWidth = 0.7 * nib.scale;
    ctx.beginPath();
    ctx.ellipse(foot[0] + 2.2, foot[1] + 0.4, 4.6, 1.9, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const step = walk === undefined ? 0 : Math.abs(Math.sin(walk * Math.PI)) * 1.6;
  // The coat turns around the hips, so that they never come forward.
  if (heave === undefined) ctx.translate(0, -39 - step);
  else {
    ctx.translate(-back, -20 + down);
    ctx.rotate(-0.1 - heave * 0.22);
    ctx.translate(0, -19);
  }
  ctx.rotate(lean + tired * 0.1);
  const arm = (to: Point, from: Point): void => {
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const drop = Math.max(0, 15 - far * 0.55);
    const elbow: Point = [(to[0] + from[0]) / 2 - 1.5, (to[1] + from[1]) / 2 + drop];
    for (const [w, c] of [
      [3.7 + 1.5 * nib.scale, black],
      [3.7, paper],
    ] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(...elbow, ...to);
      ctx.stroke();
    }
    ctx.strokeStyle = black;
    ctx.lineWidth = 0.7 * nib.scale;
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.arc(...to, 2.3, 0, 7);
    ctx.fill();
    ctx.stroke();
  };
  if (other) arm(other, [-2, 4]);
  place(clothes.coat, 0, 0);
  if (tool) {
    ctx.save();
    ctx.translate(...hand);
    tool(ctx);
    ctx.restore();
  }
  arm(hand, [3.5, 4]);

  const tilt = -notice * 0.14 + tired * 0.42 + (heave === undefined ? 0 : 0.28 + heave * 0.26);
  place(clothes.head, 1, 0, tilt);
  ctx.save();
  ctx.translate(1, 0);
  ctx.rotate(tilt);
  // Dots for eyes; wide open once they have seen you.
  let [gx, gy] = [0.5, 0];
  if (gaze) {
    const [dx, dy] = [(gaze[0] - x) * face, gaze[1] - (y - who.size * 0.8)];
    const l = Math.hypot(dx, dy) || 1;
    [gx, gy] = [dx / l, dy / l];
  }
  for (const ex of [0.4, 4]) {
    dot(ctx, ex + gx * notice * 0.8, -9.7 + gy * notice * 0.7, 0.7);
    ctx.lineWidth = 0.6 * nib.scale;
    ctx.beginPath();
    ctx.moveTo(ex - 1.6, -11.4 - notice);
    ctx.lineTo(ex + 1.6, -11.1 - notice);
    ctx.stroke();
  }
  place(clothes.hat, 0, -12 - notice * 3.5, -notice * 0.15);
  ctx.restore();
  ctx.restore();
}
