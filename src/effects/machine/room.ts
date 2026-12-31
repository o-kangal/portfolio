// AnkyLock's room in the machine: a wind-up ankylosaur that is a padlock. The marble (an idea)
// rolls in, the shackle snaps shut, the text on the board turns into marks nobody can read, a
// curious cloud gets a copy that is no use to it, and only the key brings the idea back.
import {
  along,
  box,
  curve,
  edges,
  gear,
  hatch,
  ink,
  move,
  oval,
  paperColour,
  pill,
  random,
  rotate,
  thing,
  tube,
  wash,
  type Context,
  type Path,
  type Point,
} from './ink';
import { advance, cipher, glyph, write } from './letters';

/** The drawing starts `top` above the room's own zero: that is where the roof is. */
export const world = { width: 1200, height: 980, top: 100 } as const;

const colour = {
  teal: '#6fb7ab',
  ochre: '#e2ad4e',
  rose: '#df8a7c',
  wood: '#c79a68',
  plum: '#a58bb8',
  sky: '#a9cfd8',
  moss: '#a3bb78',
  stone: '#c9bfae',
  cream: '#f0dfb8',
  rust: '#cf7b4e',
  soil: '#b99a7c',
} as const;

// --- Time -----------------------------------------------------------------------------------

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
/** How far a part of the story is, from 0 to 1, starting and ending gently. */
const part = (p: number, from: number, to: number): number => {
  const t = clamp((p - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Snaps shut: overshoots a little and settles. */
const snap = (t: number): number => (t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 1.5) * (1 - t) ** 1.4);

/** Where each caption begins. */
export const chapters = [0, 0.27, 0.44, 0.62] as const;

export interface Moment {
  /** The story, 0 to 1: it follows the scroll. */
  p: number;
  /** Seconds, for what moves on its own; still when motion is off. */
  time: number;
  /** Changes a few times a second, so moving parts look redrawn by hand. */
  redraw: number;
  /** Seconds since the visitor poked the ankylosaur. */
  poked: number;
}

// --- The ankylosaur's measures, from AnkyLock's logo ------------------------------------------

const at = (x: number, y: number): Point => [600 + (x - 130) * 2.7, 520 + (y - 125) * 2.7];
function bezier(a: Point, b: Point, c: Point, d: Point): Point[] {
  return Array.from({ length: 16 }, (_, i) => {
    const t = i / 16;
    const u = 1 - t;
    const mix = (k: 0 | 1): number =>
      u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    return [mix(0), mix(1)];
  });
}
const body: Path = [
  ...bezier(at(68, 152), at(68, 106), at(92, 90), at(126, 90)),
  ...bezier(at(126, 90), at(160, 90), at(184, 106), at(184, 152)),
  ...bezier(at(184, 152), at(184, 166), at(174, 172), at(160, 172)),
  ...bezier(at(160, 172), at(136, 173), at(112, 173), at(92, 172)),
  ...bezier(at(92, 172), at(78, 172), at(68, 166), at(68, 152)),
];
const keyhole: Point = [600, 532];
const hatchAt: Point = [589, 430];

// --- Tracks -----------------------------------------------------------------------------------

const marble = 15;
const railIn = curve([
  [214, 252],
  [262, 262],
  [340, 296],
  [420, 300],
  [500, 322],
  [566, 344],
]);
const railOut = curve([
  [566, 700],
  [640, 712],
  [760, 712],
  [880, 726],
  [1000, 730],
  [1052, 742],
]);

function marbleAt(p: number): { x: number; y: number; rolled: number; locked: boolean } {
  const rolling = part(p, 0, 0.21);
  const falling = clamp((p - 0.21) / 0.05);
  const leaving = clamp((p - 0.8) / 0.035);
  const away = part(p, 0.832, 0.985);
  if (p < 0.21) {
    const on = along(railIn, 0.12 + rolling * 0.88);
    return { x: on.x, y: on.y - marble - 3, rolled: rolling * 24, locked: false };
  }
  if (p < 0.8) {
    const [x, y] = [566 + falling * 24, 326 + falling * falling * 200];
    return { x, y, rolled: 24 + falling * 2, locked: false };
  }
  if (p < 0.832) return { x: 584, y: 600 + leaving * leaving * 84, rolled: 0, locked: true };
  const on = along(railOut, 0.03 + away * 0.97);
  return { x: on.x, y: on.y - marble - 3, rolled: away * 32, locked: true };
}

// --- What doesn't move ------------------------------------------------------------------------

const front: Path = [
  [104, 118],
  [1096, 110],
  [1102, 770],
  [98, 774],
];
const back: Path = [
  [226, 190],
  [976, 186],
  [980, 606],
  [222, 610],
];
const corner = (shape: Path, i: number): Point => shape[i] ?? [0, 0];
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

function drawShell(ctx: Context): void {
  const [fl, fr, fbr, fbl] = [
    corner(front, 0),
    corner(front, 1),
    corner(front, 2),
    corner(front, 3),
  ];
  const [bl, br, bbr, bbl] = [corner(back, 0), corner(back, 1), corner(back, 2), corner(back, 3)];

  // The ground under the house, with someone who used to live here.
  const ground = curve([
    [40, 800],
    [200, 792],
    [600, 796],
    [1000, 790],
    [1160, 800],
    [1120, 862],
    [700, 872],
    [240, 868],
    [70, 850],
  ]);
  wash(ctx, ground, colour.soil, { seed: 901, strength: 0.7, bleed: 7 });
  hatch(ctx, ground, { seed: 902, angle: 0.4, gap: 15, cover: 0.3, width: 0.8 });
  fossil(ctx, 470, 832);
  burrow(ctx);
  const chance = random(77);
  for (let i = 0; i < 26; i++) {
    const [x, y] = [90 + chance() * 1000, 806 + chance() * 50];
    if ((x > 440 && x < 700) || (x > 780 && x < 960)) continue;
    thing(ctx, oval(x, y, 3 + chance() * 7, 2 + chance() * 4), {
      seed: 910 + i,
      fill: colour.stone,
      width: 1.1,
    });
  }

  // The walls are thick, and cut open like a doll's house.
  const outer: Path = [
    [76, 92],
    [1124, 84],
    [1130, 800],
    [70, 802],
  ];
  thing(ctx, outer, { seed: 20, fill: colour.rust, strength: 0.45, corners: true, width: 2.6 });
  hatch(ctx, outer, { seed: 21, angle: 0.75, gap: 8, cover: 0.95, width: 0.9 });
  roof(ctx);
  // The roof line: tiles.
  for (let i = 0; i < 35; i++) {
    const x = 62 + i * 31;
    thing(ctx, [...oval(x + 15, 84 - i * 0.2, 16, 15, 0, Math.PI)], {
      seed: 300 + i,
      fill: i % 4 === 1 ? colour.rust : colour.rose,
      strength: 0.5 + (i % 3) * 0.12,
      width: 1.6,
    });
  }

  const wall: Path = back;
  const ceiling: Path = [fl, fr, br, bl];
  const leftWall: Path = [fl, bl, bbl, fbl];
  const rightWall: Path = [fr, br, bbr, fbr];
  const floor: Path = [bbl, bbr, fbr, fbl];
  thing(ctx, ceiling, { seed: 30, fill: colour.stone, strength: 0.75, corners: true });
  hatch(ctx, ceiling, { seed: 31, angle: 0.02, gap: 6, cover: 0.7, width: 0.8 });
  thing(ctx, leftWall, { seed: 40, fill: colour.moss, strength: 0.62, corners: true });
  hatch(ctx, leftWall, { seed: 41, angle: 1.45, gap: 9, cover: 0.55, width: 0.8 });
  thing(ctx, rightWall, { seed: 50, fill: colour.moss, strength: 0.4, corners: true });
  thing(ctx, wall, { seed: 60, fill: colour.cream, strength: 0.75, corners: true });
  thing(ctx, floor, { seed: 70, fill: colour.wood, strength: 0.62, corners: true });

  // Floor boards, with their nails.
  for (let i = 1; i < 14; i++) {
    const a = mix(bbl, bbr, i / 14);
    const b = mix(fbl, fbr, i / 14);
    ink(ctx, [a, b], { seed: 80 + i, width: 1.3 });
    const cut = 0.2 + ((i * 37) % 60) / 100;
    const [c, d] = [
      mix(a, b, cut),
      mix(mix(bbl, bbr, (i + 1) / 14), mix(fbl, fbr, (i + 1) / 14), cut),
    ];
    if (i < 13) ink(ctx, [c, d], { seed: 95 + i, width: 1.1 });
    if (i < 13) ink(ctx, oval(c[0] + 8, c[1] + 6, 1.4), { seed: 110 + i, width: 1.2 });
  }
  // Beams under the ceiling.
  for (const t of [0.12, 0.38, 0.64, 0.9]) {
    const [a, b] = [mix(bl, br, t), mix(fl, fr, t)];
    const beam: Path = [a, [a[0] + 20, a[1]], [b[0] + 28, b[1]], b];
    thing(ctx, beam, {
      seed: Math.round(400 + t * 100),
      fill: colour.wood,
      strength: 0.8,
      corners: true,
    });
  }
  // Wallpaper: small drops in rows, missing where the plaster fell off.
  const paper = random(5);
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 25; col++) {
      const [x, y] = [244 + col * 30 + (row % 2) * 15, 208 + row * 30];
      if (x > 962 || paper() < 0.13) continue;
      ink(
        ctx,
        [
          [x, y],
          [x + 2.5, y + 6],
          [x, y + 9],
          [x - 2.5, y + 6],
          [x, y],
        ],
        {
          seed: row * 40 + col,
          width: 0.9,
          colour: '#a98f62',
          wobble: 0.5,
        },
      );
    }
  }
  bricks(ctx, 690, 520, 5, 3, 610);
  bricks(ctx, 412, 214, 3, 2, 640);
  // Skirting board.
  thing(
    ctx,
    [
      [222, 592],
      [980, 588],
      [980, 606],
      [222, 610],
    ],
    {
      seed: 65,
      fill: colour.wood,
      corners: true,
      width: 1.6,
    },
  );
}

