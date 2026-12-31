// What people leave on walls and floors when they work somewhere for years.
import { box, curve, oval, random, type Path, type Point } from './ink';
import { dot, hair, outline, shade, sketch, solid, tint, within, type Sheet } from './pen';
import { quad } from './live';

export function toolboard(
  s: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
): void {
  const chance = random(seed);
  solid(s, box(x, y, w, h), { seed, width: 1.1, colour: tint.earth });
  for (let i = 0; i < (w * h) / 60; i++)
    dot(s.fine ?? s.ink, x + 4 + chance() * (w - 8), y + 4 + chance() * (h - 8), 0.5);
  const n = Math.floor(w / 15);
  for (let i = 0; i < n; i++) {
    const [tx, ty] = [x + 9 + (i * (w - 12)) / n, y + 7 + chance() * 4];
    const long = h * (0.45 + chance() * 0.3);
    dot(s.ink, tx, ty - 2, 0.9);
    const kind = i % 5;
    if (kind === 0) {
      sketch(
        s.ink,
        [
          [tx, ty],
          [tx, ty + long],
        ],
        seed + i * 3,
        1.7,
      );
      solid(s, box(tx - 5, ty + long - 4, 10, 6), {
        seed: seed + i * 3 + 1,
        width: 0.9,
        colour: tint.slate,
      });
    } else if (kind === 1) {
      solid(s, quad([tx - 5, ty], [tx + 3, ty], [tx + 1, ty + long], [tx - 1, ty + long]), {
        seed: seed + i * 3,
        width: 0.9,
        colour: tint.slate,
      });
      for (let k = 2; k < long - 2; k += 3)
        hair(
          s.ink,
          tx - 4.6 + (k / long) * 3.6,
          ty + k,
          tx - 6 + (k / long) * 3.6,
          ty + k + 1.2,
          chance,
          0.6,
        );
    } else if (kind === 2) {
      sketch(
        s.ink,
        [
          [tx, ty + 4],
          [tx, ty + long - 4],
        ],
        seed + i * 3,
        2.2,
      );
      for (const d of [2, long - 2])
        sketch(s.ink, oval(tx, ty + d, 3, 3, 0.6, 5.6), seed + i * 3 + d, 1.4);
    } else if (kind === 3) {
      sketch(
        s.ink,
        curve([
          [tx - 3, ty],
          [tx, ty + long * 0.4],
          [tx - 4, ty + long],
        ]),
        seed + i * 3,
        1.3,
      );
      sketch(
        s.ink,
        curve([
          [tx + 3, ty],
          [tx, ty + long * 0.4],
          [tx + 4, ty + long],
        ]),
        seed + i * 3 + 1,
        1.3,
      );
    } else {
      sketch(s.ink, oval(tx, ty + long * 0.4, 5, long * 0.4), seed + i * 3, 1);
      sketch(s.ink, oval(tx, ty + long * 0.4, 3.4, long * 0.33), seed + i * 3 + 1, 0.6);
    }
  }
}

