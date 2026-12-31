// A corner of the big machine, to find its style: a post office tower, the engine that drives
// everything, and the press that prints the articles.
import { along, box, curve, ink, oval, random, type Context, type Path, type Point } from './ink';
import {
  balcony,
  chimney,
  cog,
  dial,
  ladder,
  pane,
  person,
  pipe,
  sign,
  vent,
  wheel,
} from './parts';
import {
  black,
  bricks,
  dot,
  hair,
  leaning,
  outline,
  paper,
  planks,
  plating,
  shade,
  shingles,
  sketch,
  solid,
  tint,
  trace,
  water,
  within,
  type Sheet,
} from './pen';

export const world = { width: 1400, height: 900 } as const;

export const regions = [
  { id: 'contact', x: 80, y: 60, w: 340, h: 800, label: [250, 868] },
  { id: 'skills', x: 420, y: 200, w: 525, h: 660, label: [680, 868] },
  { id: 'articles', x: 945, y: 90, w: 375, h: 770, label: [1130, 868] },
] as const;
export type Region = (typeof regions)[number];

const quad = (...p: [number, number][]): Path => p;

// --- Behind the moving parts ----------------------------------------------------------------

export function drawBack(s: Sheet): void {
  // The wall behind the gears: old boards, seen through the frame.
  const wall = quad([392, 268], [968, 252], [972, 540], [388, 545]);
  solid(s, wall, { seed: 11, colour: tint.bone, strength: 0.9, width: 0.8 });
  planks(s, wall, 12, 15);
  shade(s, wall, 13, { angle: 0.55, gap: 3.4, width: 0.32, ease: 0.2 });
  shade(s, quad([392, 268], [968, 252], [969, 300], [392, 322]), 14, { angle: 2.3, gap: 2.3 });
  const chance = random(15);
  for (let i = 0; i < 8; i++) {
    const [x, y] = [420 + i * 66 + chance() * 20, 286 + chance() * 190];
    if (chance() < 0.5) vent(s, x, y, 18 + chance() * 14, 14 + chance() * 10, 20 + i);
    else pane(s, x, y, 15, 19, 30 + i);
  }
  pipe(
    s,
    [
      [380, 470],
      [450, 478],
      [520, 452],
      [640, 470],
      [760, 452],
      [990, 470],
    ],
    5,
    40,
    tint.rust,
  );
  pipe(
    s,
    [
      [430, 250],
      [436, 320],
      [428, 400],
      [440, 540],
    ],
    7,
    44,
    tint.slate,
  );
  pipe(
    s,
    [
      [906, 250],
      [900, 330],
      [914, 420],
      [906, 560],
    ],
    6,
    48,
    tint.slate,
  );
  for (const [i, y] of [306, 352, 437].entries()) wheel(s, 430 + i * 3, y, 9, 60 + i);
  // The gears have their own colour, not that of what they hide.
  for (const [i, [x, y, r]] of cogs.entries()) {
    s.water.save();
    s.water.globalCompositeOperation = 'destination-out';
    s.water.fillStyle = '#000';
    trace(s.water, oval(x, y, r + 7));
    s.water.fill();
    s.water.restore();
    water(s, oval(x, y, r + 4), i % 2 ? tint.slate : tint.brass, 70 + i, 0.8);
  }
}

// --- In front of them -----------------------------------------------------------------------

export function drawFront(s: Sheet): void {
  legs(s);
  frame(s);
  boiler(s);
  tower(s);
  press(s);
  crossing(s);
}