function bricks(
  ctx: Context,
  x: number,
  y: number,
  cols: number,
  rows: number,
  seed: number,
): void {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols - (row % 2); col++) {
      thing(ctx, box(x + col * 27 + (row % 2) * 13, y + row * 14, 25, 12), {
        seed: seed + row * 10 + col,
        fill: colour.rust,
        strength: 0.6,
        width: 1.2,
        corners: true,
      });
    }
  }
}

/** What stands on the roof: a chimney, a washing line and a weathervane. */
function roof(ctx: Context): void {
  bricks(ctx, 742, 6, 3, 6, 330);
  thing(ctx, box(734, -8, 96, 13), { seed: 350, fill: colour.stone, corners: true, width: 2.2 });
  for (const x of [748, 786])
    thing(ctx, box(x, -30, 24, 23), { seed: x, fill: colour.rust, strength: 0.8, corners: true });
  ink(
    ctx,
    [
      [582, 86],
      [580, -28],
    ],
    { seed: 352, width: 3 },
  );
  const line = curve([
    [581, -20],
    [660, -2],
    [736, -14],
  ]);
  ink(ctx, line, { seed: 353, width: 1.2 });
  const shirt: Path = [
    [596, -14],
    [612, -20],
    [620, -14],
    [632, -12],
    [640, -4],
    [650, 4],
    [643, 13],
    [634, 8],
    [632, 38],
    [604, 36],
    [606, 5],
    [597, 9],
    [590, -2],
  ];
  thing(ctx, shirt, { seed: 354, fill: colour.sky, strength: 0.7, width: 1.7 });
  for (const [i, x] of [662, 680].entries()) {
    thing(
      ctx,
      [
        [x, -4],
        [x + 11, -4],
        [x + 11, 18],
        [x + 20, 24],
        [x + 17, 32],
        [x + 2, 28],
      ],
      { seed: 356 + i, fill: i ? colour.ochre : colour.rose, strength: 0.75, width: 1.6 },
    );
    ink(
      ctx,
      [
        [x + 1, 2],
        [x + 11, 2],
      ],
      { seed: 359 + i, width: 1.2 },
    );
  }
  thing(
    ctx,
    [
      [704, -8],
      [728, -13],
      [730, 14],
      [706, 17],
    ],
    { seed: 362, fill: colour.plum, strength: 0.6, corners: true, width: 1.6 },
  );
  ink(
    ctx,
    [
      [1058, 84],
      [1058, -16],
    ],
    { seed: 364, width: 2.6 },
  );
  ink(
    ctx,
    [
      [1040, 34],
      [1076, 34],
    ],
    { seed: 365, width: 1.8 },
  );
  write(ctx, 'W', 1024, 28, 11, { seed: 366, width: 1.6 });
  write(ctx, 'E', 1082, 28, 11, { seed: 367, width: 1.6 });
  // Its arrow is an ankylosaur, too.
  thing(
    ctx,
    curve(
      [
        [1028, -24],
        [1036, -38],
        [1056, -44],
        [1074, -36],
        [1080, -24],
        [1056, -20],
      ],
      true,
    ),
    { seed: 368, fill: colour.rust, strength: 0.9, width: 1.9 },
  );
  ink(
    ctx,
    curve([
      [1080, -28],
      [1092, -28],
      [1096, -38],
    ]),
    { seed: 369, width: 2.4 },
  );
  thing(ctx, oval(1096, -42, 5), { seed: 370, fill: colour.rust, width: 1.7 });
  thing(ctx, oval(1022, -26, 10, 7), { seed: 371, fill: colour.rust, strength: 0.9, width: 1.8 });
  for (const x of [1042, 1056, 1068])
    ink(
      ctx,
      [
        [x - 3, -42],
        [x, -51],
        [x + 4, -42],
      ],
      { seed: x, width: 1.5 },
    );
}

/** A mole lives under the house and is reading in bed. */
function burrow(ctx: Context): void {
  thing(
    ctx,
    curve(
      [
        [790, 838],
        [806, 812],
        [860, 802],
        [920, 808],
        [950, 834],
        [920, 858],
        [840, 862],
      ],
      true,
    ),
    { seed: 940, fill: '#ffdf8a', strength: 0.85, width: 2.2 },
  );
  thing(ctx, box(830, 838, 84, 14), { seed: 942, fill: colour.wood, corners: true, width: 1.6 });
  thing(
    ctx,
    curve([
      [850, 838],
      [866, 824],
      [900, 826],
      [912, 838],
    ]),
    { seed: 943, fill: colour.rose, strength: 0.7, width: 1.6 },
  );
  thing(ctx, oval(844, 829, 12, 10), { seed: 944, fill: colour.plum, strength: 1, width: 1.8 });
  thing(ctx, oval(855, 831, 3.4), { seed: 945, fill: colour.rose, strength: 1, width: 1.3 });
  for (const x of [843, 849]) ink(ctx, oval(x, 826, 3), { seed: x + 200, width: 1.1 });
  thing(
    ctx,
    [
      [862, 815],
      [874, 819],
      [886, 814],
      [886, 826],
      [874, 831],
      [862, 827],
    ],
    { seed: 948, fill: colour.teal, strength: 0.4, corners: true, width: 1.4 },
  );
  ink(
    ctx,
    [
      [874, 819],
      [874, 831],
    ],
    { seed: 949, width: 1.2 },
  );
  ink(
    ctx,
    [
      [812, 806],
      [812, 818],
    ],
    { seed: 950, width: 1.2 },
  );
  thing(ctx, oval(812, 822, 4.5), { seed: 951, fill: colour.ochre, strength: 1, width: 1.3 });
}