/** A drawing pinned to the wall: what this place is supposed to look like. */
export function plan(
  s: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'gear' | 'house' | 'curve',
  seed: number,
): void {
  const chance = random(seed);
  const [a, b] = [(chance() - 0.5) * 5, (chance() - 0.5) * 5];
  solid(s, quad([x, y + a], [x + w, y + b], [x + w + 1, y + h + b], [x - 1, y + h + a]), {
    seed,
    width: 0.9,
    colour: tint.slate,
    strength: 1.1,
  });
  for (const [px, py] of [
    [x + 3, y + 3 + a],
    [x + w - 3, y + 3 + b],
  ] as const)
    dot(s.ink, px, py, 1.2);
  const pen = s.ink;
  const [cx, cy] = [x + w * 0.46, y + h * 0.52];
  if (kind === 'gear') {
    const r = Math.min(w, h) * 0.3;
    sketch(pen, oval(cx, cy, r), seed + 1, 0.8);
    sketch(pen, oval(cx, cy, r * 0.3), seed + 2, 0.6);
    for (let i = 0; i < 9; i++)
      sketch(
        pen,
        [
          [cx + Math.cos(i * 0.7) * r, cy + Math.sin(i * 0.7) * r],
          [cx + Math.cos(i * 0.7) * r * 1.22, cy + Math.sin(i * 0.7) * r * 1.22],
        ],
        seed + 3 + i,
        0.8,
      );
    hair(pen, cx - r * 1.5, cy, cx + r * 1.5, cy, chance, 0.4);
  } else if (kind === 'house') {
    sketch(
      pen,
      quad(
        [cx - w * 0.3, y + h * 0.82],
        [cx - w * 0.28, y + h * 0.45],
        [cx, y + h * 0.2],
        [cx + w * 0.3, y + h * 0.42],
        [cx + w * 0.32, y + h * 0.82],
        [cx - w * 0.3, y + h * 0.82],
      ),
      seed + 1,
      0.8,
    );
    outline(pen, box(cx - 4, y + h * 0.55, 8, h * 0.27), seed + 2, 0.5);
  } else {
    sketch(
      pen,
      [
        [x + 6, y + 7],
        [x + 6, y + h - 6],
        [x + w - 5, y + h - 6],
      ],
      seed + 1,
      0.7,
    );
    sketch(
      pen,
      curve([
        [x + 8, y + h - 10],
        [x + w * 0.35, y + h - 14],
        [x + w * 0.6, y + h * 0.5],
        [x + w - 7, y + 8],
      ]),
      seed + 2,
      1.1,
    );
  }
  for (let i = 0; i < 4; i++)
    hair(
      s.fine ?? pen,
      x + w * 0.62,
      y + h - 9 - i * 2.6,
      x + w - 5,
      y + h - 9 - i * 2.6,
      chance,
      0.4,
    );
}

export function chart(s: Sheet, x: number, y: number, w: number, h: number, seed: number): void {
  const chance = random(seed);
  solid(s, box(x, y, w, h), { seed, width: 0.9, colour: tint.bone });
  const [cols, rows] = [Math.floor(w / 7), Math.floor(h / 7)];
  for (let i = 1; i < cols; i++)
    hair(s.ink, x + (i * w) / cols, y + 2, x + (i * w) / cols, y + h - 2, chance, 0.4);
  for (let i = 1; i < rows; i++)
    hair(s.ink, x + 2, y + (i * h) / rows, x + w - 2, y + (i * h) / rows, chance, 0.4);
  for (let r = 0; r < rows; r++)
    for (let c = 1; c < cols; c++) {
      if (chance() < 0.5) continue;
      const [px, py] = [x + ((c + 0.5) * w) / cols, y + ((r + 0.5) * h) / rows];
      hair(s.ink, px - 1.6, py - 1.6, px + 1.6, py + 1.6, chance, 0.7);
      if (chance() < 0.6) hair(s.ink, px + 1.6, py - 1.6, px - 1.6, py + 1.6, chance, 0.7);
    }
}

export function firstAid(s: Sheet, x: number, y: number, seed: number): void {
  solid(s, box(x, y, 24, 28), { seed, width: 1 });
  solid(s, quad([x + 24, y], [x + 31, y + 4], [x + 31, y + 31], [x + 24, y + 28]), {
    seed: seed + 1,
    width: 0.9,
  });
  sketch(
    s.ink,
    [
      [x + 12, y + 7],
      [x + 12, y + 19],
    ],
    seed + 2,
    3,
  );
  sketch(
    s.ink,
    [
      [x + 6, y + 13],
      [x + 18, y + 13],
    ],
    seed + 3,
    3,
  );
}

/** A box of switches with cables that nobody has ever traced to their ends. */
export function fuses(s: Sheet, x: number, y: number, ends: readonly Point[], seed: number): void {
  for (const [i, end] of ends.entries()) {
    const from: Point = [x + 5 + i * 6, y + 34];
    const sag = Math.max(from[1], end[1]) + 12 + i * 5;
    sketch(
      s.ink,
      curve([
        from,
        [from[0] + (end[0] - from[0]) * 0.25, sag],
        [from[0] + (end[0] - from[0]) * 0.7, sag + 3],
        end,
      ]),
      seed + 20 + i,
      1.1,
    );
  }
  solid(s, box(x, y, 34, 36), { seed, width: 1.1, colour: tint.slate });
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const [bx, by] = [x + 4 + c * 9.6, y + 5 + r * 15];
      outline(s.ink, box(bx, by, 7, 11), seed + 1 + r * 4 + c, 0.6);
      sketch(
        s.ink,
        [
          [bx + 3.5, by + 5.5],
          [bx + 3.5, by + ((r + c) % 2 ? 2 : 9)],
        ],
        seed + 9 + r * 4 + c,
        1.8,
      );
    }
}