/** Everything stands on legs that were meant for something smaller. */
function legs(s: Sheet): void {
  const chance = random(100);
  for (const [i, x] of [120, 205, 330, 470, 620, 765, 880, 985, 1110, 1245].entries()) {
    const [w, lean] = [15 + chance() * 9, (chance() - 0.5) * 26];
    const leg = quad([x, 780], [x + w, 780], [x + w * 0.8 + lean, 858], [x + lean, 858]);
    solid(s, leg, { seed: 110 + i, width: 1, colour: tint.earth });
    planks(s, leg, 120 + i, 6);
    shade(s, leg, 130 + i, { angle: 0.4, gap: 2.4 });
    const foot = curve([
      [x + lean - 9, 868],
      [x + lean - 5, 857],
      [x + lean + w, 856],
      [x + lean + w + 10, 868],
    ]);
    solid(s, foot, { seed: 140 + i, width: 1, round: true, colour: tint.slate });
    for (let k = 0; k < 3; k++) dot(s.ink, x + lean + 1 + k * 5, 863, 0.9);
    sketch(
      s.ink,
      [
        [x + w / 2, 800],
        [x + w / 2 + 58, 850],
      ],
      150 + i,
      1.1,
    );
    sketch(
      s.ink,
      [
        [x + w / 2 + 60, 800],
        [x + w / 2 + 4, 848],
      ],
      160 + i,
      0.8,
    );
  }
  for (let i = 0; i < 150; i++) {
    const x = 60 + chance() * 1280;
    hair(s.ink, x, 869 + chance() * 6, x + 6 + chance() * 26, 869 + chance() * 6, chance, 0.45);
  }
}

/** The timber frame that holds the gears. */
function frame(s: Sheet): void {
  const beam = (a: Point, b: Point, w: number, seed: number): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
    const shape = quad(
      [a[0] - nx, a[1] - ny],
      [b[0] - nx, b[1] - ny],
      [b[0] + nx, b[1] + ny],
      [a[0] + nx, a[1] + ny],
    );
    solid(s, shape, { seed, width: 1, colour: tint.earth });
    const chance = random(seed);
    for (let i = 0; i < l / 5; i++) {
      const [t, k] = [chance() * 0.9, (chance() - 0.5) * 1.7];
      const reach = 0.05 + chance() * 0.12;
      const p = (q: number): Point => [
        a[0] + (b[0] - a[0]) * q + nx * k,
        a[1] + (b[1] - a[1]) * q + ny * k,
      ];
      hair(s.ink, ...p(t), ...p(Math.min(1, t + reach)), chance, 0.35);
    }
    for (const t of [0.04, 0.96])
      for (const k of [-0.4, 0.4])
        dot(s.ink, a[0] + (b[0] - a[0]) * t + nx * k, a[1] + (b[1] - a[1]) * t + ny * k, 1.1);
  };
  beam([384, 262], [980, 246], 9, 200);
  beam([396, 262], [404, 540], 8, 202);
  beam([962, 250], [958, 540], 8, 204);
  beam([628, 262], [632, 520], 5, 206);
  beam([404, 300], [470, 262], 5, 208);
  beam([958, 296], [890, 254], 5, 210);
  // A roof of sorts, and what people have put on it.
  const roof = quad([366, 246], [430, 214], [930, 200], [998, 232], [996, 242], [368, 258]);
  solid(s, roof, { seed: 220, width: 1, colour: tint.slate });
  shingles(s, roof, 221, 11);
  chimney(s, 500, 128, 34, 92, 230, (shape) => bricks(s, shape, 231, 5.5));
  chimney(s, 548, 158, 24, 58, 234, (shape) => bricks(s, shape, 235, 5));
  vent(s, 800, 176, 44, 30, 240);
  solid(
    s,
    curve([
      [846, 206],
      [842, 170],
      [858, 150],
      [876, 168],
      [874, 206],
    ]),
    { seed: 243, width: 1, round: true, colour: tint.brass },
  );
  shade(
    s,
    curve([
      [860, 206],
      [860, 152],
      [876, 168],
      [874, 206],
    ]),
    244,
    { angle: 1.5, gap: 2 },
  );
  for (let i = 0; i < 6; i++)
    sketch(s.ink, oval(859, 178 + i * 5, 16, 3, 0, Math.PI), 246 + i, 0.5);
  person(s.ink, 700, 207, 56, {
    seed: 250,
    look: -1,
    hat: 'bowler',
    arm: [-13, 9],
    paint: s.water,
  });
  // A fishing rod: there is a hole in the roof, and there is time.
  sketch(
    s.ink,
    [
      [683, 180],
      [640, 158],
      [612, 152],
    ],
    258,
    0.9,
  );
  sketch(
    s.ink,
    [
      [612, 152],
      [613, 212],
    ],
    259,
    0.35,
  );
  solid(s, box(716, 186, 21, 21), { seed: 260, width: 0.8, colour: tint.earth });
  planks(s, box(716, 186, 21, 21), 261, 5, true);
}

