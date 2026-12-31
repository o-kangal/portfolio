import { board } from './boards';
// The parts the machine is built from. Every one takes a seed, so no two windows are alike.
import {
  along,
  box,
  curve,
  gear,
  ink,
  nib,
  oval,
  random,
  type Context,
  type Path,
  type Point,
} from './ink';
import { write } from './letters';
import {
  black,
  closed,
  dot,
  hair,
  paper,
  planks,
  shade,
  shingles,
  sketch,
  solid,
  tint,
  trace,
  type Sheet,
} from './pen';

const pick = <T>(list: readonly [T, ...T[]], chance: () => number): T =>
  list[Math.floor(chance() * list.length)] ?? list[0];

/** A pipe with a round belly, flanges, bolts and, here and there, a drip. */
export function pipe(s: Sheet, points: Path, r: number, seed: number, colour?: string): void {
  const chance = random(seed);
  const path = curve(points);
  const side = (k: number): Point[] =>
    path.map((p, i) => {
      const [a, b] = [path[Math.max(0, i - 1)] ?? p, path[Math.min(path.length - 1, i + 1)] ?? p];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * r * k, p[1] + ((b[0] - a[0]) / l) * r * k];
    });
  const [one, two] = [side(1), side(-1)];
  const shape = [...one, ...[...two].reverse()];
  solid(s, shape, { seed, width: 0.01, round: true, ...(colour ? { colour } : {}) });
  sketch(s.ink, one, seed + 2, 0.95);
  sketch(s.ink, two, seed + 3, 0.95);
  // Rings of short strokes on the shaded side.
  let since = 0;
  for (let i = 1; i < path.length; i++) {
    const [p, q, o] = [one[i], path[i], path[i - 1]];
    if (!p || !q || !o) continue;
    // Close bends have many points; the strokes keep their distance all the same.
    since += Math.hypot(q[0] - o[0], q[1] - o[1]);
    if (chance() < 0.12 || since < r * 0.3) continue;
    since = 0;
    const reach = 0.35 + chance() * 0.6;
    hair(
      s.fine ?? s.ink,
      p[0],
      p[1],
      p[0] + (q[0] - p[0]) * reach,
      p[1] + (q[1] - p[1]) * reach,
      chance,
      0.38,
    );
  }
  const length = path
    .slice(1)
    .reduce(
      (sum, p, i) => sum + Math.hypot(p[0] - (path[i]?.[0] ?? 0), p[1] - (path[i]?.[1] ?? 0)),
      0,
    );
  const joints = Math.max(1, Math.round(length / 62));
  for (let i = 0; i <= joints; i++) {
    const at = along(path, i / joints);
    const [nx, ny, tx, ty] = [
      -Math.sin(at.angle),
      Math.cos(at.angle),
      Math.cos(at.angle),
      Math.sin(at.angle),
    ];
    const [a, b] = [r + 2.2, 2.4];
    const flange: Path = [
      [at.x + nx * a - tx * b, at.y + ny * a - ty * b],
      [at.x + nx * a + tx * b, at.y + ny * a + ty * b],
      [at.x - nx * a + tx * b, at.y - ny * a + ty * b],
      [at.x - nx * a - tx * b, at.y - ny * a - ty * b],
    ];
    solid(s, flange, { seed: seed + 20 + i, width: 0.75 });
    for (const k of [-0.6, 0, 0.6]) dot(s.ink, at.x + nx * r * k, at.y + ny * r * k, 0.6);
  }
}