/** An ankylosaur of the first generation. */
function fossil(ctx: Context, x: number, y: number): void {
  const bone = { width: 1.5, colour: '#5d4a3a' };
  const spine = curve([
    [x, y],
    [x + 40, y - 12],
    [x + 100, y - 14],
    [x + 160, y - 2],
    [x + 205, y - 8],
  ]);
  ink(ctx, spine, { seed: 921, ...bone, width: 2.2 });
  for (let i = 0; i < 8; i++) {
    const s = along(spine, 0.24 + i * 0.066);
    ink(
      ctx,
      curve([
        [s.x, s.y],
        [s.x + 6, s.y + 12],
        [s.x - 1, s.y + 23],
      ]),
      { seed: 922 + i, ...bone },
    );
  }
  thing(ctx, oval(x - 14, y + 3, 18, 13), { seed: 935, fill: colour.cream, width: 1.5 });
  ink(ctx, oval(x - 18, y, 3.4), { seed: 936, ...bone });
  ink(
    ctx,
    [
      [x - 30, y + 8],
      [x - 12, y + 9],
    ],
    { seed: 937, ...bone },
  );
  thing(ctx, oval(x + 216, y - 9, 11, 8), { seed: 938, fill: colour.cream, width: 1.5 });
}

function drawFurniture(ctx: Context): void {
  // Window: the frame; what is outside moves, so it is drawn elsewhere.
  thing(ctx, box(254, 328, 154, 178), {
    seed: 200,
    fill: colour.wood,
    strength: 0.7,
    corners: true,
    width: 2.4,
  });
  thing(ctx, box(266, 340, 130, 150), {
    seed: 201,
    fill: colour.sky,
    strength: 0.75,
    corners: true,
  });
  const roofs = random(12);
  for (let i = 0; i < 7; i++) {
    const [x, h] = [268 + i * 18, 18 + roofs() * 34];
    thing(ctx, box(x, 490 - h, 17, h), {
      seed: 210 + i,
      fill: [colour.plum, colour.rose, colour.ochre][i % 3] ?? colour.plum,
      strength: 0.4,
      corners: true,
      width: 1.2,
    });
    if (i % 2) ink(ctx, box(x + 5, 494 - h, 5, 6), { seed: 220 + i, width: 1 });
  }
  thing(ctx, box(246, 500, 170, 13), { seed: 230, fill: colour.wood, corners: true });

  // The board that shows what the machine is holding.
  for (const x of [772, 926])
    ink(
      ctx,
      [
        [x, 176],
        [x, 214],
      ],
      { seed: x, width: 1.8 },
    );
  thing(ctx, box(716, 212, 252, 66), {
    seed: 240,
    fill: colour.wood,
    strength: 0.75,
    corners: true,
    width: 2.6,
  });
  thing(ctx, box(726, 222, 232, 46), {
    seed: 241,
    fill: '#ece4d0',
    strength: 0.4,
    corners: true,
    width: 1.4,
  });
  for (const [x, y] of [
    [721, 217],
    [963, 217],
    [721, 273],
    [963, 273],
  ] as const) {
    thing(ctx, oval(x, y, 3), { seed: x + y, fill: colour.ochre, width: 1.2 });
  }

  // Rug.
  const rug = oval(596, 690, 268, 48);
  thing(ctx, rug, { seed: 250, fill: colour.rose, strength: 0.62, width: 2 });
  ink(ctx, oval(596, 690, 246, 41), { seed: 251, width: 1.1 });
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2;
    const [x, y] = [596 + Math.cos(a) * 268, 690 + Math.sin(a) * 48];
    ink(
      ctx,
      [
        [x, y],
        [x + Math.cos(a) * 9, y + Math.sin(a) * 6 + 3],
      ],
      { seed: 252 + i, width: 1.1 },
    );
  }

  // Great-grandmother, on the right wall.
  thing(
    ctx,
    [
      [1004, 296],
      [1070, 286],
      [1072, 398],
      [1006, 392],
    ],
    { seed: 255, fill: colour.ochre, strength: 0.8, corners: true, width: 2.4 },
  );
  thing(
    ctx,
    [
      [1012, 306],
      [1062, 298],
      [1064, 388],
      [1014, 383],
    ],
    { seed: 256, fill: colour.sky, strength: 0.5, corners: true, width: 1.5 },
  );
  ink(ctx, oval(1040, 334, 11, 14, Math.PI, Math.PI * 2), { seed: 257, width: 3 });
  thing(
    ctx,
    curve(
      [
        [1020, 366],
        [1026, 344],
        [1042, 336],
        [1056, 346],
        [1059, 368],
        [1040, 372],
      ],
      true,
    ),
    { seed: 258, fill: colour.plum, strength: 0.8, width: 1.8 },
  );
  thing(ctx, oval(1027, 360, 9, 8), { seed: 259, fill: colour.plum, strength: 0.7, width: 1.6 });
  for (const x of [1024, 1031]) ink(ctx, oval(x, 358, 2.8), { seed: x, width: 1.1 });
  ink(
    ctx,
    [
      [1037, 288],
      [1040, 262],
      [1046, 287],
    ],
    { seed: 262, width: 1.2 },
  );

  // The pressure gauge and its pipes.
  tube(
    ctx,
    curve([
      [448, 188],
      [446, 290],
      [448, 372],
    ]),
    6,
    { seed: 263, fill: colour.rust, width: 1.7 },
  );
  tube(
    ctx,
    curve([
      [448, 412],
      [446, 450],
      [470, 484],
    ]),
    6,
    { seed: 264, fill: colour.rust, width: 1.7 },
  );
  for (const y of [240, 340, 432])
    thing(ctx, box(438, y, 19, 8), { seed: y, fill: colour.ochre, corners: true, width: 1.4 });
  thing(ctx, oval(448, 392, 25), { seed: 266, fill: colour.ochre, strength: 0.8, width: 2.3 });
  thing(ctx, oval(448, 392, 18), { seed: 267, width: 1.4 });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.85 + (i * 1.3) / 6);
    ink(
      ctx,
      [
        [448 + Math.cos(a) * 13, 392 + Math.sin(a) * 13],
        [448 + Math.cos(a) * 17, 392 + Math.sin(a) * 17],
      ],
      { seed: 268 + i, width: 1.2 },
    );
  }

  // Somebody else's front door.
  ctx.fillStyle = '#3a2f2a';
  ctx.beginPath();
  for (const [x, y] of [
    ...oval(800, 594, 14, 18, Math.PI, Math.PI * 2),
    [814, 607],
    [786, 607],
  ] as Point[])
    ctx.lineTo(x, y);
  ctx.fill();
  ink(ctx, [[786, 607], ...oval(800, 594, 14, 18, Math.PI, Math.PI * 2), [814, 607]], {
    seed: 276,
    width: 2.2,
  });
  thing(ctx, box(819, 578, 13, 9), { seed: 277, fill: colour.rose, corners: true, width: 1.2 });

  // Shelf on the left wall with the machine's reading.
  shelf(ctx);

  // The bell and its post.
  thing(ctx, box(893, 596, 10, 76), { seed: 270, fill: colour.wood, corners: true });
  thing(ctx, oval(898, 674, 26, 7), { seed: 271, fill: colour.wood });
  ink(
    ctx,
    curve([
      [898, 598],
      [898, 560],
      [912, 546],
      [926, 552],
    ]),
    { seed: 272, width: 3 },
  );

  // A stool with a mug that somebody forgot.
  thing(ctx, oval(1000, 640, 32, 9), { seed: 280, fill: colour.ochre });
  for (const x of [978, 1000, 1022])
    ink(
      ctx,
      [
        [x, 647],
        [x + (x - 1000) * 0.2, 698],
      ],
      { seed: x, width: 2.4 },
    );
  thing(ctx, box(986, 610, 22, 27), { seed: 284, fill: colour.teal, corners: true });
  ink(ctx, oval(1010, 623, 8, 8, -1.4, 1.5), { seed: 285, width: 2 });
}