/** The boiler. Nobody remembers who installed it. */
function boiler(s: Sheet): void {
  const shape: Point[] = [
    [470, 510],
    [880, 506],
    ...oval(880, 644, 46, 138, -Math.PI / 2, Math.PI / 2),
    [470, 780],
    ...oval(470, 645, 58, 135, Math.PI / 2, Math.PI * 1.5),
  ];
  solid(s, shape, { seed: 300, width: 1.3, round: true, colour: tint.rust, strength: 0.95 });
  plating(s, box(474, 508, 404, 274), 301, 48);
  // Roundness: strokes gather toward the belly and under it.
  within(s, shape, () => {
    shade(s, quad([412, 700], [926, 700], [926, 786], [412, 786]), 302, {
      angle: 0.12,
      gap: 2.3,
      width: 0.4,
    });
    shade(s, quad([412, 745], [926, 745], [926, 786], [412, 786]), 303, { angle: 0.9, gap: 2.4 });
  });
  shade(s, oval(470, 645, 58, 135, Math.PI / 2, Math.PI * 1.5), 304, {
    angle: 1.4,
    gap: 3.4,
    ease: 0.6,
  });
  shade(s, oval(880, 644, 46, 138, -Math.PI / 2, Math.PI / 2), 305, { angle: 1.7, gap: 2.4 });
  for (const [i, x] of [474, 610, 748, 876].entries()) {
    const band = curve([
      [x - 7, 507],
      [x - 12, 575],
      [x - 13, 645],
      [x - 11, 715],
      [x - 6, 782],
    ]);
    const other = band.map(([px, py]): Point => [px + 11, py]);
    solid(s, [...band, ...[...other].reverse()], {
      seed: 310 + i,
      width: 0.95,
      round: true,
      colour: tint.brass,
    });
    for (let k = 0; k < 19; k++) {
      const at = along(band, k / 18);
      dot(s.ink, at.x + 5.5, at.y, 1.1);
    }
  }
  // The fire door, with the fire showing through its grille.
  solid(s, box(522, 612, 74, 88), { seed: 330, width: 1.2, colour: tint.slate, strength: 1.2 });
  plating(s, box(522, 612, 74, 88), 331, 30);
  solid(s, box(533, 640, 51, 33), { seed: 334, width: 1, colour: '#d9853b', strength: 2 });
  for (let i = 0; i < 9; i++)
    sketch(
      s.ink,
      [
        [536 + i * 5.7, 641],
        [536 + i * 5.7, 672],
      ],
      336 + i,
      1.5,
    );
  for (const y of [626, 688]) solid(s, box(514, y, 16, 7), { seed: y, width: 0.9 });
  sketch(
    s.ink,
    curve([
      [588, 650],
      [600, 652],
      [601, 664],
    ]),
    348,
    2,
  );
  sign(s, 'DO NOT ASK', 640, 540, 9, 350);
  for (const [i, [x, y, r]] of (
    [
      [668, 600, 21],
      [716, 594, 14],
      [650, 646, 12],
      [800, 566, 16],
    ] as const
  ).entries())
    dial(s, x, y, r, 360 + i * 5);
  wheel(s, 805, 640, 23, 380);
  wheel(s, 706, 662, 15, 386);
  vent(s, 632, 686, 58, 40, 390);
  vent(s, 776, 700, 66, 34, 392);
  pipe(
    s,
    [
      [668, 622],
      [672, 652],
      [700, 690],
      [740, 684],
      [768, 640],
      [805, 664],
    ],
    4,
    400,
    tint.brass,
  );
  pipe(
    s,
    [
      [800, 582],
      [812, 600],
      [806, 618],
    ],
    3.4,
    404,
    tint.brass,
  );
  pipe(
    s,
    [
      [440, 560],
      [404, 580],
      [396, 660],
      [430, 740],
      [500, 760],
      [640, 752],
      [830, 762],
      [940, 742],
    ],
    7.5,
    408,
    tint.slate,
  );
  // The walkway on top, and who works there.
  planks(s, box(452, 503, 450, 7), 420, 9);
  outline(s.ink, box(452, 503, 450, 7), 421, 0.9);
  for (let x = 456; x < 904; x += 28)
    sketch(
      s.ink,
      [
        [x, 503],
        [x + 1, 480],
      ],
      422 + x,
      0.7,
    );
  sketch(
    s.ink,
    [
      [452, 481],
      [560, 479],
      [700, 482],
      [902, 479],
    ],
    430,
    1,
  );
  ladder(s, [452, 800], [430, 505], 440);
  // Asleep on the job, on a chair that is not his.
  const chance = random(450);
  solid(s, box(850, 742, 34, 40), { seed: 451, width: 0.9, colour: tint.plum });
  for (let i = 0; i < 12; i++)
    hair(s.ink, 852 + chance() * 30, 744, 852 + chance() * 30, 780, chance, 0.4);
  crates(s, 716, 742, 460);
}