export function pane(s: Sheet, x: number, y: number, w: number, h: number, seed: number): void {
  const chance = random(seed);
  solid(s, box(x - 3, y - 3, w + 6, h + 6), {
    seed,
    width: 0.8,
    colour: tint.earth,
    strength: 0.7,
  });
  solid(s, box(x, y, w, h), { seed: seed + 1, width: 0.7, colour: tint.slate, strength: 0.8 });
  const [cols, rows] = [w > 17 ? 3 : 2, h > 24 ? 3 : 2];
  const inside = chance();
  if (inside < 0.3) {
    // Curtains, not quite drawn.
    for (const k of [0, 1]) {
      const edge = k ? x + w : x;
      for (let i = 0; i < 4; i++)
        hair(
          s.ink,
          edge + (k ? -i : i) * 1.6,
          y,
          edge + (k ? -i : i) * 1.6 * (0.8 + chance()),
          y + h * (0.7 + chance() * 0.3),
          chance,
          0.4,
        );
    }
  } else if (inside < 0.62) {
    shade(s, box(x, y, w, h), seed + 2, { angle: 0.8, gap: 1.7, width: 0.42 });
    shade(s, box(x, y, w * 0.6, h * 0.6), seed + 3, { angle: 2.2, gap: 2, width: 0.35 });
  } else if (inside < 0.78) {
    // Someone looks out.
    const [fx, fy] = [x + w * 0.5, y + h * 0.62];
    ink(s.ink, oval(fx, fy, w * 0.18, h * 0.17), {
      seed: seed + 4,
      width: 0.6,
      wobble: 0.4,
      colour: black,
    });
    dot(s.ink, fx - 1.3, fy - 0.8, 0.45);
    dot(s.ink, fx + 1.3, fy - 0.8, 0.45);
    ink(
      s.ink,
      [
        [fx, fy - 0.6],
        [fx + 1.4, fy + 1.5],
        [fx - 0.2, fy + 1.7],
      ],
      { seed: seed + 5, width: 0.5, wobble: 0.2, colour: black },
    );
    ink(
      s.ink,
      curve([
        [fx - w * 0.3, y + h],
        [fx, fy + h * 0.18],
        [fx + w * 0.3, y + h],
      ]),
      { seed: seed + 6, width: 0.6, wobble: 0.4, colour: black },
    );
  }
  for (let i = 1; i < cols; i++)
    hair(s.ink, x + (w * i) / cols, y, x + (w * i) / cols, y + h, chance, 0.8);
  for (let i = 1; i < rows; i++)
    hair(s.ink, x, y + (h * i) / rows, x + w, y + (h * i) / rows, chance, 0.8);
  solid(s, box(x - 5, y + h + 2, w + 10, 3), { seed: seed + 8, width: 0.7 });
  const extra = chance();
  if (extra < 0.28) {
    // A window box that nobody forgot to water.
    solid(s, box(x - 3, y + h - 3, w + 6, 6), { seed: seed + 9, width: 0.7, colour: tint.rust });
    for (let i = 0; i < 9; i++) {
      const px = x - 1 + chance() * (w + 2);
      const tip: Point = [px + (chance() - 0.5) * 6, y + h - 6 - chance() * 7];
      hair(s.ink, px, y + h - 3, ...tip, chance, 0.45);
      ink(s.ink, oval(...tip, 1.2), {
        seed: seed + 60 + i,
        width: 0.45,
        wobble: 0.3,
        colour: black,
      });
    }
    leaves(s, x - 3, y + h - 13, w + 6, 10, seed);
  } else if (extra < 0.5) {
    const hood: Path = [
      [x - 7, y - 3],
      [x - 2, y - 9],
      [x + w + 2, y - 9],
      [x + w + 7, y - 3],
    ];
    solid(s, hood, { seed: seed + 10, width: 0.75, colour: tint.rust });
    shingles(s, hood, seed + 11, 5);
  } else if (extra < 0.66) {
    for (const k of [0, 1]) {
      const sx = k ? x + w + 3 : x - 3 - w * 0.42;
      solid(s, box(sx, y - 2, w * 0.42, h + 4), {
        seed: seed + 12 + k,
        width: 0.7,
        colour: tint.moss,
      });
      for (let i = 2; i < h; i += 2.4)
        hair(s.ink, sx + 1.4, y + i, sx + w * 0.42 - 1.4, y + i + 0.6, chance, 0.35);
    }
  }
}