function shelf(ctx: Context): void {
  const top: Path = [
    [118, 420],
    [212, 404],
    [212, 412],
    [118, 430],
  ];
  const books = [
    [124, 58, colour.rose],
    [138, 66, colour.teal],
    [152, 52, colour.ochre],
    [165, 60, colour.plum],
    [178, 46, colour.moss],
    [190, 54, colour.rust],
  ] as const;
  for (const [i, [x, h, fill]] of books.entries()) {
    const y = 420 - (x - 118) * 0.17;
    thing(
      ctx,
      [
        [x, y - h],
        [x + 11, y - h - 2],
        [x + 11, y - 1],
        [x, y + 1],
      ],
      {
        seed: 290 + i,
        fill,
        strength: 0.75,
        corners: true,
        width: 1.5,
      },
    );
    ink(
      ctx,
      [
        [x + 2, y - h + 10],
        [x + 9, y - h + 9],
      ],
      { seed: 296 + i, width: 1 },
    );
  }
  thing(ctx, top, { seed: 302, fill: colour.wood, corners: true });
}

function drawRails(ctx: Context): void {
  const rail = (
    path: Path,
    seed: number,
    posts: readonly number[],
    floor?: (x: number) => number,
  ): void => {
    for (const [i, share] of posts.entries()) {
      const { x, y } = along(path, share);
      const end = floor?.(x);
      if (end === undefined) {
        ink(
          ctx,
          [
            [x, y],
            [x + 2, 168],
          ],
          { seed: seed + i, width: 1.1 },
        );
        ink(ctx, oval(x, y + 3, 4), { seed: seed + 9 + i, width: 1.6 });
      } else {
        ink(
          ctx,
          [
            [x - 5, y + 4],
            [x - 9, end],
          ],
          { seed: seed + i, width: 2 },
        );
        ink(
          ctx,
          [
            [x + 5, y + 4],
            [x + 9, end],
          ],
          { seed: seed + 9 + i, width: 2 },
        );
      }
    }
    tube(ctx, move(path, 0, 2), 4.5, { seed: seed + 30, fill: colour.ochre, width: 1.8 });
  };
  rail(railIn, 500, [0.24, 0.5, 0.76, 0.97]);
  rail(railOut, 540, [0.06, 0.3, 0.55, 0.8], () => 752);

  // Where the marble comes from and where it goes: the next rooms.
  tube(
    ctx,
    curve([
      [20, 30],
      [24, 120],
      [60, 196],
      [140, 226],
      [226, 238],
    ]),
    27,
    { seed: 560, fill: colour.teal, width: 2.4 },
  );
  thing(ctx, box(218, 204, 15, 68), { seed: 565, fill: colour.ochre, corners: true, width: 2.4 });
  thing(ctx, box(46, 116, 0.1, 0.1), { seed: 566 });
  tube(
    ctx,
    curve([
      [1052, 722],
      [1100, 726],
      [1150, 760],
      [1166, 820],
      [1168, 878],
    ]),
    27,
    { seed: 570, fill: colour.teal, width: 2.4 },
  );
  thing(ctx, box(1044, 688, 15, 68), { seed: 575, fill: colour.ochre, corners: true, width: 2.4 });
}

function drawBody(ctx: Context): void {
  // The legs on the far side, then the spikes along its back, then the near legs.
  for (const x of [530, 676])
    thing(ctx, pill(x, 610, 50, 66, 22), { seed: x, fill: colour.plum, strength: 0.7, shade: 1 });
  const spikes = [
    [442, 512, -2.7],
    [458, 470, -2.45],
    [488, 436, -2.1],
    [690, 434, -1.05],
    [720, 470, -0.7],
    [738, 514, -0.42],
  ] as const;
  for (const [i, [x, y, a]] of spikes.entries()) {
    const shape: Path = rotate(
      [
        [x, y - 17],
        [x + 34, y],
        [x, y + 17],
      ],
      x,
      y,
      a,
    );
    thing(ctx, shape, { seed: 600 + i, fill: colour.ochre, strength: 0.8, corners: true });
  }
  for (const x of [482, 638]) {
    thing(ctx, pill(x, 612, 60, 76, 26), {
      seed: x + 1,
      fill: colour.teal,
      strength: 0.85,
      shade: 0.4,
      width: 2.4,
    });
    for (const dx of [16, 30, 44])
      ink(ctx, oval(x + dx, 684, 6, 6, Math.PI, Math.PI * 2), { seed: x + dx, width: 1.4 });
  }

  thing(ctx, body, { seed: 620, fill: colour.teal, strength: 0.85, width: 3 });
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of body) ctx.lineTo(x, y);
  ctx.clip();
  hatch(
    ctx,
    [
      [640, 400],
      [760, 440],
      [760, 660],
      [600, 660],
      [700, 560],
    ],
    { seed: 621, angle: 1.1, gap: 6, width: 1 },
  );
  hatch(ctx, box(420, 612, 340, 40), { seed: 622, angle: 0.1, gap: 5, width: 0.9 });
  // Armour: three rows of plates that follow the dome.
  const plates = random(31);
  for (const [row, [ry, r, count]] of (
    [
      [132, 13, 11],
      [100, 15, 9],
      [60, 13, 6],
    ] as const
  ).entries()) {
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (1.05 + (0.9 * i) / (count - 1));
      const [x, y] = [600 + Math.cos(a) * (146 - row * 30) * 1.02, 564 + Math.sin(a) * ry];
      if (Math.hypot(x - keyhole[0], y - keyhole[1]) < 72 || y > 588) continue;
      const size = r * (0.8 + plates() * 0.35);
      thing(ctx, oval(x, y, size, size * 0.86, 0, Math.PI * 2, a), {
        seed: 630 + row * 20 + i,
        fill: plates() < 0.3 ? colour.rust : colour.ochre,
        strength: 0.75,
        width: 1.6,
      });
      ink(ctx, oval(x - 2, y - 3, size * 0.5, size * 0.4, 3.4, 4.9), {
        seed: 700 + row * 20 + i,
        width: 1,
      });
    }
  }
  // The belt around it, riveted.
  const belt = curve([
    [430, 606],
    [520, 618],
    [600, 621],
    [680, 618],
    [752, 604],
  ]);
  tube(ctx, belt, 9, { seed: 760, fill: colour.wood, width: 1.8 });
  for (let i = 1; i < 14; i++) {
    const s = along(belt, i / 14);
    ink(ctx, oval(s.x, s.y, 2.2), { seed: 765 + i, width: 1.4 });
  }
  ctx.restore();
  ink(ctx, [...body, corner(body, 0)], { seed: 620, width: 3 });

  // The lock: a round plate with bolts.
  thing(ctx, oval(...keyhole, 60), { seed: 780, fill: colour.stone, strength: 0.8, width: 2.6 });
  hatch(ctx, oval(...keyhole, 58), { seed: 781, angle: 0.9, gap: 9, cover: 0.4, width: 0.9 });
  thing(ctx, oval(...keyhole, 43), { seed: 782, fill: colour.ochre, strength: 0.75, width: 1.8 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const [x, y] = [keyhole[0] + Math.cos(a) * 51.5, keyhole[1] + Math.sin(a) * 51.5];
    thing(ctx, oval(x, y, 4), { seed: 785 + i, fill: colour.stone, width: 1.3 });
    ink(
      ctx,
      [
        [x - 2.4, y - 1],
        [x + 2.4, y + 1],
      ],
      { seed: 796 + i, width: 1 },
    );
  }
}