function crates(s: Sheet, x: number, y: number, seed: number): void {
  for (const [i, [dx, dy, w, h]] of (
    [
      [0, 12, 40, 32],
      [36, 18, 30, 26],
      [10, -12, 30, 24],
    ] as const
  ).entries()) {
    const shape = box(x + dx, y + dy, w, h);
    solid(s, shape, { seed: seed + i * 9, width: 0.95, colour: tint.earth });
    planks(s, shape, seed + i * 9 + 1, 7, true);
    outline(s.ink, box(x + dx + 3, y + dy + 3, w - 6, h - 6), seed + i * 9 + 3, 0.6);
    sketch(
      s.ink,
      [
        [x + dx + 3, y + dy + 3],
        [x + dx + w - 3, y + dy + h - 3],
      ],
      seed + i * 9 + 5,
      0.8,
    );
  }
}

/** The post office: every letter gets an answer, eventually. */
function tower(s: Sheet): void {
  leaning(s, 250, 800, -0.014, () => {
    const low = quad([134, 524], [386, 520], [394, 792], [124, 796]);
    solid(s, low, { seed: 500, width: 1.3, colour: tint.rust, strength: 0.85 });
    bricks(s, low, 501, 7);
    shade(s, quad([320, 520], [386, 520], [394, 792], [330, 794]), 502, {
      angle: 0.75,
      gap: 3,
      ease: 0.2,
    });
    shade(s, quad([134, 524], [386, 520], [386, 552], [134, 556]), 503, { angle: 0.3, gap: 2.2 });
    // The door, the steps and the letterbox, which is full.
    solid(s, [...oval(214, 700, 27, 30, Math.PI, Math.PI * 2), [241, 790], [187, 790]], {
      seed: 510,
      width: 1.1,
      colour: tint.moss,
    });
    planks(s, box(189, 672, 50, 118), 511, 9);
    sketch(s.ink, oval(214, 700, 33, 36, Math.PI, Math.PI * 2), 512, 1);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i * Math.PI) / 8;
      sketch(
        s.ink,
        [
          [214 + Math.cos(a) * 27, 700 + Math.sin(a) * 30],
          [214 + Math.cos(a) * 34, 700 + Math.sin(a) * 37],
        ],
        513 + i,
        0.6,
      );
    }
    dot(s.ink, 233, 740, 2);
    for (let i = 0; i < 4; i++)
      solid(s, box(178 - i * 5, 788 + i * 6, 72 + i * 10, 7), {
        seed: 524 + i,
        width: 0.8,
        colour: tint.bone,
      });
    solid(s, box(268, 716, 30, 40), { seed: 530, width: 1, colour: tint.rust, strength: 1.4 });
    sketch(
      s.ink,
      [
        [272, 726],
        [294, 726],
      ],
      531,
      1.8,
    );
    for (let i = 0; i < 6; i++)
      leaning(s, 283, 722, (i - 2.5) * 0.24, () =>
        solid(s, box(274 + i * 2, 703 + (i % 3) * 3, 15, 10), { seed: 533 + i, width: 0.6 }),
      );
    for (const [i, [x, y, w, h]] of (
      [
        [152, 576, 24, 32],
        [206, 572, 26, 34],
        [268, 576, 22, 30],
        [330, 580, 26, 34],
        [336, 664, 24, 34],
        [146, 652, 20, 28],
      ] as const
    ).entries())
      pane(s, x, y, w, h, 540 + i * 13);
    pipe(
      s,
      [
        [376, 540],
        [372, 600],
        [380, 690],
        [372, 790],
      ],
      6,
      620,
      tint.slate,
    );

    const mid = quad([100, 330], [408, 322], [414, 516], [98, 526]);
    for (let i = 0; i < 7; i++)
      sketch(
        s.ink,
        [
          [116 + i * 46, 524],
          [142 + i * 40, 556],
        ],
        630 + i,
        2,
      );
    solid(s, mid, { seed: 640, width: 1.3, colour: tint.earth, strength: 0.8 });
    planks(s, mid, 641, 10);
    shade(s, quad([350, 324], [408, 322], [414, 516], [356, 520]), 642, {
      angle: 0.9,
      gap: 2.8,
      ease: 0.2,
    });
    shade(s, quad([100, 330], [408, 322], [408, 350], [100, 360]), 643, { angle: 0.4, gap: 2.2 });
    for (const [i, [x, y, w, h]] of (
      [
        [122, 382, 26, 36],
        [172, 376, 30, 42],
        [326, 372, 28, 40],
        [374, 440, 20, 28],
        [118, 462, 22, 26],
        [322, 448, 30, 32],
      ] as const
    ).entries())
      pane(s, x, y, w, h, 650 + i * 13);
    // The sorting window: pigeonholes.
    solid(s, box(222, 378, 86, 92), { seed: 740, width: 1.1, colour: tint.bone });
    const chance = random(741);
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 6; col++) {
        const [x, y] = [225 + col * 13.6, 381 + row * 12.6];
        outline(s.ink, box(x, y, 12.4, 11.2), 742 + row * 8 + col, 0.5);
        if (chance() < 0.24)
          shade(s, box(x, y, 12.4, 11.2), 800 + row * 8 + col, { angle: 0.8, gap: 1.5 });
        else
          for (let k = 0; k < 1 + chance() * 4; k++)
            hair(s.ink, x + 1.5, y + 9.6 - k * 1.7, x + 10.8, y + 9.4 - k * 1.7, chance, 0.55);
      }
    }
    balcony(s, 214, 482, 104, 860);
    person(s.ink, 252, 482, 50, { seed: 870, look: 1, hat: 'cap', arm: [11, -3], paint: s.water });

    const top = quad([160, 208], [352, 202], [360, 324], [154, 330]);
    solid(s, top, { seed: 900, width: 1.2, colour: tint.slate, strength: 0.7 });
    plating(s, top, 901, 34);
    shade(s, quad([300, 204], [352, 202], [360, 324], [306, 326]), 902, { angle: 0.9, gap: 2.8 });
    for (const [i, [x, y, w, h]] of (
      [
        [180, 244, 24, 32],
        [304, 238, 28, 36],
      ] as const
    ).entries())
      pane(s, x, y, w, h, 910 + i * 13);
    // A clock with an opinion of its own.
    solid(s, oval(256, 260, 32), { seed: 940, width: 1.2, round: true, colour: tint.brass });
    solid(s, oval(256, 260, 26), { seed: 941, width: 0.8, round: true });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      sketch(
        s.ink,
        [
          [256 + Math.cos(a) * 20, 260 + Math.sin(a) * 20],
          [256 + Math.cos(a) * 24, 260 + Math.sin(a) * 24],
        ],
        942 + i,
        i % 3 ? 0.6 : 1.3,
      );
    }
    const roof = quad([134, 214], [196, 128], [250, 88], [318, 124], [380, 206]);
    solid(s, roof, { seed: 960, width: 1.3, colour: tint.rust, strength: 0.8 });
    shingles(s, roof, 961, 12);
    shade(s, quad([250, 88], [318, 124], [380, 206], [290, 210]), 962, { angle: 1, gap: 3 });
    solid(s, box(214, 146, 32, 34), { seed: 970, width: 0.9, colour: tint.bone });
    pane(s, 220, 152, 20, 24, 971);
    sketch(
      s.ink,
      [
        [250, 88],
        [252, 40],
      ],
      980,
      1.4,
    );
    for (const [i, y] of [48, 58, 68].entries())
      sketch(
        s.ink,
        [
          [238 - i * 3, y],
          [266 + i * 3, y - 2],
        ],
        981 + i,
        0.8,
      );
    chimney(s, 336, 110, 22, 62, 990, (shape) => bricks(s, shape, 991, 5));
    sign(s, 'POST', 128, 296, 15, 995);
  });
}