function leaves(s: Sheet, x: number, y: number, w: number, h: number, seed: number): void {
  // Leaves are painted without an outline of their own.
  const g = s.water.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, w * 0.6);
  g.addColorStop(0, `${tint.moss}aa`);
  g.addColorStop(1, `${tint.moss}00`);
  s.water.fillStyle = g;
  s.water.fillRect(x - w * 0.2 + (seed % 3), y, w * 1.4, h);
}

export function ladder(s: Sheet, from: Point, to: Point, seed: number): void {
  const chance = random(seed);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [nx, ny] = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length];
  for (const k of [-4.5, 4.5])
    sketch(
      s.ink,
      [
        [from[0] + nx * k, from[1] + ny * k],
        [to[0] + nx * k, to[1] + ny * k],
      ],
      seed + k * 2,
      1,
    );
  for (let d = 4; d < length; d += 6.5) {
    if (chance() < 0.05) continue;
    const [x, y] = [
      from[0] + ((to[0] - from[0]) * d) / length,
      from[1] + ((to[1] - from[1]) * d) / length,
    ];
    hair(
      s.ink,
      x - nx * 5.5,
      y - ny * 5.5 + (chance() - 0.5) * 1.6,
      x + nx * 5.5,
      y + ny * 5.5,
      chance,
      0.85,
    );
  }
}

export function balcony(s: Sheet, x: number, y: number, w: number, seed: number): void {
  const chance = random(seed);
  for (let i = 0; i <= 2; i++) {
    const bx = x + 6 + ((w - 12) * i) / 2;
    sketch(
      s.ink,
      [
        [bx, y + 3],
        [bx - 8, y + 20],
      ],
      seed + i,
      0.9,
    );
    sketch(
      s.ink,
      [
        [bx - 8, y + 5],
        [bx - 8, y + 21],
      ],
      seed + 5 + i,
      0.7,
    );
  }
  solid(s, box(x, y, w, 5), { seed: seed + 10, width: 0.9, colour: tint.earth });
  planks(s, box(x, y, w, 5), seed + 11, 6);
  sketch(
    s.ink,
    [
      [x - 1, y - 22],
      [x + w + 1, y - 21],
    ],
    seed + 12,
    1.1,
  );
  sketch(
    s.ink,
    [
      [x, y - 11],
      [x + w, y - 11],
    ],
    seed + 13,
    0.6,
  );
  for (let d = 0; d <= w; d += 7)
    hair(s.ink, x + d, y, x + d + (chance() - 0.5) * 1.5, y - 22, chance, d % 28 < 7 ? 1 : 0.6);
}

export function dial(s: Sheet, x: number, y: number, r: number, seed: number): void {
  solid(s, oval(x, y, r), { seed, width: 0.9, round: true, colour: tint.brass });
  solid(s, oval(x, y, r * 0.76), { seed: seed + 1, width: 0.6, round: true });
  const chance = random(seed);
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (0.8 + (1.4 * i) / 12);
    const k = i % 3 ? 0.62 : 0.52;
    hair(
      s.ink,
      x + Math.cos(a) * r * k,
      y + Math.sin(a) * r * k,
      x + Math.cos(a) * r * 0.72,
      y + Math.sin(a) * r * 0.72,
      chance,
      0.45,
    );
  }
}

export function wheel(s: Sheet, x: number, y: number, r: number, seed: number): void {
  solid(s, oval(x, y, r), { seed, width: 0.9, round: true, colour: tint.rust });
  solid(s, oval(x, y, r * 0.76), { seed: seed + 1, width: 0.6, round: true });
  for (let i = 0; i < 5; i++) {
    const a = seed + (i * Math.PI * 2) / 5;
    sketch(
      s.ink,
      [
        [x, y],
        [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8],
      ],
      seed + i + 3,
      1.1,
    );
  }
  dot(s.ink, x, y, r * 0.17);
}