function drawHead(ctx: Context): void {
  thing(
    ctx,
    [
      [389, 548],
      [404, 504],
      [434, 538],
    ],
    { seed: 800, fill: colour.ochre, strength: 0.8, corners: true, width: 2.2 },
  );
  thing(
    ctx,
    [
      [424, 540],
      [446, 506],
      [462, 548],
    ],
    { seed: 801, fill: colour.ochre, strength: 0.8, corners: true, width: 2.2 },
  );
  const head = pill(341, 530, 137, 106, 50);
  thing(ctx, head, { seed: 810, fill: colour.teal, strength: 0.8, width: 2.8 });
  hatch(ctx, pill(410, 596, 66, 38, 18), { seed: 811, angle: 0.7, gap: 6, width: 0.9 });
  for (const [x, y] of [
    [372, 603],
    [440, 601],
  ] as const) {
    const blush = ctx.createRadialGradient(x, y, 1, x, y, 14);
    blush.addColorStop(0, '#f0a08e');
    blush.addColorStop(0.55, '#eda293cc');
    blush.addColorStop(1, '#eda29300');
    ctx.fillStyle = blush;
    ctx.fillRect(x - 14, y - 14, 28, 28);
  }
  for (const [x, y] of [
    [352, 566],
    [357, 561],
  ] as const)
    ink(ctx, oval(x, y, 1.6), { seed: x, width: 1.6 });
  // Its jaw is hinged, so there is a screw.
  thing(ctx, oval(462, 588, 7), { seed: 815, fill: colour.stone, width: 1.5 });
  ink(
    ctx,
    [
      [458, 591],
      [466, 585],
    ],
    { seed: 816, width: 1.3 },
  );
}

function drawFront(ctx: Context): void {
  // Leaves in the corner nearest to us.
  thing(
    ctx,
    [
      [118, 742],
      [186, 742],
      [176, 806],
      [128, 806],
    ],
    { seed: 850, fill: colour.rust, strength: 0.8, corners: true, width: 2.6 },
  );
  thing(ctx, box(112, 730, 80, 16), { seed: 851, fill: colour.rust, corners: true, width: 2.4 });
  const leaf = (x: number, y: number, length: number, a: number, seed: number): void => {
    const shape = rotate(
      curve(
        [
          [x, y],
          [x + length * 0.3, y - 13],
          [x + length * 0.75, y - 9],
          [x + length, y],
          [x + length * 0.7, y + 10],
          [x + length * 0.3, y + 11],
        ],
        true,
      ),
      x,
      y,
      a,
    );
    thing(ctx, shape, {
      seed,
      fill: seed % 2 ? colour.moss : colour.teal,
      strength: 0.85,
      width: 2,
    });
    const tip = rotate([[x + length * 0.92, y]], x, y, a)[0] ?? [x, y];
    ink(ctx, [[x, y], tip], { seed: seed + 50, width: 1.2 });
  };
  for (const [i, [length, a]] of (
    [
      [74, -2.7],
      [92, -2.2],
      [104, -1.75],
      [98, -1.3],
      [80, -0.85],
      [58, -0.35],
      [54, -3],
    ] as const
  ).entries()) {
    leaf(152, 730, length, a, 860 + i);
  }
}

export const layers = ['shell', 'furniture', 'rails', 'body', 'head', 'front'] as const;
export type Layer = (typeof layers)[number];
export const paint: Readonly<Record<Layer, (ctx: Context) => void>> = {
  shell: drawShell,
  furniture: drawFurniture,
  rails: drawRails,
  body: drawBody,
  head: drawHead,
  front: drawFront,
};
/** How much each layer follows the pointer: what is near moves more. */
export const depth: Readonly<Record<Layer, number>> = {
  shell: 0.15,
  furniture: 0.3,
  rails: 0.75,
  body: 1,
  head: 1.25,
  front: 2.1,
};

// --- What moves -------------------------------------------------------------------------------

const locked = (p: number): number => snap(clamp((p - 0.275) / 0.05)) * (1 - part(p, 0.745, 0.785));

/** Gears turn with the story, and a little on their own. */
export function drawGears(ctx: Context, { p, time, redraw }: Moment): void {
  const turn = p * 16 + time * 0.12;
  const wheels = [
    [868, 420, 58, 16, turn, colour.ochre],
    [953, 480, 37, 10, -turn * 1.6 + 0.24, colour.rose],
    [786, 352, 33, 9, -turn * 1.78 + 0.1, colour.plum],
  ] as const;
  for (const [i, [x, y, r, teeth, a, fill]] of wheels.entries()) {
    const seed = 1000 + i * 40 + redraw;
    thing(ctx, gear(x, y, r, teeth, a), { seed: 1000 + i * 40, fill, strength: 0.75, width: 2.2 });
    ink(ctx, oval(x, y, r * 0.72), { seed: seed + 5, width: 1.3 });
    for (let k = 0; k < 4; k++) {
      const s = a + (k * Math.PI) / 2;
      ink(
        ctx,
        [
          [x + Math.cos(s) * r * 0.22, y + Math.sin(s) * r * 0.22],
          [x + Math.cos(s) * r * 0.7, y + Math.sin(s) * r * 0.7],
        ],
        { seed: seed + 8 + k, width: 3 },
      );
    }
    thing(ctx, oval(x, y, r * 0.2), { seed: 1020 + i, fill: colour.stone, width: 1.8 });
  }
  // The belt that winds the ankylosaur up.
  ink(
    ctx,
    curve([
      [850, 432],
      [800, 486],
      [736, 512],
    ]),
    { seed: 1140 + redraw, width: 2 },
  );
  ink(
    ctx,
    curve([
      [874, 446],
      [826, 508],
      [742, 536],
    ]),
    { seed: 1150 + redraw, width: 2 },
  );
}