/** The press: ideas go in at the top, articles come out at the side. */
function press(s: Sheet): void {
  leaning(s, 1130, 800, 0.012, () => {
    const low = quad([956, 474], [1282, 466], [1292, 790], [950, 796]);
    solid(s, low, { seed: 1100, width: 1.3, colour: tint.slate, strength: 0.9 });
    plating(s, low, 1101, 46);
    shade(s, quad([1212, 468], [1282, 466], [1292, 790], [1220, 792]), 1102, {
      angle: 0.85,
      gap: 2.7,
      ease: 0.2,
    });
    shade(s, quad([956, 474], [1282, 466], [1282, 494], [956, 502]), 1103, {
      angle: 0.35,
      gap: 2.2,
    });
    const high = quad([978, 254], [1258, 246], [1268, 470], [972, 478]);
    solid(s, high, { seed: 1120, width: 1.3, colour: tint.bone, strength: 0.9 });
    planks(s, high, 1121, 12, true);
    shade(s, quad([1196, 248], [1258, 246], [1268, 470], [1204, 472]), 1122, {
      angle: 0.9,
      gap: 2.8,
      ease: 0.2,
    });
    for (const [i, [x, y, w, h]] of (
      [
        [1000, 284, 28, 40],
        [1052, 280, 24, 34],
        [1200, 278, 30, 42],
        [1206, 372, 26, 34],
        [1004, 380, 24, 34],
      ] as const
    ).entries())
      pane(s, x, y, w, h, 1130 + i * 13);
    // Drying racks: yesterday's pages.
    const chance = random(1200);
    solid(s, box(1054, 352, 128, 86), { seed: 1201, width: 1.1, colour: tint.earth });
    for (let row = 0; row < 3; row++) {
      sketch(
        s.ink,
        [
          [1056, 360 + row * 27],
          [1180, 359 + row * 27],
        ],
        1202 + row,
        0.8,
      );
      for (let i = 0; i < 7; i++) {
        const [x, y] = [1060 + i * 17, 361 + row * 27];
        const sheet = quad(
          [x, y],
          [x + 13, y],
          [x + 13 + (chance() - 0.5) * 3, y + 20],
          [x + (chance() - 0.5) * 3, y + 20],
        );
        solid(s, sheet, { seed: 1210 + row * 10 + i, width: 0.6 });
        for (let k = 0; k < 6; k++)
          hair(s.ink, x + 2, y + 4 + k * 2.4, x + 5 + chance() * 6, y + 4 + k * 2.4, chance, 0.42);
      }
    }
    balcony(s, 1050, 446, 140, 1250);
    // The hopper, and the pipe that feeds it.
    const hopper = quad([1040, 150], [1200, 146], [1160, 248], [1084, 250]);
    solid(s, hopper, { seed: 1260, width: 1.3, colour: tint.brass, strength: 0.9 });
    plating(s, hopper, 1261, 30);
    shade(s, quad([1130, 148], [1200, 146], [1160, 248], [1130, 249]), 1262, {
      angle: 0.9,
      gap: 2.5,
    });
    solid(s, oval(1120, 148, 82, 11), { seed: 1263, width: 1.2, round: true });
    shade(s, oval(1120, 149, 78, 8), 1264, { angle: 0.05, gap: 1.6, width: 0.5 });
    ladder(s, [1246, 250], [1206, 152], 1270);
    solid(s, quad([962, 258], [1040, 220], [1082, 222], [1082, 250]), {
      seed: 1280,
      width: 1.1,
      colour: tint.rust,
    });
    shingles(s, quad([962, 258], [1040, 220], [1082, 222], [1082, 250]), 1281, 10);
    solid(s, quad([1164, 224], [1216, 218], [1278, 248], [1162, 250]), {
      seed: 1284,
      width: 1.1,
      colour: tint.rust,
    });
    shingles(s, quad([1164, 224], [1216, 218], [1278, 248], [1162, 250]), 1285, 10);
    chimney(s, 1252, 168, 22, 66, 1290, (shape) => bricks(s, shape, 1291, 5));
    // The drum turns behind this window.
    solid(s, oval(1112, 622, 98), { seed: 1300, width: 1.4, round: true, colour: tint.brass });
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      dot(s.ink, 1112 + Math.cos(a) * 89, 622 + Math.sin(a) * 89, 2.1);
      sketch(s.ink, oval(1112 + Math.cos(a) * 89, 622 + Math.sin(a) * 89, 3.6), 1301 + i, 0.5);
    }
    shade(s, oval(1112, 622, 97, 97, -0.4, 2), 1330, { angle: 0.9, gap: 2.6 });
    solid(s, box(966, 690, 34, 60), { seed: 1340, width: 1, colour: tint.rust });
    vent(s, 970, 696, 26, 22, 1341);
    dial(s, 983, 734, 9, 1344);
    dial(s, 1240, 530, 17, 1350);
    dial(s, 1244, 574, 11, 1354);
    wheel(s, 1240, 624, 18, 1358);
    vent(s, 1222, 690, 46, 52, 1362);
    sign(s, 'PRESS', 1072, 484, 13, 1366);
    pipe(
      s,
      [
        [1240, 480],
        [1262, 500],
        [1272, 560],
        [1262, 640],
        [1276, 790],
      ],
      5,
      1370,
      tint.rust,
    );
  });
  // The hole for the drum goes through to what moves behind it.
  for (const ctx of [s.ink, s.water]) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    trace(ctx, oval(1114.5, 622, 78));
    ctx.fill();
    ctx.restore();
  }
  sketch(s.ink, [...oval(1114.5, 622, 79)], 1390, 1.3);
}