export function vent(s: Sheet, x: number, y: number, w: number, h: number, seed: number): void {
  const chance = random(seed);
  solid(s, box(x, y, w, h), { seed, width: 0.8, colour: tint.slate });
  for (let i = 3; i < h - 1; i += 2.7) {
    hair(s.ink, x + 2, y + i, x + w - 2, y + i, chance, 0.75);
    hair(s.ink, x + 2, y + i + 0.9, x + w - 2, y + i + 0.9, chance, 0.35);
  }
  for (const [dx, dy] of [
    [1.4, 1.4],
    [w - 1.4, 1.4],
    [1.4, h - 1.4],
    [w - 1.4, h - 1.4],
  ] as const)
    dot(s.ink, x + dx, y + dy, 0.6);
}

export function sign(
  s: Sheet,
  text: string,
  x: number,
  y: number,
  size: number,
  seed: number,
): void {
  const w = text.length * size * 0.92 + size * 0.95;
  solid(s, box(x, y, w, size * 1.9), { seed, width: 0.9, colour: tint.bone });
  planks(s, box(x, y, w, size * 1.9), seed + 1, size * 0.65, true);
  s.ink.fillStyle = paper;
  s.ink.globalAlpha = 0.72;
  s.ink.fillRect(x + 2, y + 2, w - 4, size * 1.9 - 4);
  s.ink.globalAlpha = 1;
  write(s.ink, text, x + size * 0.55, y + size * 0.45, size, {
    seed,
    width: size / 9,
    colour: black,
  });
}

export function chimney(
  s: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  brick: (shape: Path) => void,
): void {
  const shape: Path = [
    [x - w * 0.42, y],
    [x + w * 0.42, y],
    [x + w * 0.52, y + h],
    [x - w * 0.52, y + h],
  ];
  solid(s, shape, { seed, width: 0.95, colour: tint.rust });
  brick(shape);
  shade(
    s,
    [
      [x + w * 0.08, y],
      [x + w * 0.42, y],
      [x + w * 0.52, y + h],
      [x + w * 0.12, y + h],
    ],
    seed + 3,
    { angle: 0.7, gap: 2.4 },
  );
  solid(s, box(x - w * 0.56, y - 5, w * 1.12, 6), { seed: seed + 1, width: 0.9 });
  solid(s, box(x - w * 0.3, y - 14, w * 0.6, 10), {
    seed: seed + 2,
    width: 0.85,
    colour: tint.earth,
  });
}

/**
 * One of the people who keep it going: small, long-nosed, short of sleep. `look` is the way they
 * face; `arm` is where the hand is, from the shoulder.
 */