/** The text on the board, letter by letter into marks and back. */
export function drawBoard(ctx: Context, text: string, { p, redraw }: Moment): void {
  const shut = part(p, 0.3, 0.46) * (text.length + 2);
  const open = part(p, 0.76, 0.87) * (text.length + 2);
  const size = Math.min(22, 214 / (text.length * advance));
  const left = 842 - (text.length * size * advance) / 2 + size * 0.12;
  for (const [i, letter] of Array.from(text.toUpperCase()).entries()) {
    if (letter === ' ') continue;
    const hidden = shut > i + 1 && open < i + 1;
    const turning = (shut > i && shut < i + 2.4) || (open > 0 && open > i - 1.4 && open < i + 1);
    const key = hidden || turning ? cipher(i, turning ? redraw : 0) : letter;
    glyph(ctx, key, left + i * size * advance, 245 - size / 2, size, {
      seed: 1200 + i * 9 + (turning ? redraw : 0),
      colour: hidden || turning ? '#b2350f' : '#2b2622',
      width: 2.1,
    });
  }
}

/** The cloud outside: it takes the copy, turns it around and is none the wiser. */
export function drawCloud(ctx: Context, { p, time, redraw }: Moment): void {
  const come = part(p, 0.36, 0.46) * (1 - part(p, 0.9, 0.98));
  ctx.save();
  ctx.beginPath();
  ctx.rect(267, 341, 128, 148);
  ctx.clip();
  const [x, y] = [240 + come * 92 + Math.sin(time * 0.7) * 3, 424 + Math.sin(time * 1.1) * 4];
  thing(
    ctx,
    curve(
      [
        [x - 46, y + 20],
        [x - 58, y],
        [x - 38, y - 20],
        [x - 14, y - 34],
        [x + 14, y - 28],
        [x + 34, y - 18],
        [x + 50, y + 2],
        [x + 40, y + 20],
        [x, y + 25],
      ],
      true,
    ),
    { seed: 1300, fill: '#c4d3e3', strength: 0.5, width: 2.2 },
  );
  const look = Math.sin(time * 1.4) * 2;
  for (const dx of [-12, 14]) {
    ink(ctx, oval(x + dx, y - 4, 9), { seed: 1310 + dx + redraw, width: 1.7 });
    ink(ctx, oval(x + dx + look, y - 2, 2), { seed: 1330 + dx, width: 3 });
  }
  ink(
    ctx,
    [
      [x - 3, y - 5],
      [x + 5, y - 5],
    ],
    { seed: 1340, width: 1.6 },
  );
  ink(
    ctx,
    curve([
      [x - 5, y + 13],
      [x + 1, y + 10],
      [x + 8, y + 13],
    ]),
    { seed: 1341 + redraw, width: 1.8 },
  );
  ctx.restore();
  const wonder = part(p, 0.5, 0.54) * (1 - part(p, 0.74, 0.78));
  if (wonder > 0.02) {
    for (const [i, [qx, qy, size]] of (
      [
        [352, 352, 20],
        [376, 368, 14],
      ] as const
    ).entries()) {
      ctx.save();
      ctx.globalAlpha = wonder;
      glyph(ctx, '?', qx, qy + Math.sin(time * 2 + i) * 3, size, {
        seed: 1350 + i + redraw,
        width: 2.2,
      });
      ctx.restore();
    }
  }
}

const tape = curve([
  [366, 612],
  [330, 640],
  [276, 646],
  [240, 606],
  [250, 548],
  [292, 516],
  [318, 470],
]);

/** The copy it hands over: a paper tape full of marks. */
export function drawTape(ctx: Context, { p, redraw }: Moment): void {
  const out = part(p, 0.4, 0.56);
  if (out < 0.01) return;
  const count = Math.round(tape.length * out);
  const path = tape.slice(0, Math.max(2, count));
  tube(ctx, path, 9, { seed: 1400, width: 1.5 });
  ctx.save();
  const marks = Math.floor(out * 19);
  for (let i = 0; i < marks; i++) {
    const s = along(path, (i + 0.6) / 19 / out);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle + Math.PI);
    glyph(ctx, cipher(i + 40, 0), -3.5, -5, 10, {
      seed: 1420 + i + redraw,
      colour: '#b2350f',
      width: 1.3,
    });
    ctx.restore();
  }
  ctx.restore();
}

/** The shackle: the marble falls in between its legs, then it snaps shut. */
export function drawShackle(ctx: Context, moment: Moment): void {
  const lift = -44 * (1 - locked(moment.p));
  const arch: Path = [
    [508, 480],
    [508, 342],
    ...oval(589, 342, 81, 81, Math.PI, Math.PI * 2),
    [670, 342],
    [670, 480],
  ];
  tube(ctx, move(arch, 0, lift), 14, { seed: 1500, fill: colour.stone, width: 2.6 });
  for (const x of [508, 670]) {
    for (const y of [372, 382])
      ink(
        ctx,
        [
          [x - 13, y + lift],
          [x + 13, y + lift + 2],
        ],
        { seed: x + y, width: 1.2 },
      );
  }
}

export function drawMarble(ctx: Context, { p, redraw }: Moment): void {
  const { x, y, rolled, locked: safe } = marbleAt(p);
  const ball = oval(x, y, marble);
  thing(ctx, ball, { seed: 1600, fill: safe ? colour.moss : '#f0673f', strength: 1, width: 2.4 });
  // A line on it, so it can be seen to roll.
  ink(
    ctx,
    curve([
      [x + Math.cos(rolled) * 13, y + Math.sin(rolled) * 13],
      [x + Math.cos(rolled + 1.5) * 5, y + Math.sin(rolled + 1.5) * 5],
      [x - Math.cos(rolled) * 13, y - Math.sin(rolled) * 13],
    ]),
    { seed: 1610 + redraw, width: 1.6 },
  );
  ink(ctx, oval(x - 4, y - 5, 5, 4, 3.3, 4.7), { seed: 1612, width: 1.8, colour: '#fffaf0' });
}

/** The tail, with its club; it rings the bell when the lock opens. */
export function drawTail(ctx: Context, { p, time, redraw, poked }: Moment): void {
  const ring = p > 0.77 ? Math.sin((p - 0.77) * 150) * Math.exp(-(p - 0.77) * 34) * 0.62 : 0;
  const wag = Math.sin(time * 1.3) * 0.035 + Math.sin(poked * 15) * Math.exp(-poked * 2.2) * 0.3;
  const a = Math.max(-0.7, Math.min(0.58, ring + wag));
  const from: Point = [722, 602];
  const path = curve([from, [776, 612], [806, 578], [805, 522]]).map((q, i, all) => {
    const share = i / all.length;
    return rotate([q], from[0], from[1], a * (0.3 + share * 0.7))[0] ?? q;
  });
  tube(ctx, path, 13, { seed: 1700, fill: colour.teal, width: 2.4 });
  for (let i = 2; i < 9; i++) {
    const s = along(path, i / 10);
    ink(
      ctx,
      rotate(
        [
          [s.x, s.y - 12],
          [s.x, s.y + 12],
        ],
        s.x,
        s.y,
        s.angle,
      ),
      { seed: 1710 + i, width: 1.3 },
    );
  }
  const tip = path.at(-1) ?? from;
  for (const dx of [-15, 15])
    thing(ctx, oval(tip[0] + dx, tip[1] - 8, 20, 17), {
      seed: 1720 + dx,
      fill: colour.rust,
      strength: 0.8,
      width: 2.2,
    });
  thing(ctx, oval(tip[0], tip[1] - 12, 21, 19), {
    seed: 1723,
    fill: colour.ochre,
    strength: 0.85,
    width: 2.4,
  });
  ink(ctx, oval(tip[0] - 5, tip[1] - 18, 8, 6, 3.3, 4.8), { seed: 1724, width: 1.2 });

  // The bell itself.
  const rung = p > 0.775 && p < 0.9 ? Math.sin((p - 0.775) * 260) * Math.exp(-(p - 0.775) * 30) : 0;
  const bell = rotate(
    [
      [914, 598],
      [918, 574],
      [926, 562],
      [934, 574],
      [938, 598],
    ],
    926,
    554,
    rung * 0.7,
  );
  thing(ctx, bell, { seed: 1730, fill: colour.ochre, strength: 1, width: 2.2 });
  if (Math.abs(rung) > 0.12) {
    for (let i = 0; i < 5; i++) {
      const s = -0.9 + i * 0.45;
      ink(
        ctx,
        [
          [926 + Math.cos(s) * 28, 582 + Math.sin(s) * 28],
          [926 + Math.cos(s) * 44, 582 + Math.sin(s) * 44],
        ],
        { seed: 1740 + i + redraw, width: 2 },
      );
    }
  }
}