export function hooks(s: Sheet, x: number, y: number, n: number, seed: number): void {
  const chance = random(seed);
  sketch(
    s.ink,
    [
      [x - 4, y],
      [x + n * 17, y],
    ],
    seed,
    2,
  );
  for (let i = 0; i < n; i++) {
    const [hx, long] = [x + 5 + i * 17, 28 + chance() * 12];
    if (chance() < 0.2) {
      dot(s.ink, hx, y + 2, 1.2);
      continue;
    }
    const coat = curve(
      [
        [hx - 2, y + 1],
        [hx - 7, y + 9],
        [hx - 8, y + long],
        [hx, y + long + 2],
        [hx + 8, y + long - 1],
        [hx + 6, y + 9],
        [hx + 2, y + 1],
      ],
      true,
    );
    solid(s, coat, {
      seed: seed + 3 + i,
      width: 0.95,
      round: true,
      colour: [tint.slate, tint.earth, tint.plum, tint.moss][i % 4] ?? tint.slate,
    });
    for (let k = 0; k < 4; k++)
      hair(
        s.ink,
        hx - 5 + k * 3,
        y + 10 + chance() * 5,
        hx - 6 + k * 3.4,
        y + long - 2 - chance() * 6,
        chance,
        0.45,
      );
    if (i % 2) {
      sketch(s.ink, oval(hx, y - 3, 8, 2), seed + 9 + i, 0.9);
      sketch(s.ink, oval(hx, y - 4, 5, 5, Math.PI, Math.PI * 2), seed + 12 + i, 0.9);
    }
  }
}

/** Tins and jars on a shelf. Most of them are coffee. */
export function jars(s: Sheet, x: number, y: number, w: number, seed: number): void {
  const chance = random(seed);
  solid(s, box(x, y, w, 5), { seed, width: 0.9, colour: tint.earth });
  for (const bx of [x + 6, x + w - 8])
    sketch(
      s.ink,
      [
        [bx, y + 5],
        [bx, y + 13],
        [bx - 7, y + 5],
      ],
      seed + bx,
      0.8,
    );
  let at = x + 3;
  let i = 0;
  while (at < x + w - 9) {
    const [jw, jh] = [7 + chance() * 6, 9 + chance() * 11];
    solid(s, box(at, y - jh, jw, jh), {
      seed: seed + 5 + i * 4,
      width: 0.85,
      colour:
        [tint.rust, tint.moss, tint.slate, tint.brass, tint.bone][Math.floor(chance() * 5)] ??
        tint.bone,
    });
    sketch(
      s.ink,
      [
        [at - 0.6, y - jh + 1],
        [at + jw + 0.6, y - jh + 1],
      ],
      seed + 6 + i * 4,
      1.4,
    );
    if (jh > 13)
      outline(s.ink, box(at + 1.5, y - jh * 0.62, jw - 3, jh * 0.34), seed + 7 + i * 4, 0.45);
    at += jw + 1 + chance() * 3;
    i++;
  }
}

/** Where every meeting takes place: a pot on a small stove, and cups. */
export function coffeeCorner(s: Sheet, x: number, y: number, seed: number): void {
  solid(s, box(x, y - 22, 40, 22), { seed, width: 1.1, colour: tint.earth });
  outline(s.ink, box(x + 4, y - 18, 14, 14), seed + 1, 0.6);
  outline(s.ink, box(x + 21, y - 18, 14, 14), seed + 5, 0.6);
  // The little pot is the big one's child.
  const pot = quad(
    [x + 6, y - 23],
    [x + 8, y - 34],
    [x + 6, y - 45],
    [x + 19, y - 45],
    [x + 17, y - 34],
    [x + 19, y - 23],
  );
  solid(s, pot, { seed: seed + 9, width: 1, colour: tint.slate });
  sketch(
    s.ink,
    [
      [x + 7, y - 34],
      [x + 18, y - 34],
    ],
    seed + 16,
    1.4,
  );
  sketch(
    s.ink,
    curve([
      [x + 19, y - 43],
      [x + 25, y - 41],
      [x + 23, y - 30],
    ]),
    seed + 17,
    1.6,
  );
  dot(s.ink, x + 12.5, y - 47, 1.6);
  for (const [i, dx] of [28, 35].entries())
    solid(s, box(x + dx - 2, y - 28 - i, 6, 6), {
      seed: seed + 20 + i,
      width: 0.8,
      colour: tint.bone,
    });
}