export function person(
  ctx: Context,
  x: number,
  y: number,
  h: number,
  {
    seed,
    look = 1,
    hat = 'cap',
    arm = [10, 8],
    paint,
  }: { seed: number; look?: 1 | -1; hat?: 'cap' | 'bowler' | 'none'; arm?: Point; paint?: Context },
): void {
  const chance = random(seed);
  const u = h / 60;
  const pen = (path: Path, i: number, width = 0.75): void =>
    ink(ctx, path, {
      seed: seed + i,
      width: width * Math.max(0.8, u),
      wobble: 0.45,
      colour: black,
    });
  const fill = (shape: Path): void => {
    trace(ctx, shape);
    ctx.fillStyle = paper;
    ctx.fill();
  };
  // Legs and shoes.
  for (const k of [-1, 1]) {
    const lx = x + k * 4 * u;
    pen(
      [
        [lx - 1.6 * u, y - 17 * u],
        [lx - 1.4 * u, y - 2 * u],
      ],
      1 + k,
    );
    pen(
      [
        [lx + 1.8 * u, y - 17 * u],
        [lx + 1.6 * u, y - 2 * u],
      ],
      4 + k,
    );
    const shoe = curve(
      [
        [lx - 2 * u, y],
        [lx - 2 * u, y - 3 * u],
        [lx + look * 3 * u, y - 2.6 * u],
        [lx + look * 6.5 * u, y - 0.6 * u],
        [lx + look * 5 * u, y],
      ],
      true,
    );
    fill(shoe);
    pen(shoe, 8 + k, 0.8);
    for (let i = 0; i < 3; i++)
      hair(ctx, lx + i * look * u, y - 2.4 * u, lx + i * look * u, y - 0.4 * u, chance, 0.35);
  }
  // The coat, too big, with sagging pockets.
  const coat = curve(
    [
      [x - 5 * u, y - 40 * u],
      [x - 9 * u, y - 30 * u],
      [x - 10.5 * u, y - 14 * u],
      [x - 3 * u, y - 12.5 * u],
      [x + 5 * u, y - 13 * u],
      [x + 11 * u, y - 14.5 * u],
      [x + 9 * u, y - 31 * u],
      [x + 4.5 * u, y - 40 * u],
    ],
    true,
  );
  fill(coat);
  if (paint) {
    trace(paint, coat);
    paint.fillStyle = `${pick([tint.slate, tint.earth, tint.plum], chance)}77`;
    paint.fill();
  }
  pen(coat, 12, 0.95);
  pen(
    [
      [x + look * 1.5 * u, y - 39 * u],
      [x + look * 2.2 * u, y - 13 * u],
    ],
    13,
    0.6,
  );
  for (const dy of [34, 28, 22]) dot(ctx, x + look * 3.6 * u, y - dy * u, 0.55 * u);
  for (let i = 0; i < 9; i++) {
    const [fx, fy] = [x - look * (3 + chance() * 6) * u, y - (15 + chance() * 20) * u];
    hair(ctx, fx, fy, fx - look * 1.4 * u, fy + (3 + chance() * 4) * u, chance, 0.38);
  }
  pen(
    [
      [x + look * 4.5 * u, y - 21 * u],
      [x + look * 8.5 * u, y - 20.6 * u],
      [x + look * 8.4 * u, y - 16.6 * u],
    ],
    15,
    0.55,
  );
  // The arm that works.
  const shoulder: Point = [x + look * 3.5 * u, y - 36 * u];
  const hand: Point = [shoulder[0] + arm[0] * u, shoulder[1] + arm[1] * u];
  const elbow: Point = [
    (shoulder[0] + hand[0]) / 2 - look * 1.5 * u,
    (shoulder[1] + hand[1]) / 2 + 4.5 * u,
  ];
  const sleeve = curve([shoulder, elbow, hand]);
  ctx.strokeStyle = paper;
  ctx.lineWidth = 4.4 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [ax, ay] of sleeve) ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.strokeStyle = black;
  pen(
    sleeve.map(([ax, ay]) => [ax, ay - 2.2 * u]),
    16,
  );
  pen(
    sleeve.map(([ax, ay]) => [ax, ay + 2.2 * u]),
    17,
  );
  const fist = oval(hand[0], hand[1], 2.2 * u, 2 * u);
  fill(fist);
  pen(closed(fist), 18, 0.6);
  // The head: mostly nose.
  const [hx, hy] = [x + look * 1.5 * u, y - 48 * u];
  const head = curve(
    [
      [hx - 5.5 * u, hy - 3 * u],
      [hx - 5.8 * u, hy + 4 * u],
      [hx - 2 * u, hy + 9 * u],
      [hx + 3 * u, hy + 9 * u],
      [hx + 5.8 * u, hy + 4 * u],
      [hx + 5.4 * u, hy - 4 * u],
      [hx, hy - 8 * u],
    ],
    true,
  );
  fill(head);
  pen(head, 20, 0.9);
  const nose = curve([
    [hx + look * 2.5 * u, hy - 1.5 * u],
    [hx + look * 7 * u, hy + 1.5 * u],
    [hx + look * 10.5 * u, hy + 4.6 * u],
    [hx + look * 7.5 * u, hy + 6 * u],
    [hx + look * 3 * u, hy + 4 * u],
  ]);
  fill(nose);
  pen(nose, 21, 0.85);
  for (const dx of [0.4, 4]) {
    const ex = hx + look * dx * u;
    dot(ctx, ex, hy - 1.6 * u, 0.62 * u);
    pen(
      [
        [ex - 1.7 * u, hy - 3 * u],
        [ex + 1.7 * u, hy - 2.7 * u],
      ],
      22 + dx,
      0.6,
    );
    // The bags under their eyes.
    pen(oval(ex, hy - 1 * u, 1.7 * u, 1.5 * u, 0.3, 2.8), 25 + dx, 0.4);
    pen(oval(ex, hy - 0.7 * u, 1.9 * u, 2 * u, 0.5, 2.6), 28 + dx, 0.35);
  }
  // A moustache that has seen things.
  for (let i = 0; i < 9; i++) {
    const mx = hx + look * (0.5 + i * 0.75) * u;
    hair(ctx, mx, hy + 5 * u, mx - look * 1.1 * u, hy + (8 + chance() * 2.4) * u, chance, 0.5);
  }
  pen(oval(hx - look * 5.4 * u, hy + 1 * u, 1.5 * u, 2.3 * u), 32, 0.6);
  if (hat === 'cap') {
    const cap = curve(
      [
        [hx - 6.5 * u, hy - 4 * u],
        [hx - 5 * u, hy - 9.6 * u],
        [hx + 2 * u, hy - 11 * u],
        [hx + 6.5 * u, hy - 7 * u],
        [hx + 6 * u, hy - 4 * u],
      ],
      true,
    );
    fill(cap);
    pen(cap, 33, 0.9);
    pen(
      [
        [hx + look * 4 * u, hy - 4.4 * u],
        [hx + look * 10 * u, hy - 3.4 * u],
      ],
      34,
      1.3,
    );
    for (let i = 0; i < 7; i++)
      hair(
        ctx,
        hx - 4 * u + i * 1.4 * u,
        hy - 9 * u,
        hx - 5 * u + i * 1.5 * u,
        hy - 5 * u,
        chance,
        0.35,
      );
  } else if (hat === 'bowler') {
    const bowl = curve(
      [
        [hx - 5 * u, hy - 5 * u],
        [hx - 4.8 * u, hy - 11 * u],
        [hx, hy - 14 * u],
        [hx + 4.8 * u, hy - 11 * u],
        [hx + 5 * u, hy - 5 * u],
      ],
      true,
    );
    fill(bowl);
    pen(bowl, 35, 0.9);
    for (let i = 0; i < 12; i++)
      hair(
        ctx,
        hx - 4 * u + i * 0.7 * u,
        hy - 12 * u + Math.abs(i - 6) * 0.35 * u,
        hx - 4 * u + i * 0.7 * u,
        hy - 5.5 * u,
        chance,
        0.4,
      );
    pen(oval(hx, hy - 5 * u, 8.5 * u, 1.6 * u), 36, 0.9);
  } else {
    for (let i = 0; i < 6; i++)
      hair(
        ctx,
        hx - 4 * u + i * 1.4 * u,
        hy - 7 * u,
        hx - 5.5 * u + i * 1.9 * u,
        hy - 11 * u,
        chance,
        0.45,
      );
  }
}