/** The lid on its back, the keyhole and the light of the lock. */
export function drawLock(ctx: Context, { p, redraw }: Moment): void {
  const lid = 1 - part(p, 0.255, 0.285);
  const [x, y] = hatchAt;
  for (const side of [-1, 1]) {
    const hinge: Point = [x + side * 30, y + 1];
    const shape: Path = [hinge, [x, y - 3], [x, y + 5], [hinge[0], y + 9]];
    thing(ctx, rotate(shape, hinge[0], hinge[1], side * lid * 2), {
      seed: 1800 + side,
      fill: colour.rust,
      strength: 0.8,
      corners: true,
      width: 1.9,
    });
  }
  const turned = part(p, 0.69, 0.745) * (Math.PI / 2);
  const [kx, ky] = keyhole;
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(turned);
  thing(ctx, oval(0, 0, 25), { seed: 1810, fill: colour.stone, strength: 0.7, width: 1.8 });
  const hole: Path = [...oval(0, -5, 8, 8, 2.2, 7.2), [7, 15], [-7, 15]];
  ctx.fillStyle = '#2b2622';
  ctx.beginPath();
  for (const [hx, hy] of hole) ctx.lineTo(hx, hy);
  ctx.fill();
  ctx.restore();
  // Little arcs: something is happening in there.
  const busy = part(p, 0.3, 0.33) * (1 - part(p, 0.42, 0.47));
  if (busy > 0.05) {
    for (let i = 0; i < 3; i++) {
      const a = redraw * 0.9 + i * 2.1;
      ink(ctx, oval(kx, ky, 34, 34, a, a + 0.9), { seed: 1820 + i + redraw, width: 2.4 * busy });
    }
  }
}

/** The passphrase, as a key on a string. */
export function drawKey(ctx: Context, { p, time, redraw }: Moment): void {
  const down = part(p, 0.55, 0.65);
  const into = part(p, 0.65, 0.69);
  const turned = part(p, 0.69, 0.745);
  const gone = part(p, 0.86, 0.95);
  const swing = Math.sin(time * 1.2) * 0.05 * (1 - down);
  const angle = 0.55 * down + (Math.PI / 2 + swing) * (1 - down);
  const lined = down * (1 - gone);
  // Where the tip is: hanging near the ceiling, then in line with the lock, then in it.
  const near = 62 * (1 - into);
  const target: Point = [keyhole[0] + Math.cos(0.55) * near, keyhole[1] + Math.sin(0.55) * near];
  const rest: Point = [704, 398];
  const tip = mix(rest, target, lined);
  const lean = 0.55 * lined + (-Math.PI / 2 + swing) * (1 - lined);
  const direction = lined > 0.02 ? lean : angle - Math.PI;
  const length = 112;
  const hidden = into * (1 - gone) * 26;
  const [ux, uy] = [Math.cos(direction), Math.sin(direction)];
  const bow: Point = [tip[0] + ux * length, tip[1] + uy * length];
  ink(
    ctx,
    curve([
      [704, 170],
      [mix([704, 170], bow, 0.55)[0] + lined * 12, mix([704, 170], bow, 0.55)[1]],
      [bow[0] + ux * 14, bow[1] + uy * 14],
    ]),
    { seed: 1900 + redraw, width: 1.4 },
  );
  thing(ctx, oval(704, 172, 11), { seed: 1905, fill: colour.stone, width: 1.8 });
  ctx.save();
  ctx.translate(tip[0], tip[1]);
  ctx.rotate(direction);
  const flat = 1 - turned * (1 - gone) * 0.55;
  if (into < 0.5 || gone > 0.3) {
    thing(
      ctx,
      [
        [0, 0],
        [8, 0],
        [8, 20 * flat],
        [0, 20 * flat],
      ],
      { seed: 1910, fill: colour.ochre, strength: 1, corners: true },
    );
    thing(
      ctx,
      [
        [14, 0],
        [22, 0],
        [22, 15 * flat],
        [14, 15 * flat],
      ],
      { seed: 1911, fill: colour.ochre, strength: 1, corners: true },
    );
  }
  thing(ctx, box(hidden, -5, length - 18 - hidden, 10), {
    seed: 1912,
    fill: colour.ochre,
    strength: 1,
    corners: true,
    width: 2.2,
  });
  thing(ctx, oval(length, 0, 24, 24 * flat), {
    seed: 1913,
    fill: colour.ochre,
    strength: 1,
    width: 2.4,
  });
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.restore();
  ink(ctx, oval(length, 0, 13, 13 * flat), { seed: 1914, width: 2 });
  ctx.fillStyle = paperColour;
  ctx.beginPath();
  for (const [x, y] of oval(length, 0, 11.5, 11.5 * flat)) ctx.lineTo(x, y);
  ctx.fill();
  ctx.restore();
}

/** Asleep over its treasure while it is locked, awake otherwise; it winks when poked. */
export function drawFace(ctx: Context, { p, time, redraw, poked }: Moment): void {
  const asleep = locked(p) > 0.5;
  const blink = time % 4.3 < 0.14;
  const wink = poked < 0.9;
  for (const [i, x] of [385, 425].entries()) {
    const shut = asleep || blink || (wink && i === 1);
    if (shut) {
      ink(
        ctx,
        curve([
          [x - 11, 583],
          [x, 574],
          [x + 11, 583],
        ]),
        { seed: 1950 + i + redraw, width: 3 },
      );
    } else {
      thing(ctx, oval(x, 578, 10.5, 12), { seed: 1955 + i, width: 2.2 });
      const m = marbleAt(p);
      const a = Math.atan2(m.y - 578, m.x - x);
      ink(ctx, oval(x + Math.cos(a) * 4.5, 578 + Math.sin(a) * 5, 2.6), {
        seed: 1960 + i,
        width: 5,
      });
    }
  }
  const smile = wink ? 11 : asleep ? 4 : 7;
  ink(
    ctx,
    curve([
      [388, 607],
      [404, 607 + smile],
      [421, 606],
    ]),
    { seed: 1970 + redraw, width: 2.6 },
  );
  if (asleep) {
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.32 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
      glyph(ctx, 'Z', 440 + t * 26 + Math.sin(t * 6 + i) * 5, 512 - t * 78, 9 + t * 11, {
        seed: 1980 + i + redraw,
        width: 1.9,
      });
      ctx.restore();
    }
  }
}