export function buckets(s: Sheet, x: number, y: number, n: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const bx = x + i * 17;
    solid(s, quad([bx - 7, y - 15], [bx + 7, y - 15], [bx + 5, y], [bx - 5, y]), {
      seed: seed + i * 5,
      width: 1,
      colour: i % 2 ? tint.slate : tint.rust,
    });
    sketch(s.ink, oval(bx, y - 15, 7, 2), seed + i * 5 + 4, 0.8);
    sketch(s.ink, oval(bx, y - 15, 7, 7, Math.PI, Math.PI * 2), seed + i * 5 + 3, 0.6);
  }
}

export function barrel(s: Sheet, x: number, y: number, h: number, seed: number): void {
  const w = h * 0.36;
  const shape = curve(
    [
      [x - w * 0.8, y],
      [x - w, y - h * 0.5],
      [x - w * 0.8, y - h],
      [x + w * 0.8, y - h],
      [x + w, y - h * 0.5],
      [x + w * 0.8, y],
    ],
    true,
  );
  solid(s, shape, { seed, width: 1.1, round: true, colour: tint.earth });
  within(s, shape, () => {
    const chance = random(seed);
    for (let i = -3; i <= 3; i++)
      hair(s.ink, x + (i * w) / 4, y - h, x + (i * w) / 3.6, y, chance, 0.5);
  });
  for (const k of [0.24, 0.76])
    sketch(
      s.ink,
      curve([
        [x - w * 0.95, y - h * k],
        [x, y - h * k + 2.4],
        [x + w * 0.95, y - h * k],
      ]),
      seed + k * 10,
      1.7,
    );
}

export function hangingLamp(s: Sheet, x: number, y: number, drop: number, seed: number): void {
  sketch(
    s.ink,
    [
      [x, y],
      [x, y + drop],
    ],
    seed,
    0.9,
  );
  solid(
    s,
    quad([x - 3, y + drop], [x + 3, y + drop], [x + 12, y + drop + 9], [x - 12, y + drop + 9]),
    { seed: seed + 1, width: 1, colour: tint.moss },
  );
  solid(s, oval(x, y + drop + 10, 3.6), {
    seed: seed + 5,
    width: 0.8,
    round: true,
    colour: tint.brass,
    strength: 1.6,
  });
}

export function broom(s: Sheet, x: number, y: number, seed: number): void {
  const chance = random(seed);
  sketch(
    s.ink,
    [
      [x, y - 12],
      [x + 9, y - 58],
    ],
    seed,
    1.7,
  );
  for (let i = 0; i < 12; i++)
    hair(s.ink, x - 1 + i * 0.3, y - 13, x - 7 + i * 1.2, y, chance, 0.7);
}

/** A timber that has given way over the years: a beam along a curve. */
export function timber(s: Sheet, line: Path, w: number, seed: number, colour: string): void {
  const side = (k: number): Point[] =>
    line.map((p, i) => {
      const [a, b] = [line[Math.max(0, i - 1)] ?? p, line[Math.min(line.length - 1, i + 1)] ?? p];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * w * k, p[1] + ((b[0] - a[0]) / l) * w * k];
    });
  const [one, two] = [side(1), side(-1)];
  solid(s, [...one, ...[...two].reverse()], { seed, width: 1.25, round: true, colour });
  const chance = random(seed);
  const n = line.length;
  for (let i = 0; i < n * 2.4; i++) {
    const [at, reach, k] = [
      Math.floor(chance() * (n - 5)),
      2 + Math.floor(chance() * 4),
      (chance() - 0.5) * 1.6,
    ];
    const grain = side(k).slice(at, at + reach);
    for (let j = 0; j < grain.length - 1; j++) {
      const [p, q] = [grain[j], grain[j + 1]];
      if (p && q) hair(s.fine ?? s.ink, ...p, ...q, chance, 0.4);
    }
  }
  for (const i of [1, n - 2]) {
    const p = line[i];
    if (p) dot(s.ink, ...p, 1.2);
  }
}

export { shade };