/** The lines of a gear, without its body. */
function cogLines(
  ctx: Context,
  x: number,
  y: number,
  r: number,
  teeth: number,
  turn: number,
  seed: number,
): void {
  const rim = gear(x, y, r, teeth, turn);
  trace(ctx, rim);
  ctx.strokeStyle = black;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1 * nib.scale;
  ctx.stroke();
  ctx.lineWidth = 0.45 * nib.scale;
  for (const k of [0.94, 0.8, 0.77]) {
    ctx.beginPath();
    ctx.ellipse(x + 0.5, y, r * k, r * k * 0.99, 0, 0, 7);
    ctx.stroke();
  }
  const spokes = r > 40 ? 6 : 5;
  for (let i = 0; i < spokes; i++) {
    const a = turn + (i * Math.PI * 2) / spokes;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const [inner, outer] = [r * 0.2, r * 0.78];
    ctx.lineWidth = 0.8 * nib.scale;
    for (const w of [-0.07, 0.07]) {
      ctx.beginPath();
      ctx.moveTo(x + c * inner - d * r * w * 1.7, y + d * inner + c * r * w * 1.7);
      ctx.lineTo(x + c * outer - d * r * w, y + d * outer + c * r * w);
      ctx.stroke();
    }
    ctx.lineWidth = 0.35 * nib.scale;
    for (let k = 0; k < 7; k++) {
      const at = inner + ((outer - inner) * (k + 0.5)) / 7;
      ctx.beginPath();
      ctx.moveTo(x + c * at - d * r * 0.07, y + d * at + c * r * 0.07);
      ctx.lineTo(x + c * at + d * r * 0.02, y + d * at - c * r * 0.02);
      ctx.stroke();
    }
  }
  // Marks around the rim turn with it.
  ctx.lineWidth = 0.4 * nib.scale;
  const marks = teeth * 3;
  for (let i = 0; i < marks; i++) {
    if ((i * 7 + seed) % 5 === 0) continue;
    const a = turn + (i * Math.PI * 2) / marks;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    ctx.lineTo(x + Math.cos(a) * r * 0.91, y + Math.sin(a) * r * 0.91);
    ctx.stroke();
  }
  for (const k of [0.2, 0.09]) {
    ctx.beginPath();
    ctx.arc(x, y, r * k, 0, 7);
    ctx.fillStyle = k < 0.1 ? black : paper;
    ctx.fill();
    ctx.lineWidth = 0.9 * nib.scale;
    ctx.stroke();
  }
}