/** The needle, the mouse that comes to see who rang, and the robot with the broom. */
export function drawHousehold(ctx: Context, { p, time, redraw }: Moment): void {
  const a = Math.PI * (0.9 + 1.2 * clamp(locked(p) + Math.sin(time * 9) * 0.015));
  ink(
    ctx,
    [
      [448 - Math.cos(a) * 4, 392 - Math.sin(a) * 4],
      [448 + Math.cos(a) * 15, 392 + Math.sin(a) * 15],
    ],
    { seed: 2300 + redraw, width: 2.6, colour: '#b2350f' },
  );

  const peek = part(p, 0.775, 0.79) * (1 - part(p, 0.88, 0.92));
  if (peek > 0.02) {
    const x = 800 - peek * 15;
    thing(ctx, oval(x + 5, 592, 5.5), { seed: 2310, fill: colour.rose, width: 1.4 });
    thing(
      ctx,
      [
        [x - 13, 602],
        [x + 1, 592],
        [x + 12, 596],
        [x + 13, 607],
        [x - 4, 607],
      ],
      { seed: 2311, fill: colour.stone, strength: 0.9, width: 1.6 },
    );
    ink(ctx, oval(x - 2, 598, 1), { seed: 2312, width: 2 });
    ink(
      ctx,
      [
        [x - 11, 604],
        [x - 19, 602],
      ],
      { seed: 2313 + redraw, width: 0.9 },
    );
  }

  const sweep = Math.sin(time * 2.4);
  const [x, y] = [262 + Math.sin(time * 0.35) * 16, 700];
  ink(
    ctx,
    [
      [x + 14, y - 14],
      [x + 40 + sweep * 7, y + 30],
    ],
    { seed: 2320, width: 3, colour: '#8a6338' },
  );
  thing(
    ctx,
    rotate(
      [
        [x + 32, y + 26],
        [x + 48, y + 26],
        [x + 56, y + 46],
        [x + 26, y + 46],
      ],
      x + 40,
      y + 26,
      -sweep * 0.25,
    ).map(([bx, by]): Point => [bx + sweep * 7, by]),
    { seed: 2321, fill: colour.ochre, strength: 0.9, corners: true, width: 1.7 },
  );
  for (const dx of [-11, 11])
    thing(ctx, oval(x + dx, y + 38, 9), {
      seed: 2325 + dx,
      fill: colour.stone,
      strength: 0.9,
      width: 2,
    });
  thing(ctx, box(x - 19, y - 8, 38, 40), {
    seed: 2330,
    fill: colour.rose,
    strength: 0.8,
    corners: true,
    width: 2.2,
  });
  thing(ctx, box(x - 10, y + 2, 20, 12), {
    seed: 2331,
    fill: colour.cream,
    corners: true,
    width: 1.3,
  });
  thing(ctx, box(x - 15, y - 34, 30, 23), {
    seed: 2332,
    fill: colour.stone,
    strength: 0.7,
    corners: true,
    width: 2,
  });
  ink(
    ctx,
    [
      [x, y - 34],
      [x + sweep * 2, y - 46],
    ],
    { seed: 2333, width: 1.6 },
  );
  thing(ctx, oval(x + sweep * 2, y - 49, 3.5), {
    seed: 2334,
    fill: colour.rust,
    strength: 1,
    width: 1.4,
  });
  for (const dx of [-6, 6]) ink(ctx, oval(x + dx, y - 24, 2), { seed: 2335 + dx, width: 2.6 });
  ink(
    ctx,
    [
      [x - 5, y - 16],
      [x + 5, y - 16],
    ],
    { seed: 2340 + redraw, width: 1.4 },
  );
  ink(
    ctx,
    curve([
      [x + 18, y + 2],
      [x + 27, y],
      [x + 24 + sweep * 2, y - 2],
    ]),
    { seed: 2341, width: 2.6 },
  );
}

/** Steam from the mug, smoke, and a bird on the roof that minds its own business. */
export function drawSmallLife(ctx: Context, { time, redraw }: Moment): void {
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.13 + i / 4) % 1;
    const r = 6 + t * 15;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 1.6) * Math.min(1, t * 8);
    ink(ctx, oval(798 + Math.sin(t * 5 + i) * 7 + t * 30, -34 - t * 56, r, r * 0.8, i, i + 5.2), {
      seed: 2030 + i,
      width: 1.8,
    });
    ctx.restore();
  }
  for (let i = 0; i < 2; i++) {
    const x = 993 + i * 9;
    ink(
      ctx,
      curve(
        [0, 1, 2, 3, 4].map((k): Point => [
          x + Math.sin(time * 1.6 + k * 1.3 + i) * 3.5,
          604 - k * 8,
        ]),
      ),
      { seed: 2000 + i, width: 1.4 },
    );
  }
  const hop = Math.max(0, Math.sin(time * 0.9)) ** 14 * 9;
  const [x, y] = [930, 54 - hop];
  ink(
    ctx,
    [
      [x - 3, y + 10],
      [x - 3, y + 17],
    ],
    { seed: 2010, width: 1.6 },
  );
  ink(
    ctx,
    [
      [x + 4, y + 10],
      [x + 4, y + 17],
    ],
    { seed: 2011, width: 1.6 },
  );
  thing(
    ctx,
    curve(
      [
        [x - 20, y - 2],
        [x - 8, y - 9],
        [x + 8, y - 14],
        [x + 16, y - 8],
        [x + 13, y + 4],
        [x, y + 11],
        [x - 12, y + 6],
      ],
      true,
    ),
    { seed: 2012, fill: colour.rose, strength: 0.9, width: 2 },
  );
  thing(
    ctx,
    [
      [x + 15, y - 9],
      [x + 25, y - 6],
      [x + 15, y - 3],
    ],
    { seed: 2013, fill: colour.ochre, corners: true, width: 1.6 },
  );
  ink(ctx, oval(x + 9, y - 7, 1.2), { seed: 2014, width: 2.4 });
  ink(
    ctx,
    curve([
      [x - 9, y - 2],
      [x - 1, y + 4],
      [x + 6, y - 1],
    ]),
    { seed: 2015 + redraw, width: 1.4 },
  );
}

/** The lamp over the workshop; a click turns it off and on. */
export const lamp: Point = [452, 232];
export function drawLamp(ctx: Context, { time }: Moment): void {
  const sway = Math.sin(time * 0.8) * 0.03;
  const [x, y] = lamp;
  const turn = (path: Path): Point[] => rotate(path, x, 128, sway);
  ink(
    ctx,
    turn([
      [x, 128],
      [x, y - 28],
    ]),
    { seed: 2100, width: 1.8 },
  );
  thing(ctx, turn(oval(x, y + 2, 11)), { seed: 2101, fill: '#ffd76a', strength: 1, width: 1.6 });
  thing(
    ctx,
    turn([
      [x - 9, y - 30],
      [x + 9, y - 30],
      [x + 34, y],
      [x - 34, y],
    ]),
    { seed: 2102, fill: colour.rose, strength: 0.9, corners: true, width: 2.4 },
  );
}

/** The name on the roof. */
export function drawSign(ctx: Context, name: string): void {
  const size = 26;
  const width = name.length * size * advance + 22;
  for (const x of [250, 250 + width - 40])
    ink(
      ctx,
      [
        [x + 20, 44],
        [x + 20, 84],
      ],
      { seed: x, width: 3 },
    );
  thing(ctx, box(250, 14, width, 48), {
    seed: 2200,
    fill: colour.ochre,
    strength: 0.75,
    corners: true,
    width: 2.6,
  });
  write(ctx, name, 264, 25, size, { seed: 2210, width: 3 });
}

export const ankylosaur: Path = [...body, ...oval(410, 583, 70, 54)];
export { edges };