/** What ties it together: pipes, lines and a tube in which ideas travel. */
function crossing(s: Sheet): void {
  pipe(
    s,
    [
      [392, 610],
      [420, 616],
      [446, 602],
    ],
    6,
    1500,
    tint.brass,
  );
  pipe(
    s,
    [
      [930, 600],
      [948, 592],
      [966, 598],
    ],
    7,
    1504,
    tint.brass,
  );
  pipe(
    s,
    [
      [356, 178],
      [420, 176],
      [440, 214],
    ],
    6,
    1508,
    tint.slate,
  );
}

// --- What moves -----------------------------------------------------------------------------

/** Each gear: where it is, its size, its teeth, how fast it turns and where it starts. */
const cogs = [
  [536, 380, 92, 26, 0.22, 0],
  [664, 318, 46, 13, -0.44, 0.13],
  [772, 386, 78, 22, 0.26, 0.06],
  [884, 350, 40, 11, -0.52, 0.16],
  [676, 446, 34, 10, -0.6, 0],
] as const;

export function drawTurning(ctx: Context, t: number): void {
  for (const [i, [x, y, r, teeth, speed, start]] of cogs.entries())
    cog(ctx, x, y, r, teeth, t * speed + start, i + 1);
  // A connecting rod that goes up and down with the big one.
  const a = t * 0.22;
  const pin: Point = [536 + Math.cos(a) * 58, 380 + Math.sin(a) * 58];
  const foot: Point = [600, 512];
  const l = Math.hypot(foot[0] - pin[0], foot[1] - pin[1]);
  const [nx, ny] = [(-(foot[1] - pin[1]) / l) * 5, ((foot[0] - pin[0]) / l) * 5];
  const rod = quad(
    [pin[0] - nx, pin[1] - ny],
    [foot[0] - nx * 0.7, foot[1] - ny * 0.7],
    [foot[0] + nx * 0.7, foot[1] + ny * 0.7],
    [pin[0] + nx, pin[1] + ny],
  );
  trace(ctx, rod);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.strokeStyle = black;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(pin[0] + nx * 0.4, pin[1] + ny * 0.4);
  ctx.lineTo(foot[0] + nx * 0.3, foot[1] + ny * 0.3);
  ctx.stroke();
  for (const r of [9, 4]) {
    ctx.beginPath();
    ctx.arc(...pin, r, 0, 7);
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // The drum, with today's page going round.
  ctx.save();
  trace(ctx, oval(1114.5, 622, 80));
  ctx.clip();
  ctx.fillStyle = paper;
  ctx.fillRect(1030, 540, 170, 170);
  ctx.lineWidth = 0.4;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.moveTo(1034, 542 + i * 6.4);
    ctx.lineTo(1196, 546 + i * 6.4);
    ctx.stroke();
  }
  cog(ctx, 1114, 622, 62, 30, t * 0.5, 6);
  for (let i = 0; i < 3; i++) {
    const s = t * 0.5 + (i * Math.PI * 2) / 3;
    ctx.save();
    ctx.translate(1114 + Math.cos(s) * 44, 622 + Math.sin(s) * 44);
    ctx.rotate(s + Math.PI / 2);
    ctx.fillStyle = paper;
    ctx.fillRect(-13, -9, 26, 18);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-13, -9, 26, 18);
    ctx.lineWidth = 0.6;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(-10, -5.5 + k * 2.8);
      ctx.lineTo(k === 4 ? 1 : 10, -5.5 + k * 2.8);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

const wire = curve([
  [372, 226],
  [520, 262],
  [700, 232],
  [860, 176],
  [1046, 138],
]);
const smoke = [
  [500, 112, 1],
  [548, 142, 0.7],
  [336, 96, 0.6],
  [1252, 152, 0.7],
] as const;

export function drawLife(ctx: Context, t: number): void {
  ctx.strokeStyle = black;
  // Hands of the clock.
  for (const [a, l, w] of [
    [t * 0.6, 20, 0.9],
    [t * 0.05 + 2, 13, 1.6],
  ] as const) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(263.5, 259.8);
    ctx.lineTo(263.5 + Math.cos(a) * l, 259.8 + Math.sin(a) * l);
    ctx.stroke();
  }
  // Needles that can't agree.
  for (const [i, [x, y, r]] of (
    [
      [668, 600, 21],
      [716, 594, 14],
      [650, 646, 12],
      [800, 566, 16],
    ] as const
  ).entries()) {
    const a =
      Math.PI * (1.5 + Math.sin(t * (0.9 + i * 0.37) + i * 2) * 0.3 + Math.sin(t * 11 + i) * 0.012);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#a4452a';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
    ctx.stroke();
    ctx.strokeStyle = black;
    dot(ctx, x, y, r * 0.1);
  }
  // Letters on the wire, from the post office to the press.
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const [x, y] of wire) ctx.lineTo(x, y);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const at = along(wire, (t * 0.028 + i / 6) % 1);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(Math.sin(t * 2 + i * 1.7) * 0.16);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.fillStyle = paper;
    ctx.fillRect(-10, 6, 20, 13);
    ctx.strokeRect(-10, 6, 20, 13);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(0, 14);
    ctx.lineTo(10, 6);
    ctx.stroke();
    ctx.restore();
  }
  // The one who turns the crank. It isn't connected to anything.
  const turn = t * 2.1;
  const hub: Point = [776, 484];
  person(ctx, 752, 503, 54, {
    seed: 1700,
    look: 1,
    hat: 'none',
    arm: [22 + Math.cos(turn) * 7, 14 + Math.sin(turn) * 7],
  });
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(...hub);
  ctx.lineTo(hub[0] + Math.cos(turn) * 8, hub[1] + Math.sin(turn) * 8);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(...hub);
  ctx.lineTo(hub[0] + 2, 503);
  ctx.stroke();
  dot(ctx, ...hub, 2);
  // And the one with the oil can, who has been told to hurry.
  const drip = (t * 0.5) % 1;
  person(ctx, 474, 503, 56, {
    seed: 1720,
    look: 1,
    hat: 'cap',
    arm: [16, 2 + Math.sin(t * 1.1) * 2],
  });
  ctx.lineWidth = 0.9;
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.moveTo(488, 474);
  ctx.lineTo(499, 474);
  ctx.lineTo(497, 463);
  ctx.lineTo(512, 455);
  ctx.lineTo(494, 461);
  ctx.lineTo(490, 463);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (drip < 0.5) dot(ctx, 512, 457 + drip * drip * 90, 1.2);
  // Smoke is one long line that can't sit still.
  for (const [i, [x, y, k]] of smoke.entries()) {
    for (let n = 0; n < 6; n++) {
      const u = (t * 0.07 + n / 6 + i * 0.13) % 1;
      const r = (4 + u * 17) * k;
      ctx.save();
      ctx.globalAlpha = Math.min(1, u * 9) * (1 - u) * 0.85;
      ink(
        ctx,
        oval(
          x + u * 46 * k + Math.sin(u * 7 + i + n) * 6,
          y - u * 88 * k,
          r,
          r * 0.74,
          n * 1.3 + t * 0.2,
          n * 1.3 + t * 0.2 + 5.1,
        ),
        { seed: 1800 + n + i * 7, width: 0.8, wobble: 1, colour: black },
      );
      ctx.restore();
    }
  }
}