const turned = new Map<string, HTMLCanvasElement>();
/** A gear that has been running for a long time. */
export function cog(
  ctx: Context,
  x: number,
  y: number,
  r: number,
  teeth: number,
  turn: number,
  seed: number,
  fill?: string,
): void {
  trace(ctx, gear(x, y, r, teeth, turn));
  ctx.fillStyle = paper;
  ctx.fill();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (nib.scale < 0.6) {
    cogLines(ctx, x, y, r, teeth, turn, seed);
    return;
  }
  const key = `${String(r)} ${String(teeth)} ${String(seed)}`;
  const reach = r + 13;
  let lines = turned.get(key);
  if (!lines) {
    const made = board(reach * 5, reach * 5);
    made.ctx.scale(2.5, 2.5);
    cogLines(made.ctx, reach, reach, r, teeth, 0, seed);
    lines = made.canvas;
    turned.set(key, lines);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(lines, -reach, -reach, reach * 2, reach * 2);
  ctx.restore();
}

/** A timber with grain and nails. */
export function beam(s: Sheet, a: Point, b: Point, w: number, seed: number, colour: string): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
  solid(
    s,
    [
      [a[0] - nx, a[1] - ny],
      [b[0] - nx, b[1] - ny],
      [b[0] + nx, b[1] + ny],
      [a[0] + nx, a[1] + ny],
    ],
    { seed, width: 1.2, colour },
  );
  const chance = random(seed);
  const at = (q: number, k: number): Point => [
    a[0] + (b[0] - a[0]) * q + nx * k,
    a[1] + (b[1] - a[1]) * q + ny * k,
  ];
  for (let i = 0; i < l / 5; i++) {
    const [t, k] = [chance() * 0.9, (chance() - 0.5) * 1.7];
    hair(
      s.fine ?? s.ink,
      ...at(t, k),
      ...at(Math.min(1, t + 0.05 + chance() * 0.12), k),
      chance,
      0.4,
    );
  }
  for (const t of [0.03, 0.97]) dot(s.ink, ...at(t, 0), 1.2);
}
