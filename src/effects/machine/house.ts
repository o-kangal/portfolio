// The whole machine, in rough: six parts of one crooked house, and the engineers whose work sets
// the next part going. Coal makes fire, fire makes pressure, a valve sends steam to the piston,
// the piston turns the wheels, the wheels drive the press, and what it prints flies away.
import { hire, put, type Engineer } from './engineers';
import {
  along,
  box,
  curve,
  gear,
  nib,
  oval,
  random,
  rotate,
  type Context,
  type Path,
  type Point,
} from './ink';
import { beam, cog, dial, ladder, pane, pipe, sign, wheel } from './parts';
import {
  black,
  bricks,
  dot,
  hair,
  outline,
  planks,
  plating,
  shade,
  shingles,
  sketch,
  solid,
  tint,
  trace,
  within,
  closed,
  leaning,
  type Sheet,
} from './pen';
import { board } from './boards';
import { drawCloud } from './sign';
import { drawNameSign, signBox } from './signs';
import { officeBack, officeFront } from './corner-office';
import {
  moreInside,
  moreMoving,
  moreOfficeMoving,
  moreOutside,
  morePlumb,
  morePlumbMoving,
} from './details';
import { paintChief } from './portrait';
import { lens } from './works';
import { alpha, busyInOffice, drawGuest, drawRoll, drawSwitch, plate, talking } from './office';
import { peekingCat, putCat, type CatPose } from './cat';
import { drawDoor, isRound } from './doors';
import { write } from './letters';
import { between, block, clamp, page, quad, rod, round, soft, stroke, visit } from './live';
import {
  barrel,
  broom,
  buckets,
  chart,
  coffeeCorner,
  firstAid,
  fuses,
  hooks,
  jars,
  plan,
  timber,
  toolboard,
} from './props';
import type { Moment, Part, Scene } from './scene';

/** How each room has settled over the years: where it hangs, how far it leans and has slid. */
interface Frame {
  x: number;
  y: number;
  a: number;
  dx?: number;
  dy?: number;
}
const frames: Readonly<Record<string, Frame>> = {
  skills: { x: 570, y: 926, a: -0.006 },
  education: { x: 868, y: 930, a: 0.034, dx: 4 },
  projects: { x: 790, y: 700, a: -0.021 },
  experience: { x: 350, y: 704, a: 0.052 },
  articles: { x: 806, y: 397, a: 0.046, dx: 42, dy: -20 },
  contact: { x: 608, y: 404, a: -0.05 },
  about: { x: 772, y: 341, a: 0.034 },
};
export function settle(ctx: Context, id: string): void {
  const f = frames[id];
  if (!f) return;
  ctx.translate(f.x + (f.dx ?? 0), f.y + (f.dy ?? 0));
  ctx.rotate(f.a);
  ctx.translate(-f.x, -f.y);
}
/** Where a point of a room is in the whole drawing. */
function spot(id: string, x: number, y: number): Point {
  const f = frames[id];
  if (!f) return [x, y];
  const [px, py] = [x - f.x, y - f.y];
  return [
    f.x + (f.dx ?? 0) + px * Math.cos(f.a) - py * Math.sin(f.a),
    f.y + (f.dy ?? 0) + px * Math.sin(f.a) + py * Math.cos(f.a),
  ];
}
function opening(id: string, x: number, y: number, w: number, h: number): Part['gate'] {
  const [cx, cy] = spot(id, x + w / 2, y + h / 2);
  return { x, y, w, h, cx, cy };
}
/** Draws a room's still things where the room has settled. */
export function inRoom(s: Sheet, id: string, draw: () => void): void {
  const pens = s.fine ? [s.ink, s.water, s.fine] : [s.ink, s.water];
  for (const ctx of pens) {
    ctx.save();
    settle(ctx, id);
  }
  draw();
  for (const ctx of pens) ctx.restore();
}

interface Room {
  top: Path;
  right: Path;
  bottom: Path;
  left: Path;
  wall: Path;
}
type Give = readonly [number, number];
/** A room whose sides have given way: each pair says how far, at a third and at two thirds. */
function room(corners: Path, top: Give, right: Give, bottom: Give, left: Give): Room {
  const at = (i: number): Point => corners[i] ?? [0, 0];
  const side = (a: Point, b: Point, give: Give, down: boolean): Point[] => {
    const p = (t: number, g: number): Point => [
      a[0] + (b[0] - a[0]) * t + (down ? g : 0),
      a[1] + (b[1] - a[1]) * t + (down ? 0 : g),
    ];
    return curve([a, p(0.33, give[0]), p(0.67, give[1]), b]);
  };
  const [a, b, c, d] = [at(0), at(1), at(2), at(3)];
  const sides = {
    top: side(a, b, top, false),
    right: side(b, c, right, true),
    bottom: side(d, c, bottom, false),
    left: side(a, d, left, true),
  };
  return {
    ...sides,
    wall: [
      ...sides.top,
      ...sides.right,
      ...[...sides.bottom].reverse(),
      ...[...sides.left].reverse(),
    ],
  };
}
const rooms = {
  skills: room(
    quad([312, 712], [826, 701], [842, 926], [296, 931]),
    [-15, -15],
    [30, 28],
    [5, 4],
    [-30, -28],
  ),
  education: room(
    quad([872, 730], [1250, 720], [1264, 925], [868, 930]),
    [8, 3],
    [12, 9],
    [4, 3],
    [-5, -3],
  ),
  projects: room(
    quad([440, 404], [1140, 390], [1152, 690], [430, 701]),
    [9, 13],
    [20, 14],
    [7, 8],
    [-17, -9],
  ),
  experience: room(
    quad([260, 264], [398, 256], [430, 698], [280, 704]),
    [-3, -3],
    [17, -13],
    [2, 2],
    [14, -15],
  ),
  articles: room(
    quad([802, 206], [1236, 190], [1252, 384], [806, 397]),
    [10, 17],
    [16, 24],
    [9, 16],
    [8, 5],
  ),
  contact: room(
    quad([514, 152], [700, 143], [704, 397], [510, 404]),
    [-3, -3],
    [-11, -14],
    [2, 2],
    [10, 14],
  ),
  about: room(
    quad([708, 232], [838, 227], [842, 338], [704, 341]),
    [-5, -5],
    [10, 8],
    [3, 3],
    [-9, -7],
  ),
} as const;

const parts: readonly Part[] = [
  {
    id: 'contact',
    x: 474,
    y: 36,
    w: 226,
    h: 366,
    gate: opening('contact', 538, 318, 88, 74),
  },
  {
    id: 'about',
    stay: true,
    x: 702,
    y: 176,
    w: 142,
    h: 168,
    gate: opening('about', 722, 240, 108, 70),
  },
  {
    id: 'articles',
    x: 846,
    y: 120,
    w: 470,
    h: 268,
    gate: opening('articles', 1098, 312, 86, 70),
  },
  {
    id: 'experience',
    x: 235,
    y: 205,
    w: 208,
    h: 497,
    gate: opening('experience', 288, 622, 74, 70),
  },
  {
    id: 'projects',
    x: 425,
    y: 392,
    w: 742,
    h: 310,
    gate: opening('projects', 866, 506, 104, 80),
  },
  {
    id: 'skills',
    x: 150,
    y: 702,
    w: 712,
    h: 235,
    gate: opening('skills', 568, 838, 78, 78),
  },
  {
    id: 'education',
    x: 862,
    y: 702,
    w: 430,
    h: 245,
    gate: opening('education', 1124, 752, 78, 66),
  },
];

/** Where things in the office are, in the whole drawing: for the page's own link, and the bubble. */
export const officeSpots = {
  lever: {
    from: spot('about', plate.x, plate.y),
    to: spot('about', plate.x + plate.w, plate.y + plate.h),
  },
  mouth: spot('about', 771, 288),
  middle: spot('about', 750, 277),
} as const;

const steamPipe = curve([
  [700, 752],
  [702, 728],
  [722, 704],
  [724, 690],
]);
const wheels = [
  [552, 540, 92, 26, 1, 0],
  [672, 474, 46, 13, -2, 0.13],
  [770, 540, 70, 20, 1.3, 0.05],
] as const;
const floors = [345, 452, 566, 690] as const;

// --- Behind what moves ------------------------------------------------------------------------

function drawBack(s: Sheet): void {
  // The long chimney climbs up between the rooms; the lift tower leans on it.
  pipe(
    s,
    [
      [424, 760],
      [416, 690],
      [452, 560],
      [428, 420],
      [462, 300],
      [446, 216],
      [462, 150],
    ],
    15,
    10,
    tint.rust,
  );
  solid(s, quad([440, 152], [485, 149], [478, 133], [446, 136]), {
    seed: 14,
    width: 1.1,
    colour: tint.slate,
  });
  const walls = {
    skills: () => {
      solid(s, rooms.skills.wall, {
        seed: 20,
        colour: tint.rust,
        strength: 0.42,
        width: 0.7,
        round: true,
      });
      bricks(s, rooms.skills.wall, 21, 8);
      backSkills(s);
    },
    education: () => {
      solid(s, rooms.education.wall, {
        seed: 24,
        colour: tint.moss,
        strength: 0.4,
        width: 0.7,
        round: true,
      });
      backEducation(s);
    },
    projects: () => {
      solid(s, rooms.projects.wall, {
        seed: 28,
        colour: tint.bone,
        strength: 0.7,
        width: 0.7,
        round: true,
      });
      planks(s, rooms.projects.wall, 29, 26);
      backProjects(s);
    },
    experience: () => {
      solid(s, rooms.experience.wall, {
        seed: 32,
        colour: tint.earth,
        strength: 0.42,
        width: 0.7,
        round: true,
      });
      backExperience(s);
    },
    articles: () => {
      solid(s, rooms.articles.wall, {
        seed: 36,
        colour: tint.slate,
        strength: 0.42,
        width: 0.7,
        round: true,
      });
      planks(s, rooms.articles.wall, 37, 24, true);
      backArticles(s);
    },
    contact: () => {
      solid(s, rooms.contact.wall, {
        seed: 40,
        colour: tint.plum,
        strength: 0.36,
        width: 0.7,
        round: true,
      });
      backContact(s);
    },
    about: () => {
      backAbout(s);
    },
  };
  for (const [i, id] of (
    ['skills', 'education', 'projects', 'experience', 'articles', 'contact', 'about'] as const
  ).entries()) {
    inRoom(s, id, () => {
      walls[id]();
      moreInside(s, id);
      // One light, from the upper left: every room is dark right under its ceiling.
      const line = rooms[id].top;
      shade(s, [...line, ...line.map(([x, y]): Point => [x, y + 17]).reverse()], 50 + i, {
        angle: 0.6,
        gap: 3.4,
        width: 0.45,
        shadow: true,
      });
    });
    morePlumb(s, id);
  }
  for (const [i, part] of parts.entries()) {
    if (part.id === 'about') continue;
    inRoom(s, part.id, () => {
      doorway(s, part, 1300 + i * 20);
    });
  }
}

/** The frame a door sits in, and the ledge its keeper stands on. */
function doorway(s: Sheet, part: Part, seed: number): void {
  const { x, y, w, h } = part.gate;
  timber(
    s,
    curve([
      [x - 8, y + h + 4],
      [x + w * 0.5, y + h + 5.4],
      [x + w + 46, y + h + 3.4],
    ]),
    3.4,
    seed,
    tint.earth,
  );
  for (const dx of [2, w + 34])
    sketch(
      s.ink,
      [
        [x + dx, y + h + 7],
        [x + dx - 9, y + h + 19],
        [x + dx - 9, y + h + 7],
      ],
      seed + 4 + dx,
      1,
    );
  if (isRound(part.id)) {
    solid(s, oval(x + w / 2, y + h / 2, w / 2 + 4, h / 2 + 4), {
      seed: seed + 6,
      width: 1.4,
      round: true,
      colour: tint.brass,
    });
    for (let i = 0; i < 16; i++)
      dot(
        s.ink,
        x + w / 2 + Math.cos(i * 0.3927) * (w / 2 + 1),
        y + h / 2 + Math.sin(i * 0.3927) * (h / 2 + 1),
        1.1,
      );
    return;
  }
  timber(
    s,
    curve([
      [x - 3, y - 3],
      [x - 4, y + h / 2],
      [x - 2.6, y + h + 2],
    ]),
    3,
    seed + 7,
    tint.earth,
  );
  timber(
    s,
    curve([
      [x + w + 3, y - 3],
      [x + w + 4.4, y + h / 2],
      [x + w + 3, y + h + 2],
    ]),
    3,
    seed + 8,
    tint.earth,
  );
  timber(
    s,
    curve([
      [x - 8, y - 4],
      [x + w / 2, y - 5.4],
      [x + w + 8, y - 3.4],
    ]),
    3.6,
    seed + 9,
    tint.earth,
  );
  if (part.id === 'projects') {
    // The rail the barn doors hang from.
    sketch(
      s.ink,
      [
        [x - 34, y - 10],
        [x + w + 34, y - 9],
      ],
      seed + 10,
      2,
    );
    for (const dx of [-24, 20, w - 20, w + 24]) dot(s.ink, x + dx, y - 9.6, 2.2);
  }
}

function backAbout(s: Sheet): void {
  solid(s, rooms.about.wall, {
    seed: 1500,
    colour: tint.brass,
    strength: 0.42,
    width: 0.8,
    round: true,
  });
  officeBack(s);
}

function backSkills(s: Sheet): void {
  const shape: Point[] = [
    [448, 742],
    [712, 738],
    ...oval(712, 822, 34, 84, -Math.PI / 2, Math.PI / 2),
    [448, 906],
    ...oval(448, 824, 36, 82, Math.PI / 2, Math.PI * 1.5),
  ];
  solid(s, shape, { seed: 100, width: 1.4, round: true, colour: tint.rust, strength: 1.1 });
  within(s, shape, () => {
    plating(s, box(412, 736, 336, 172), 101, 62);
    shade(s, quad([410, 872], [750, 872], [750, 908], [410, 908]), 104, {
      angle: 0.1,
      gap: 3,
      width: 0.5,
      shadow: true,
    });
  });
  for (const [i, x] of [536, 690].entries()) {
    const band = curve([
      [x, 740],
      [x - 6, 782],
      [x - 7, 824],
      [x - 6, 866],
      [x, 907],
    ]);
    solid(s, [...band, ...band.map(([px, py]): Point => [px + 11, py]).reverse()], {
      seed: 110 + i,
      width: 0.95,
      round: true,
      colour: tint.brass,
    });
    for (let k = 0; k < 11; k++) {
      const at = along(band, k / 10);
      dot(s.ink, at.x + 5.5, at.y, 1.1);
    }
  }
  for (const x of [450, 560, 690])
    solid(s, quad([x, 904], [x + 30, 904], [x + 36, 926], [x - 6, 926]), {
      seed: x,
      width: 1,
      colour: tint.slate,
    });
  // The fire door's frame; the fire itself is alive.
  solid(s, box(448, 800, 66, 74), { seed: 120, width: 1.3, colour: tint.slate, strength: 1.2 });
  for (const [x, y] of [
    [453, 805],
    [509, 805],
    [453, 869],
    [509, 869],
  ] as const)
    dot(s.ink, x, y, 1.6);
  dial(s, 612, 776, 26, 124);
  wheel(s, 654, 792, 9, 128);
  pipe(s, steamPipe, 9, 130, tint.brass);
  solid(s, box(682, 748, 38, 12), { seed: 134, width: 1, colour: tint.brass });
  // A window onto nothing much.
  pane(s, 326, 756, 26, 32, 190);
  pane(s, 366, 752, 26, 32, 204);
  sign(s, 'BEANS', 306, 828, 10, 208);
  jars(s, 306, 814, 72, 1700);
  sign(s, 'NO NAPS', 392, 716, 8, 1720);
  hooks(s, 806, 822, 2, 1740);
  for (const [i, y] of [764, 780, 796].entries()) dial(s, 772 + i * 18, y - i * 6, 8, 212 + i * 4);
  pipe(
    s,
    [
      [744, 846],
      [780, 850],
      [800, 800],
      [838, 790],
    ],
    6,
    220,
    tint.slate,
  );
}

function backEducation(s: Sheet): void {
  // A blackboard, rulers in a row, and drawers for parts that passed.
  solid(s, box(894, 756, 96, 52), { seed: 240, width: 1.2, colour: '#5f6f66', strength: 2.4 });
  const chance = random(241);
  for (let i = 0; i < 5; i++) {
    const y = 766 + i * 8;
    for (let x = 902; x < 940 + chance() * 40; x += 6)
      hair(s.ink, x, y, x + 3 + chance() * 3, y - 2 + chance() * 3, chance, 0.6);
  }
  sketch(s.ink, oval(972, 780, 11), 246, 0.7);
  sketch(
    s.ink,
    [
      [961, 780],
      [983, 780],
    ],
    247,
    0.6,
  );
  for (let i = 0; i < 6; i++)
    sketch(
      s.ink,
      [
        [1004 + i * 6, 758],
        [1004 + i * 6, 782 + (i % 3) * 7],
      ],
      250 + i,
      1.6,
    );
  sketch(
    s.ink,
    [
      [1000, 757],
      [1040, 756],
    ],
    258,
    1.2,
  );
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 2; c++) {
      solid(s, box(1070 + c * 21, 756 + r * 15, 20, 14), {
        seed: 260 + r * 5 + c,
        width: 0.7,
        colour: tint.earth,
      });
      dot(s.ink, 1080 + c * 21, 763 + r * 15, 1.1);
    }
  plan(s, 1214, 742, 34, 32, 'curve', 1750);
  chart(s, 882, 818, 38, 36, 1760);
  firstAid(s, 1002, 800, 1770);
  barrel(s, 1206, 926, 32, 1780);
  buckets(s, 966, 926, 2, 1790);
  // The frame of the stamp.
  for (const x of [1034, 1092])
    solid(s, box(x, 812, 9, 64), { seed: x, width: 1.1, colour: tint.slate });
  solid(s, box(1026, 800, 84, 14), { seed: 280, width: 1.2, colour: tint.slate });
}

function backProjects(s: Sheet): void {
  // A shelf for what is finished: a bomb, a tent and its tree, a cheap hour, a lens, a toolbox.
  solid(s, box(866, 470, 262, 7), { seed: 300, width: 1, colour: tint.earth });
  for (const x of [884, 990, 1104])
    sketch(
      s.ink,
      [
        [x, 477],
        [x - 10, 492],
        [x - 10, 477],
      ],
      x,
      1,
    );
  solid(s, oval(892, 454, 15), {
    seed: 304,
    width: 1.2,
    round: true,
    colour: tint.slate,
    strength: 1.6,
  });
  sketch(
    s.ink,
    curve([
      [898, 441],
      [904, 432],
      [914, 434],
    ]),
    306,
    1.1,
  );
  for (let i = 0; i < 6; i++)
    sketch(
      s.ink,
      [
        [914, 434],
        [914 + Math.cos(i) * 6, 434 + Math.sin(i) * 6],
      ],
      307 + i,
      0.5,
    );
  solid(s, quad([928, 470], [950, 438], [972, 470]), { seed: 314, width: 1.2, colour: tint.rust });
  sketch(
    s.ink,
    [
      [950, 440],
      [944, 470],
    ],
    317,
    0.7,
  );
  sketch(
    s.ink,
    [
      [984, 470],
      [984, 456],
    ],
    318,
    2,
  );
  solid(s, oval(984, 446, 10, 13), { seed: 319, width: 1, round: true, colour: tint.moss });
  solid(s, oval(1018, 450, 18), { seed: 322, width: 1.2, round: true, colour: tint.brass });
  solid(s, oval(1018, 450, 14), { seed: 323, width: 0.7, round: true });
  sketch(
    s.ink,
    [
      [1018, 450],
      [1018, 440],
    ],
    324,
    1.1,
  );
  sketch(
    s.ink,
    [
      [1018, 450],
      [1025, 453],
    ],
    325,
    1.1,
  );
  sketch(s.ink, oval(1058, 444, 11), 326, 1.8);
  sketch(
    s.ink,
    [
      [1066, 452],
      [1076, 468],
    ],
    327,
    2.4,
  );
  solid(s, box(1088, 452, 34, 18), { seed: 330, width: 1.1, colour: tint.rust });
  sketch(
    s.ink,
    curve([
      [1096, 452],
      [1096, 444],
      [1114, 444],
      [1114, 452],
    ]),
    334,
    1.4,
  );
  for (const [i, [x, y]] of (
    [
      [470, 424],
      [850, 416],
      [1072, 410],
    ] as const
  ).entries())
    pane(s, x, y, 26, 26, 340 + i * 13);
  toolboard(s, 594, 648, 98, 38, 1800);
  fuses(
    s,
    768,
    624,
    [
      [838, 612],
      [846, 652],
      [752, 676],
    ],
    1830,
  );
  plan(s, 1010, 492, 42, 34, 'gear', 1850);
  plan(s, 1058, 496, 34, 30, 'curve', 1870);
  chart(s, 1100, 490, 32, 42, 1880);
  plan(s, 508, 416, 36, 24, 'house', 1890);
  barrel(s, 460, 696, 38, 1900);
  buckets(s, 486, 696, 2, 1910);
  broom(s, 842, 694, 1920);
  jars(s, 600, 430, 60, 1930);
  coffeeCorner(s, 548, 694, 1960);
  // The bench, and what is being built on it.
  solid(s, box(984, 662, 152, 9), { seed: 390, width: 1.1, colour: tint.earth });
  for (const x of [994, 1056, 1120])
    solid(s, box(x, 670, 8, 22), { seed: x, width: 0.9, colour: tint.earth });
  ankylosaur(s, 1060, 640);
}

/** AnkyLock, half finished: ribs at one end, armour at the other. */
function ankylosaur(s: Sheet, x: number, y: number): void {
  for (const dx of [-32, -14, 16, 34])
    solid(s, box(x + dx - 6, y, 12, 21), { seed: 400 + dx, width: 0.9, colour: tint.slate });
  const dome = [...oval(x, y + 6, 58, 47, Math.PI, Math.PI * 2)];
  solid(s, dome, { seed: 410, width: 1.3, colour: tint.moss, strength: 0.8, round: true });
  within(s, dome, () => plating(s, box(x - 4, y - 44, 64, 52), 412, 22));
  for (let i = 0; i < 6; i++)
    sketch(
      s.ink,
      oval(x - 8, y + 6, 10 + i * 9, 40 - i * 1.5, Math.PI, Math.PI * 1.5),
      420 + i,
      0.8,
    );
  solid(s, oval(x + 4, y - 14, 12), { seed: 430, width: 1.1, round: true, colour: tint.brass });
  dot(s.ink, x + 4, y - 17, 2.6);
  sketch(
    s.ink,
    [
      [x + 4, y - 16],
      [x + 4, y - 9],
    ],
    432,
    2,
  );
  solid(
    s,
    curve(
      [
        [x - 56, y - 8],
        [x - 78, y - 12],
        [x - 88, y],
        [x - 80, y + 11],
        [x - 56, y + 8],
      ],
      true,
    ),
    { seed: 434, width: 1.2, round: true, colour: tint.moss },
  );
  sketch(
    s.ink,
    [
      [x - 80, y - 3],
      [x - 73, y - 2],
    ],
    436,
    1,
  );
  sketch(
    s.ink,
    curve([
      [x + 56, y],
      [x + 70, y - 4],
      [x + 72, y - 18],
    ]),
    438,
    3,
  );
  solid(s, oval(x + 72, y - 24, 8), { seed: 439, width: 1.1, round: true, colour: tint.brass });
}

function backExperience(s: Sheet): void {
  sign(s, 'LIFT', 296, 594, 9, 1990);
  // The shaft, and a small workplace on every floor.
  const shaft = quad([346, 262], [396, 258], [417, 590], [364, 593]);
  solid(s, shaft, { seed: 450, width: 1, colour: tint.slate, strength: 0.9 });
  for (let i = 0; i < 16; i++)
    sketch(
      s.ink,
      [
        [349 + i * 1.1, 272 + i * 19.5],
        [396 + i * 1.3, 270 + i * 19.5],
      ],
      452 + i,
      0.4,
    );
  const chance = random(480);
  for (const [i, y] of floors.entries()) {
    const x = 270 + (y - 262) * 0.045;
    solid(s, quad([x - 6, y], [x + 74, y - 3], [x + 74, y + 4], [x - 6, y + 7]), {
      seed: 482 + i,
      width: 1,
      colour: tint.earth,
    });
    if (i === 3) continue;
    pane(s, x + 8, y - 76, 20, 26, 490 + i * 13);
    // A desk, a lamp, a screen that has grown thinner with every job.
    solid(s, box(x + 26, y - 26, 42, 5), { seed: 530 + i, width: 0.9, colour: tint.earth });
    for (const dx of [30, 62])
      sketch(
        s.ink,
        [
          [x + dx, y - 21],
          [x + dx, y - 1],
        ],
        534 + i * 3 + dx,
        1.4,
      );
    const deep = 20 - i * 1 - (2 - i) * 6;
    solid(s, box(x + 44, y - 44, deep, 17), { seed: 550 + i, width: 1, colour: tint.bone });
    for (let k = 0; k < 4; k++)
      hair(
        s.ink,
        x + 46,
        y - 40 + k * 3,
        x + 42 + deep - chance() * 4,
        y - 40 + k * 3,
        chance,
        0.6,
      );
    sketch(
      s.ink,
      curve([
        [x + 30, y - 27],
        [x + 28, y - 42],
        [x + 36, y - 46],
      ]),
      560 + i,
      1,
    );
    solid(s, quad([x + 33, y - 50], [x + 41, y - 47], [x + 42, y - 40], [x + 30, y - 45]), {
      seed: 566 + i,
      width: 0.9,
      colour: tint.brass,
    });
  }
}

function backArticles(s: Sheet): void {
  for (const [i, x] of [830, 872].entries()) pane(s, x, 236, 24, 34, 580 + i * 13);
  // Pages hung up to dry.
  sketch(
    s.ink,
    curve([
      [912, 232],
      [1000, 242],
      [1098, 230],
    ]),
    610,
    0.7,
  );
  const chance = random(611);
  for (let i = 0; i < 7; i++) {
    const [x, y] = [924 + i * 24, 236 + Math.sin((i / 6) * Math.PI) * 5];
    solid(
      s,
      quad(
        [x, y],
        [x + 15, y],
        [x + 15 + (chance() - 0.5) * 3, y + 21],
        [x + (chance() - 0.5) * 3, y + 21],
      ),
      { seed: 614 + i, width: 0.8 },
    );
    for (let k = 0; k < 5; k++)
      hair(s.fine ?? s.ink, x + 2, y + 4 + k * 3, x + 6 + chance() * 7, y + 4 + k * 3, chance, 0.5);
  }
  jars(s, 818, 316, 92, 2000);
  buckets(s, 850, 392, 2, 2030);
  fuses(
    s,
    1204,
    218,
    [
      [1190, 262],
      [1236, 270],
    ],
    2040,
  );
  sign(s, 'NO TYPOS', 1126, 214, 8, 2060);
  // The frame of the press.
  for (const x of [968, 1102])
    solid(s, quad([x, 266], [x + 11, 266], [x + 13, 388], [x - 2, 389]), {
      seed: x + 2,
      width: 1.2,
      colour: tint.slate,
    });
  solid(s, box(958, 262, 166, 11), { seed: 640, width: 1.2, colour: tint.slate });
  solid(s, box(824, 358, 104, 7), { seed: 644, width: 1, colour: tint.earth });
  for (const x of [834, 914])
    sketch(
      s.ink,
      [
        [x, 365],
        [x, 392],
      ],
      x,
      1.8,
    );
}

function backContact(s: Sheet): void {
  hooks(s, 640, 318, 3, 2080);
  barrel(s, 684, 298, 30, 2090);
  chart(s, 656, 224, 30, 28, 2100);
  // Pigeonholes, for letters and for pigeons.
  const chance = random(660);
  solid(s, box(532, 190, 84, 86), { seed: 661, width: 1.2, colour: tint.earth });
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 5; c++) {
      const [x, y] = [535 + c * 16, 193 + r * 16.4];
      outline(s.ink, box(x, y, 14.6, 14.6), 662 + r * 6 + c, 0.55);
      for (let k = 0; k < Math.floor(chance() * 5); k++)
        hair(s.ink, x + 2, y + 12.6 - k * 2.2, x + 12.6, y + 12.2 - k * 2.2, chance, 0.7);
    }
  pane(s, 648, 182, 22, 30, 700);
  sign(s, 'POST', 536, 164, 11, 714);
}

// --- In front of what moves -------------------------------------------------------------------

function drawFront(s: Sheet): void {
  ground(s);
  coffeeRoad(s);
  // What holds the upper rooms up, more or less.
  timber(
    s,
    curve([
      [1282, 392],
      [1238, 470],
      [1166, 560],
    ]),
    5,
    800,
    tint.earth,
  );
  timber(
    s,
    curve([
      [1232, 388],
      [1206, 430],
      [1164, 474],
    ]),
    4,
    802,
    tint.earth,
  );
  timber(
    s,
    curve([
      [272, 706],
      [300, 712],
      [340, 700],
    ]),
    5,
    804,
    tint.earth,
  );
  timber(
    s,
    curve([
      [282, 708],
      [292, 742],
      [300, 774],
    ]),
    4,
    806,
    tint.earth,
  );
  timber(
    s,
    curve([
      [1150, 688],
      [1170, 704],
      [1196, 730],
    ]),
    5,
    808,
    tint.earth,
  );
  timber(
    s,
    curve([
      [724, 342],
      [716, 372],
      [720, 404],
    ]),
    3,
    809,
    tint.earth,
  );
  timber(
    s,
    curve([
      [822, 340],
      [830, 362],
      [824, 390],
    ]),
    3,
    811,
    tint.earth,
  );
  // The bridge between the press and the post, which sags where he always stops for breath.
  timber(s, bridge, 4, 810, tint.earth);
  for (let i = 1; i < 9; i++) {
    const at = along(bridge, i / 9);
    sketch(
      s.ink,
      [
        [at.x, at.y - 3],
        [at.x + 1, at.y - 19],
      ],
      812 + i,
      0.9,
    );
  }
  sketch(
    s.ink,
    bridge.map(([x, y]): Point => [x, y - 19]),
    822,
    1.1,
  );
  const wood = (
    id: keyof typeof rooms,
    seed: number,
    w: number,
    colour: string = tint.earth,
  ): void => {
    inRoom(s, id, () => {
      const r = rooms[id];
      timber(s, r.left, w, seed, colour);
      timber(s, r.right, w, seed + 2, colour);
      timber(s, r.top, w * 0.9, seed + 4, colour);
      timber(s, r.bottom, w * 1.15, seed + 6, colour);
    });
  };
  wood('education', 820, 6);
  wood('skills', 830, 8, tint.slate);
  wood('projects', 840, 8);
  wood('experience', 850, 6);
  wood('articles', 860, 7, tint.slate);
  wood('contact', 870, 6);
  frontAbout(s);
  wood('about', 880, 4.4, tint.rust);
  roofs(s);
  outside(s);
  moreOutside(s);
}

const bridge = curve([
  [700, 402],
  [742, 402],
  [790, 396],
  [850, 377],
]);

/** The road the coffee comes by. */
const road = 872;
function coffeeRoad(s: Sheet): void {
  const chance = random(1200);
  for (const [i, x] of [18, 92, 168, 236].entries()) {
    const lean = (chance() - 0.5) * 14;
    timber(
      s,
      curve([
        [x, road + 6],
        [x + lean * 0.4, 922],
        [x + lean, 970],
      ]),
      4,
      1202 + i,
      tint.earth,
    );
    if (i < 3)
      sketch(
        s.ink,
        [
          [x + 6, road + 12],
          [x + 70, 958],
        ],
        1210 + i,
        1,
      );
    if (i < 3)
      sketch(
        s.ink,
        [
          [x + 70, road + 14],
          [x + 4, 952],
        ],
        1214 + i,
        0.8,
      );
  }
  timber(
    s,
    curve([
      [-30, road + 5],
      [90, road + 9],
      [180, road + 7],
      [276, road + 4],
    ]),
    5,
    1220,
    tint.earth,
  );
  for (let x = -20; x < 266; x += 11) hair(s.ink, x, road + 1, x + 1, road + 11, chance, 0.6);
  sketch(
    s.ink,
    curve([
      [-30, road - 24],
      [70, road - 20],
      [150, road - 23],
    ]),
    1224,
    1,
  );
  for (let x = 4; x < 150; x += 24)
    sketch(
      s.ink,
      [
        [x, road],
        [x + 1, road - 22],
      ],
      1226 + x,
      0.8,
    );
  // The funnel in the wall, and the big pot's handle above it.
  solid(s, quad([252, 822], [292, 834], [294, 862], [262, 856]), {
    seed: 1240,
    width: 1.3,
    colour: tint.brass,
  });
  sketch(
    s.ink,
    [
      [250, 820],
      [294, 833],
    ],
    1245,
    2.2,
  );
  const handle = curve([
    [292, 742],
    [250, 736],
    [232, 762],
    [240, 800],
    [246, 812],
  ]);
  timber(s, handle, 7, 1248, '#5d5148');
}

function frontAbout(s: Sheet): void {
  inRoom(s, 'about', () => {
    officeFront(s);
  });
  pipe(
    s,
    [
      [842, 292],
      [852, 286],
      [860, 292],
    ],
    3.6,
    1594,
    tint.brass,
  );
  pipe(
    s,
    [
      [704, 306],
      [694, 312],
      [686, 308],
    ],
    3.6,
    1596,
    tint.brass,
  );
  pipe(
    s,
    [
      [764, 344],
      [762, 370],
      [768, 396],
      [764, 410],
    ],
    3.6,
    1598,
    tint.brass,
  );
}

function ground(s: Sheet): void {
  const chance = random(900);
  for (const [i, x] of [306, 392, 500, 610, 716, 806, 884, 980, 1090, 1180, 1240].entries()) {
    const lean = (chance() - 0.5) * 20;
    beam(s, [x, 928], [x + lean, 966], 6 + chance() * 3, 902 + i * 3, tint.earth);
    solid(
      s,
      curve([
        [x + lean - 14, 974],
        [x + lean - 8, 964],
        [x + lean + 9, 964],
        [x + lean + 15, 974],
      ]),
      { seed: 940 + i, width: 1.1, round: true, colour: tint.slate },
    );
  }
  for (let i = 0; i < 90; i++) {
    const x = 200 + chance() * 1160;
    hair(s.ink, x, 975 + chance() * 5, x + 8 + chance() * 34, 975 + chance() * 5, chance, 0.6);
  }
}

function roofs(s: Sheet): void {
  inRoom(s, 'contact', () => {
    // A hat two sizes too big.
    const hat = [
      ...curve([
        [470, 170],
        [492, 140],
        [540, 118],
        [580, 84],
        [602, 40],
        [628, 82],
        [680, 112],
        [730, 132],
        [750, 162],
      ]),
      ...curve([
        [750, 162],
        [690, 152],
        [600, 150],
        [520, 158],
        [470, 170],
      ]),
    ];
    solid(s, hat, { seed: 1000, width: 1.4, round: true, colour: tint.rust, strength: 0.95 });
    shingles(s, hat, 1001, 15);
    shade(
      s,
      [
        [602, 40],
        [628, 82],
        [680, 112],
        [730, 132],
        [750, 162],
        [650, 151],
      ],
      1002,
      { angle: 1, gap: 4.6, width: 0.5, shadow: true },
    );
    for (const [i, [x, y]] of (
      [
        [566, 136],
        [602, 130],
        [640, 132],
        [586, 106],
        [622, 108],
      ] as const
    ).entries()) {
      solid(s, [...oval(x, y, 7, 8, Math.PI, Math.PI * 2), [x + 7, y + 6], [x - 7, y + 6]], {
        seed: 1010 + i,
        width: 1,
      });
      shade(s, box(x - 6, y - 6, 12, 11), 1016 + i, { gap: 1.6, width: 0.6, shadow: true });
    }
    sketch(
      s.ink,
      curve([
        [602, 42],
        [606, 28],
        [600, 14],
      ]),
      1024,
      1.6,
    );
    solid(s, quad([600, 14], [624, 18], [601, 25]), { seed: 1026, width: 1, colour: tint.rust });
  });
  inRoom(s, 'experience', () => {
    const cap = [
      ...curve([
        [240, 272],
        [252, 252],
        [330, 246],
        [408, 240],
        [420, 260],
      ]),
      [240, 272],
    ] as Path;
    solid(s, cap, { seed: 1030, width: 1.2, round: true, colour: tint.slate });
  });
  inRoom(s, 'projects', () => {
    const strip = quad([416, 412], [434, 388], [508, 388], [506, 408]);
    solid(s, strip, { seed: 1036, width: 1.1, colour: tint.slate });
    shingles(s, strip, 1037, 10);
  });
  inRoom(s, 'articles', () => {
    // Saw teeth with skylights, no two the same height.
    for (const [i, [x, up, wide]] of (
      [
        [798, 52, 138],
        [932, 40, 150],
        [1080, 58, 166],
      ] as const
    ).entries()) {
      const base = 210 + Math.sin(((x - 800) / 440) * Math.PI) * 13 - (x - 800) * 0.035;
      const tooth = quad(
        [x, base],
        [x + 16, base - up],
        [x + wide, base - 6],
        [x + wide - 2, base + 3],
      );
      solid(s, tooth, { seed: 1044 + i * 5, width: 1.2, colour: tint.slate });
      shingles(s, tooth, 1045 + i * 5, 12);
    }
    ladder(s, [1272, 388], [1252, 186], 1070);
  });
  inRoom(s, 'education', () => {
    const lid = quad([1150, 712], [1164, 700], [1264, 706], [1276, 726], [1156, 726]);
    solid(s, lid, { seed: 1076, width: 1.1, colour: tint.rust });
    shingles(s, lid, 1077, 10);
  });
  inRoom(s, 'about', () => {
    const lid = [
      ...curve([
        [692, 238],
        [716, 216],
        [772, 208],
        [830, 212],
        [856, 232],
      ]),
      [692, 238],
    ] as Path;
    solid(s, lid, { seed: 1080, width: 1.2, round: true, colour: tint.rust });
    shingles(s, lid, 1081, 9);
    // Where the birds start from.
    timber(
      s,
      curve([
        [784, 204],
        [806, 203],
        [830, 206],
      ]),
      2.6,
      1086,
      tint.earth,
    );
  });
}

function outside(s: Sheet): void {
  pipe(
    s,
    [
      [1262, 806],
      [1296, 798],
      [1312, 726],
      [1292, 646],
      [1240, 628],
      [1164, 626],
    ],
    7,
    1100,
    tint.slate,
  );
  // A hut that somebody hung under the press and forgot.
  sketch(
    s.ink,
    [
      [1226, 392],
      [1212, 456],
    ],
    1120,
    1,
  );
  sketch(
    s.ink,
    [
      [1284, 396],
      [1262, 452],
    ],
    1121,
    1,
  );
  leaning(s, 1236, 480, 0.09, () => {
    const hut = quad([1206, 464], [1268, 462], [1272, 508], [1204, 510]);
    solid(s, hut, { seed: 1124, width: 1.2, colour: tint.earth });
    planks(s, hut, 1125, 9);
    pane(s, 1226, 476, 18, 18, 1130);
    const top = quad([1194, 470], [1236, 440], [1282, 465]);
    solid(s, top, { seed: 1144, width: 1.2, colour: tint.rust });
    shingles(s, top, 1145, 9);
  });
  inRoom(s, 'experience', () => {
    const annex = quad([216, 470], [266, 466], [268, 562], [214, 566]);
    timber(
      s,
      curve([
        [226, 566],
        [248, 590],
        [272, 616],
      ]),
      4,
      1160,
      tint.earth,
    );
    solid(s, annex, { seed: 1162, width: 1.2, colour: tint.moss });
    planks(s, annex, 1163, 10);
    solid(s, quad([224, 492], [254, 490], [256, 560], [225, 562]), {
      seed: 1166,
      width: 1.1,
      colour: tint.earth,
    });
    sketch(s.ink, oval(240, 510, 6, 6, 0.8, 5), 1170, 1.3);
    dot(s.ink, 249, 530, 1.6);
    const slope = quad([204, 474], [218, 450], [266, 444], [272, 466]);
    solid(s, slope, { seed: 1172, width: 1.2, colour: tint.rust });
    shingles(s, slope, 1173, 9);
  });
  // Washing, between the tower and the chimney.
  const line = curve([
    [396, 232],
    [424, 244],
    [448, 222],
  ]);
  sketch(s.ink, line, 1180, 0.8);
}

// --- The crew ---------------------------------------------------------------------------------

type Role =
  | 'stoker'
  | 'valve'
  | 'measurer'
  | 'stamper'
  | 'winch'
  | 'rider'
  | 'smith'
  | 'driver'
  | 'printer'
  | 'runner'
  | 'sorter'
  | 'falconer'
  | 'barista';
let hired: { crew: Record<Role, Engineer>; keepers: Record<string, Engineer> } | undefined;
function people(): NonNullable<typeof hired> {
  hired ??= {
    crew: {
      stoker: hire(1, 62, 'cap'),
      valve: hire(2, 60, 'helmet'),
      measurer: hire(3, 56, 'bowler'),
      stamper: hire(4, 60, 'none'),
      winch: hire(5, 46, 'cap'),
      rider: hire(6, 46, 'bowler'),
      smith: hire(7, 58, 'helmet'),
      driver: hire(8, 62, 'cap'),
      printer: hire(9, 58, 'none'),
      runner: hire(10, 48, 'cap'),
      sorter: hire(11, 54, 'cap'),
      falconer: hire(12, 52, 'bowler'),
      barista: hire(17, 54, 'cap'),
    },
    keepers: Object.fromEntries(
      parts.map((part, i) => [
        part.id,
        hire(30 + i, 44, (['bowler', 'cap', 'helmet'] as const)[i % 3] ?? 'cap'),
      ]),
    ),
  };
  return hired;
}

// --- The chain: how far every link is ---------------------------------------------------------

const shovelling = 2.7;
const cycle = shovelling * 4;

/** Pressure rises with every shovel of coal, until the valve lets it go. */
function pressure(clock: number): number {
  const { u } = round(clock, cycle);
  if (u > 0.82) return 1 - between(u, 0.84, 0.97) * 0.85;
  const { n, u: v } = round(clock, shovelling);
  const done = ((n % 4) + 4) % 4;
  return 0.15 + 0.85 * clamp((done + between(v, 0.6, 1)) / 3.6);
}
/** Steam reaches the piston: the wheels always turn, and leap forward with every push. */
function power(clock: number): number {
  const { n, u } = round(clock, cycle, -0.9);
  return clock * 0.16 + (n + soft((u * cycle) / 4)) * 1.5;
}

const delivery = 46;
/** How full the bean store is: the cart fills it, the fire empties it. */
function beansLeft(now: number): number {
  const { u } = round(now, delivery, 0.55);
  if (u < 0.17) return 0.12 - (u / 0.17) * 0.04;
  if (u < 0.31) return 0.08 + ((u - 0.17) / 0.14) * 0.92;
  return 1 - ((u - 0.31) / 0.69) * 0.88;
}
const tiredness = (m: Moment): number => 1 - between(beansLeft(m.now), 0.1, 0.34);
let beans: HTMLCanvasElement | undefined;
const bean = (ctx: Context, x: number, y: number, r: number, a: number): void => {
  if (!beans) {
    const { canvas, ctx: pen } = board(72, 72);
    beans = canvas;
    pen.translate(36, 36);
    pen.scale(6, 6);
    block(pen, oval(0, 0, 5, 3.4), 0.75, '#7b5231cc');
    stroke(
      pen,
      curve([
        [-3.5, 0],
        [0, 0.9],
        [3.5, 0],
      ]),
      0.6,
    );
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.drawImage(beans, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
  ctx.restore();
};
const heap = (() => {
  const chance = random(140);
  return Array.from({ length: 74 }, (_, i) => {
    const up = i / 74;
    const half = 36 * (1 - up * 0.92);
    return {
      x: 334 + (chance() - 0.5) * 2 * half,
      y: 922 - up * 46 + chance() * 4,
      r: 4.2 + chance() * 1.6,
      a: chance() * 3,
    };
  });
})();
function drawBeans(ctx: Context, m: Moment): void {
  const count = Math.round(heap.length * (0.1 + 0.9 * beansLeft(m.now)));
  for (const b of heap.slice(0, count)) bean(ctx, b.x, b.y, b.r, b.a);
}

/** The coffee cart. When it is late, one can tell by the engineers. */
function drawCart(ctx: Context, m: Moment): void {
  const { crew } = people();
  const { u } = round(m.now, delivery, 0.55);
  if (u > 0.5) return;
  const come = between(u, 0.02, 0.15);
  const go = between(u, 0.35, 0.49);
  const x = -110 + (come - go) * 300;
  const y = road + 1;
  const tip = visit(u, 0.16, 0.19, 0.3, 0.335);
  const way = (come - go) * 300;
  const under = (u > 0.02 && u < 0.15) || (u > 0.35 && u < 0.49);
  // A box on one axle, and somebody who walks behind it.
  const axle: Point = [x + 14, y - 10];
  ctx.save();
  ctx.translate(...axle);
  ctx.rotate(tip * 0.62 + (under ? Math.sin(way * 0.35) * 0.012 : 0) - 0.03);
  // Heaped up, and deeper than the edge of the box, so that nothing shows through.
  if (u < 0.29)
    for (const [row, n] of [6, 9, 11].entries())
      for (let i = 0; i < n; i++) {
        const side = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        bean(
          ctx,
          side * (25 - (2 - row) * 5.4),
          -32.6 - (2 - row) * 3.9 - (1 - side * side) * 2.4 + tip * 6,
          4.5,
          i * 1.7 + row,
        );
      }
  block(ctx, quad([-28, -33], [28, -33], [22, -7], [-20, -7]), 1.4, '#b9694a55');
  stroke(
    ctx,
    [
      [-25, -20],
      [25, -20],
    ],
    0.8,
  );
  write(ctx, 'COFFEE', -20, -18, 7, { seed: 1690, width: 1, colour: black });
  stroke(
    ctx,
    curve([
      [-22, -10],
      [-38, -13],
      [-50, -20],
    ]),
    2.6,
    '#8a6d4c',
  );
  const grip: Point = [-50, -20];
  const [c, d] = [Math.cos(tip * 0.62 - 0.03), Math.sin(tip * 0.62 - 0.03)];
  ctx.restore();
  block(ctx, oval(...axle, 11), 1.4);
  for (let i = 0; i < 4; i++) {
    const a = way / 11 + (i * Math.PI) / 4;
    stroke(
      ctx,
      [
        [axle[0] - Math.cos(a) * 9.6, axle[1] - Math.sin(a) * 9.6],
        [axle[0] + Math.cos(a) * 9.6, axle[1] + Math.sin(a) * 9.6],
      ],
      0.7,
    );
  }
  dot(ctx, ...axle, 1.9);
  const hold: Point = [axle[0] + grip[0] * c - grip[1] * d, axle[1] + grip[0] * d + grip[1] * c];
  const k = crew.barista.size / 60;
  const stand = x - 48;
  put(ctx, crew.barista, stand, y, {
    hand: [(hold[0] - stand) / k, (hold[1] - (y - 39 * k)) / k],
    other: [(hold[0] - stand) / k - 1, (hold[1] - (y - 39 * k)) / k + 2],
    lean: under ? (go > 0 ? -0.12 : 0.16) : 0.04 - tip * 0.1,
    ...(under ? { walk: way * 0.075 } : {}),
  });
  // Down the funnel they go.
  if (u > 0.18 && u < 0.31) {
    for (let i = 0; i < 9; i++) {
      const f = (m.now * 1.5 + i / 9) % 1;
      bean(
        ctx,
        axle[0] + 38 + f * 30 + Math.sin(i * 7) * 3,
        axle[1] - 16 + f * f * 6,
        3.8,
        f * 6 + i,
      );
    }
  }
}

/** Ink tongues with thin paint in them; a new drawing nine times a second. */
function drawFire(
  ctx: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  c: number,
  flare: number,
): void {
  const chance = random(Math.floor(c * 9) % 7);
  block(ctx, box(x, y, w, h), 1.3, '#8b7a6b66');
  ctx.save();
  trace(ctx, box(x + 0.6, y + 0.6, w - 1.2, h - 1.2));
  ctx.clip();
  // Soot: the only shadow in here.
  const soot = random(77);
  for (let i = 0; i < 15; i++)
    hair(
      ctx,
      x + i * 4 - 6,
      y - 2,
      x + i * 4 - 14 + soot() * 4,
      y + 14 + soot() * 22,
      soot,
      0.55 * nib.scale,
    );
  const tongue = (px: number, tall: number, wide: number, fill: string, width: number): void => {
    const bend = (chance() - 0.5) * wide * 0.9;
    const foot = y + h + 2;
    block(
      ctx,
      curve(
        [
          [px - wide * 0.5, foot],
          [px - wide * 0.56, foot - tall * 0.36],
          [px - wide * 0.16 + bend * 0.4, foot - tall * 0.66],
          [px + bend, foot - tall],
          [px + wide * 0.26 + bend * 0.3, foot - tall * 0.58],
          [px + wide * 0.54, foot - tall * 0.3],
          [px + wide * 0.44, foot],
        ],
        true,
      ),
      width,
      fill,
    );
  };
  const up = 0.62 + flare * 0.5;
  for (const [at, k, wide] of [
    [0.2, 0.62, 15],
    [0.8, 0.66, 15],
    [0.4, 0.9, 17],
    [0.64, 0.8, 16],
  ] as const) {
    tongue(
      x + w * at + (chance() - 0.5) * 3,
      h * k * up * (0.85 + chance() * 0.3),
      wide,
      '#cf7a4e70',
      1,
    );
  }
  for (const [at, k, wide] of [
    [0.3, 0.42, 9],
    [0.52, 0.52, 10],
    [0.74, 0.4, 9],
  ] as const) {
    tongue(
      x + w * at + (chance() - 0.5) * 2,
      h * k * up * (0.85 + chance() * 0.3),
      wide,
      '#e2b45c8c',
      0.75,
    );
  }
  for (let i = 0; i < 3 + flare * 6; i++) {
    const rise = (c * 0.8 + i * 0.37) % 1;
    dot(ctx, x + 8 + ((i * 17) % 36) + Math.sin(c * 3 + i) * 2, y + h - 12 - rise * 34, 0.8);
  }
  ctx.restore();
  stroke(ctx, closed(box(x, y, w, h)), 1.3);
}

function moveSkills(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('skills');
  const { u } = round(c, shovelling);
  // The fire: it flares when the coal lands.
  const flare = u > 0.62 ? Math.exp(-(u - 0.62) * 5) : Math.exp(-(u + 0.38) * 5);
  drawFire(ctx, 456, 812, 50, 52, c, flare);
  // Pressure.
  const p = pressure(c);
  const a = Math.PI * (0.8 + 1.4 * p) + Math.sin(c * 23) * 0.02 * p;
  stroke(
    ctx,
    [
      [612 - Math.cos(a) * 4, 776 - Math.sin(a) * 4],
      [612 + Math.cos(a) * 16, 776 + Math.sin(a) * 16],
    ],
    2,
    '#a4452a',
  );
  dot(ctx, 612, 776, 2.4);
  drawBeans(ctx, m);
  // The stoker.
  const swing = between(u, 0.3, 0.6) - between(u, 0.72, 1);
  const dig = Math.sin(clamp(u / 0.3) * Math.PI);
  const hand: Point = [-8 + swing * 22, 14 - swing * 8 + dig * 3];
  const tilt = 2.5 - swing * 2.75 + dig * 0.12;
  const full = u > 0.16 && u < 0.6;
  put(ctx, crew.stoker, 398, 924, {
    tired: tiredness(m),
    hand,
    other: [hand[0] + 8, hand[1] - 4],
    lean: -0.12 + swing * 0.3 + dig * -0.1,
    tool: (t) => {
      t.rotate(tilt);
      stroke(
        t,
        [
          [-16, 0],
          [26, 0],
        ],
        2.2,
        '#7d5c38',
      );
      block(
        t,
        curve(
          [
            [25, -5],
            [38, -6],
            [43, 0],
            [38, 6],
            [25, 5],
          ],
          true,
        ),
        0.9,
        '#7d93a388',
      );
      if (full)
        for (const [x, y] of [
          [30, -5],
          [35, -6],
          [33, -10],
        ] as const)
          block(t, oval(x, y, 3.4), 0.7, '#7b5231');
    },
  });
  if (u > 0.6 && u < 0.7) {
    const f = (u - 0.6) / 0.1;
    for (let i = 0; i < 3; i++)
      block(
        ctx,
        oval(436 + f * 40 + i * 5, 850 - Math.sin(f * 2.6) * 12 + i * 3, 3.4),
        0.7,
        '#7b5231',
      );
  }
  // The one who opens the valve, but only when it is time.
  const { u: v } = round(c, cycle);
  const open = between(v, 0.78, 0.88) - between(v, 0.95, 1);
  const turn = open * 5.2;
  const hub: Point = [752, 802];
  stroke(ctx, [[738, 802], hub], 3.4);
  const rim = oval(hub[0], hub[1], 7, 19);
  block(ctx, rim, 1.3, '#b9694a77');
  for (let i = 0; i < 4; i++) {
    const s = turn + (i * Math.PI) / 2;
    stroke(ctx, [hub, [hub[0] + Math.cos(s) * 6, hub[1] + Math.sin(s) * 18]], 1.4);
  }
  const waiting = v < 0.76;
  put(ctx, crew.valve, 786, 922, {
    tired: tiredness(m),
    face: -1,
    hand: waiting
      ? [9, 6 + Math.sin(c * 1.3) * 1.5]
      : [26 + Math.cos(turn) * 4, -2 + Math.sin(turn) * 14],
    other: waiting ? [2, 14] : [25 - Math.cos(turn) * 4, -2 - Math.sin(turn) * 14],
    lean: waiting ? -0.04 : 0.14,
    ...(waiting
      ? {
          // He watches the clock, not the gauge.
          tool: (t: Context) => {
            block(t, oval(3, -3, 5), 1);
            stroke(
              t,
              [
                [3, -3],
                [3 + Math.cos(c) * 3.4, -3 + Math.sin(c) * 3.4],
              ],
              0.8,
            );
          },
        }
      : {}),
  });
  // Steam on its way up, and a whistle.
  const sent = (v - 0.84) / 0.1;
  if (sent > 0 && sent < 1) {
    for (let i = 0; i < 4; i++) {
      const at = along(steamPipe, clamp(sent * 1.3 - i * 0.1));
      block(
        ctx,
        oval(at.x, at.y, 11.5, 8, 0, Math.PI * 2, at.angle + Math.PI / 2),
        0.9,
        '#e9ddc066',
      );
    }
  }
  if (open > 0.1) {
    for (let i = 0; i < 5; i++) {
      const f = (c * 0.9 + i / 5) % 1;
      ctx.globalAlpha = open * (1 - f);
      stroke(ctx, oval(812 + f * 16 + i, 776 - f * 40, 4 + f * 10, 3 + f * 8, i, i + 4.6), 1);
    }
    ctx.globalAlpha = 1;
  }
}

function moveProjects(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('projects');
  const turn = power(m.clock('skills')) + c * 0.05;
  for (const [i, [x, y, r, teeth, speed, start]] of wheels.entries())
    cog(
      ctx,
      x,
      y,
      r,
      teeth,
      turn * speed + start,
      i + 1,
      `${i === 1 ? '#7d93a3' : '#c2963f'}${Math.round(120 * m.wet('projects'))
        .toString(16)
        .padStart(2, '0')}`,
    );
  // The piston pushes the wheel nearest to the steam.
  const a = turn * 1.3 + 0.05;
  const pin: Point = [770 + Math.cos(a) * 42, 540 + Math.sin(a) * 42];
  const head: Point = [724, 640 + Math.sin(a) * 13];
  block(ctx, box(704, 646, 40, 44), 1.3, '#7d93a355');
  for (let i = 0; i < 4; i++)
    stroke(
      ctx,
      [
        [704, 654 + i * 10],
        [744, 654 + i * 10],
      ],
      0.7,
    );
  rod(ctx, [[724, 648], head], 7);
  rod(ctx, [head, pin], 9, '#ead9b4');
  for (const [x, y] of [head, pin]) block(ctx, oval(x, y, 6), 1);
  // The driver: his wheel moves the chain, and the chain moves the hoist.
  const steer = c * 1.7;
  const hub: Point = [902, 646];
  put(ctx, crew.driver, 868, 690, {
    tired: tiredness(m),
    hand: [30 + Math.cos(steer) * 13, 2 + Math.sin(steer) * 13],
    other: [30 - Math.cos(steer) * 13, 2 - Math.sin(steer) * 13],
    lean: 0.1 + Math.sin(steer) * 0.06,
  });
  stroke(ctx, [[hub[0], 690], hub], 4);
  block(ctx, gear(hub[0], hub[1], 17, 12, steer), 1.1, '#c2963f55');
  for (let i = 0; i < 3; i++)
    stroke(
      ctx,
      [
        [hub[0] - Math.cos(steer + i * 1.05) * 15, hub[1] - Math.sin(steer + i * 1.05) * 15],
        [hub[0] + Math.cos(steer + i * 1.05) * 15, hub[1] + Math.sin(steer + i * 1.05) * 15],
      ],
      1.2,
    );
  ctx.setLineDash([3, 2.4]);
  ctx.lineDashOffset = -steer * 17;
  stroke(
    ctx,
    [
      [hub[0] + 15, hub[1] - 6],
      [990, 416],
      [1062, 414],
    ],
    1.5,
  );
  ctx.setLineDash([]);
  for (const x of [990, 1062]) block(ctx, oval(x, 418, 7), 1.1);
  // A plate comes down, is hammered on, and the next one follows.
  const { u } = round(c, 7);
  const down = between(u, 0.05, 0.42);
  const y = 442 + down * 146;
  const sway = Math.sin(c * 2) * 4 * (1 - down);
  if (u < 0.92) {
    stroke(
      ctx,
      [
        [1062, 424],
        [1062 + sway, y - 12],
      ],
      1,
    );
    if (u < 0.5) {
      block(
        ctx,
        curve(
          [
            [1044 + sway, y + 6],
            [1050 + sway, y - 8],
            [1066 + sway, y - 12],
            [1080 + sway, y - 4],
            [1084 + sway, y + 8],
          ],
          true,
        ),
        1.2,
        '#c2963f77',
      );
    }
    stroke(
      ctx,
      curve([
        [1062 + sway, y - 14],
        [1067 + sway, y - 9],
        [1061 + sway, y - 6],
      ]),
      1.8,
    );
  }
  const busy = between(u, 0.44, 0.48) * (1 - between(u, 0.86, 0.92));
  const beat = round(c, 0.62).u;
  const blow = busy * (beat < 0.55 ? -Math.sin((beat / 0.55) * Math.PI) : 0);
  put(ctx, crew.smith, 1116, 690, {
    tired: tiredness(m),
    face: -1,
    hand: [17 + blow * 8, -6 + blow * 22],
    other: [16, 6],
    lean: 0.12 + blow * 0.12,
    tool: (t) => {
      t.rotate(0.2 + blow * 0.9);
      stroke(
        t,
        [
          [-3, 3],
          [13, -9],
        ],
        2.2,
        '#7d5c38',
      );
      block(t, rotate(box(8, -14, 12, 7), 13, -10, 0.6), 1, '#7d93a3aa');
    },
  });
  if (busy > 0.5 && (beat > 0.52 || beat < 0.12)) {
    for (let i = 0; i < 6; i++) {
      const s = i * 1.1 + Math.floor(c * 3);
      stroke(
        ctx,
        [
          [1086 + Math.cos(s) * 5, 612 + Math.sin(s) * 4],
          [1086 + Math.cos(s) * 13, 612 + Math.sin(s) * 10],
        ],
        1.2,
        '#c9572f',
      );
    }
  }
}

function moveEducation(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('education');
  const { n, u } = round(c, 3.4);
  const travel = (n + between(u, 0, 0.38)) * 48;
  const passed = Math.floor(travel / 48 + 1e-6);
  // The belt.
  block(ctx, box(884, 876, 366, 13), 1.2, '#8d7f9744');
  ctx.setLineDash([5, 7]);
  ctx.lineDashOffset = travel;
  stroke(
    ctx,
    [
      [886, 876],
      [1248, 876],
    ],
    2,
  );
  ctx.setLineDash([]);
  for (let x = 896; x < 1250; x += 34) {
    block(ctx, oval(x, 883, 5), 0.9);
    const a = -travel / 5;
    stroke(
      ctx,
      [
        [x, 883],
        [x + Math.cos(a) * 4.6, 883 + Math.sin(a) * 4.6],
      ],
      0.8,
    );
  }
  for (const x of [912, 1020, 1130, 1232])
    stroke(
      ctx,
      [
        [x, 889],
        [x, 924],
      ],
      2.2,
    );
  // Parts pass under the stamp and come out approved.
  const stamp = between(u, 0.46, 0.56) - between(u, 0.68, 0.86);
  for (let i = 0; i < 8; i++) {
    const x = 1257 - i * 48 - (travel % 48);
    if (x < 888 || x > 1246) continue;
    const kind = (((passed - i) % 3) + 3) % 3;
    if (kind === 0) block(ctx, gear(x, 863, 9, 8, 0.2), 1.1, '#c2963f66');
    else if (kind === 1) block(ctx, box(x - 10, 858, 20, 17), 1.1, '#7d93a366');
    else block(ctx, oval(x, 865, 10, 10), 1.1, '#b9694a55');
    // Under the stamp is the fifth; it was there already when the belt starts again.
    if (i > 4 || (i === 4 && (u < 0.38 || u > 0.55)))
      stroke(
        ctx,
        [
          [x - 4, 864],
          [x - 1, 868],
          [x + 6, 859],
        ],
        1.9,
        '#4d7a4a',
      );
  }
  const y = 818 + stamp * 32;
  rod(
    ctx,
    [
      [1068, 812],
      [1068, y],
    ],
    9,
  );
  block(ctx, quad([1052, y], [1084, y], [1088, y + 11], [1048, y + 11]), 1.3, '#b9694a88');
  // What he pulls at his chest pushes the stamp down, by way of a rocker above.
  const down = stamp * 17;
  const [pivot, grip]: [Point, Point] = [
    [1094, 806],
    [1119, 872 + down],
  ];
  const elbow: Point = [1119, 799 + down];
  stroke(ctx, [elbow, grip], 2.6, '#8f9aa0');
  stroke(ctx, [[1070, 813 - down * 0.4], pivot, elbow], 4.2, '#7d5c38');
  block(ctx, oval(...pivot, 3.6), 1, '#c2963f');
  dot(ctx, ...elbow, 1.7);
  stroke(
    ctx,
    [
      [grip[0] - 7, grip[1]],
      [grip[0] + 7, grip[1]],
    ],
    4.4,
    '#b9694a',
  );
  // Where the handle is for somebody who bends over to it.
  const bent = 0.1 + stamp * 0.16 + tiredness(m) * 0.1;
  const reach = (dx: number): Point => {
    const [px, py] = [1146 - grip[0] + dx, grip[1] - (885 - stamp * 1.5)];
    return [px * Math.cos(bent) + py * Math.sin(bent), py * Math.cos(bent) - px * Math.sin(bent)];
  };
  put(ctx, crew.stamper, 1146, 924 - stamp * 1.5, {
    tired: tiredness(m),
    face: -1,
    hand: reach(-4),
    other: reach(4),
    lean: 0.1 + stamp * 0.16,
  });
  // The measurer trusts nobody's work, least of all his own.
  const check = Math.sin(c * 1.1) * 3;
  put(ctx, crew.measurer, 944, 924, {
    tired: tiredness(m),
    face: -1,
    hand: [17, 6 + check],
    other: [12, 14],
    lean: 0.2,
    tool: (t) => {
      block(t, box(-3, -15, 5, 27), 0.9, '#c9a56a88');
      for (let i = 0; i < 8; i++)
        stroke(
          t,
          [
            [-3, -12 + i * 3],
            [i % 2 ? -1 : 0, -12 + i * 3],
          ],
          0.5,
        );
    },
  });
}

function moveExperience(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('experience');
  const stops = [2, 0, 1, 0, 2, 1] as const;
  const { n, u } = round(c, 9);
  const stop = (k: number): number => floors[stops[((k % 6) + 6) % 6] ?? 0];
  const going = between(u, 0.02, 0.38);
  const y = stop(n) + (stop(n + 1) - stop(n)) * going;
  const x = 372 + (y - 262) * 0.062;
  const speed = u > 0.02 && u < 0.38 ? Math.sin(going * Math.PI) : 0;
  stroke(
    ctx,
    [
      [360, 238],
      [x - 4, y - 70],
    ],
    1.3,
  );
  stroke(
    ctx,
    [
      [366, 238],
      [x + 4, y - 70],
    ],
    1.3,
  );
  block(ctx, box(x - 23, y - 70, 46, 70), 1.4, '#c9a56a44');
  const out = visit(u, 0.42, 0.5, 0.9, 0.98);
  for (let i = 0; i < 5; i++)
    if (out < 0.05 || i > 1)
      stroke(
        ctx,
        [
          [x - 22 + i * 11, y - 70],
          [x - 22 + i * 11, y - 1],
        ],
        0.7,
      );
  block(ctx, box(x - 25, y - 4, 50, 6), 1.2, '#7d93a377');
  block(ctx, box(x - 25, y - 74, 50, 6), 1.2, '#7d93a377');
  // He steps out, looks at how things are done here, writes it down and travels on.
  const looking = u > 0.52 && u < 0.64;
  const writing = u >= 0.64 && u < 0.88;
  const walking = (u > 0.42 && u < 0.5) || (u > 0.9 && u < 0.98);
  const scribble = writing ? Math.sin(c * 15) * 1.6 : 0;
  put(ctx, crew.rider, x - 2 - out * 40, y - 3 + out * 2, {
    face: u > 0.89 ? 1 : -1,
    hand: writing
      ? [12.5 + scribble, 7 + Math.sin(c * 6) * 0.8]
      : looking
        ? [6, -7]
        : [9, 11 - speed * 3],
    other: [12, 11],
    lean: writing ? 0.12 : 0,
    tired: tiredness(m),
    ...(walking ? { walk: out * 5 } : {}),
    tool: (t) => {
      // The notes go with the other hand; the pencil with this one.
      if (writing)
        stroke(
          t,
          [
            [-1, 1],
            [3, -5],
          ],
          1.4,
          '#8a5a2c',
        );
    },
  });
  if (u > 0.4) {
    const k = crew.rider.size / 60;
    const f = u > 0.89 ? 1 : -1;
    const [px, py] = [x - 2 - out * 40 + f * 13 * k, y - 1 - 26 * k];
    block(ctx, quad([px - 5, py - 5], [px + 4, py - 6], [px + 5, py + 4], [px - 4, py + 5]), 0.9);
    const lines = clamp((u - 0.64) / 0.22) * 3;
    for (let i = 0; i < lines; i++)
      stroke(
        ctx,
        [
          [px - 3, py - 3 + i * 2.6],
          [px + 3, py - 3.4 + i * 2.6],
        ],
        0.6,
      );
  }
}

function moveArticles(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('articles');
  const turn = power(m.clock('skills')) * 1.4 + c * 0.45;
  // Paper runs from the roll, over the drums, to the knife.
  const roll: Point = [1176, 286];
  block(ctx, oval(...roll, 30), 1.3);
  for (const r of [24, 17, 10]) stroke(ctx, oval(...roll, r, r, turn, turn + 5.4), 0.7);
  dot(ctx, ...roll, 3);
  const web = curve([
    [1172, 256],
    [1120, 268],
    [1080, 288],
    [1044, 280],
    [1010, 310],
    [980, 340],
    [936, 346],
  ]);
  rod(ctx, web, 4.4);
  ctx.setLineDash([6, 4, 2, 5]);
  ctx.lineDashOffset = -turn * 24;
  stroke(ctx, web, 1);
  ctx.setLineDash([]);
  for (const [x, y, r, k] of [
    [1078, 314, 26, 1],
    [1030, 336, 22, -1.2],
    [1026, 294, 13, 2],
  ] as const) {
    cog(ctx, x, y, r, Math.round(r * 0.8), turn * k, r);
  }
  const { u } = round(c, 3.6);
  const pull = between(u, 0.2, 0.36) - between(u, 0.5, 0.8);
  // The knife comes down with the lever.
  stroke(
    ctx,
    [
      [934, 312],
      [934, 330 + pull * 14],
    ],
    3,
  );
  block(
    ctx,
    quad(
      [918, 326 + pull * 14],
      [950, 326 + pull * 14],
      [950, 336 + pull * 14],
      [918, 332 + pull * 14],
    ),
    1.2,
    '#7d93a388',
  );
  const lever: Point = [968 + pull * 20, 326 + pull * 8];
  stroke(ctx, [[976, 372], lever], 3, '#7d5c38');
  block(ctx, oval(...lever, 4), 1, '#b9694a');
  put(ctx, crew.printer, 1000, 390, {
    tired: tiredness(m),
    face: -1,
    hand: [1000 - lever[0], lever[1] - 352],
    other: [6, 14],
    lean: 0.12 - pull * 0.28,
  });
  // Each cut page drops onto the pile.
  const pile = 3;
  for (let i = 0; i < pile; i++) block(ctx, box(858 + (i % 2) * 2, 354 - i * 3, 40, 4), 0.8);
  const fall = between(u, 0.38, 0.62);
  if (u > 0.36 && u < 0.7)
    page(
      ctx,
      922 - fall * 42,
      340 + fall * 4 - Math.sin(fall * Math.PI) * 12,
      -1.4 * (1 - fall) - 0.2,
      0.95,
    );
}

/** The runner takes each page over to the post. He has never once been thanked. */
function moveBridge(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('articles');
  const { u: r } = round(c, 9);
  const there = clamp((r - 0.04) / 0.36);
  const again = clamp((r - 0.52) / 0.36);
  const running = (r > 0.04 && r < 0.4) || (r > 0.52 && r < 0.88);
  const share = there - again;
  // From the table in the press, over the bridge, to the hatch of the post.
  const way = curve([
    spot('articles', 852, 391),
    spot('articles', 812, 393),
    [790, 392],
    [742, 398],
    [690, 399],
  ]);
  const at = along(way, share);
  const home = r < 0.46;
  put(ctx, crew.runner, at.x, at.y, {
    face: home ? -1 : 1,
    hand: home ? [12, 1] : [9, 9],
    other: [-7, 10],
    lean: running ? 0.2 : 0,
    tired: tiredness(m),
    ...(running ? { walk: (home ? there : again) * 15 } : {}),
    ...(r < 0.44
      ? {
          tool: (t: Context) => {
            page(t, 3, -7, 0.12 + Math.sin(r * 60) * 0.1, 0.85);
          },
        }
      : {}),
  });
}

/** The chief engineer. He built all this and still likes to watch it run. */
function moveAbout(ctx: Context, m: Moment): void {
  const c = m.clock('about');
  const { n, u } = round(c, 13);
  const seen = m.notice('about');
  const { office } = m;
  const { here } = office;
  const alone = 1 - here;
  // The left hand stays with the coffee; the right one writes. In between, neither does anything.
  const sip = visit(u, 0.6, 0.67, 0.77, 0.84) * alone;
  const think = visit(u, 0.36, 0.4, 0.53, 0.57) * alone;
  const chin = n % 2 === 1 ? think : 0;
  const writing = here < 0.3 && (u < 0.35 || u > 0.86);
  // A line from left to right, back again, and the next one.
  const line = (c / 2.6) % 1;
  const along = line < 0.86 ? line / 0.86 : 1 - (line - 0.86) / 0.14;
  const pressed = writing && line < 0.86;
  const lift = writing ? (pressed ? 0 : 1) : 2.4;
  const page: Point = [
    11.6 + (writing ? along * 6 : 4),
    12.4 - lift * 0.6 + (pressed ? Math.sin(c * 9) * 0.22 : 0),
  ];
  const mix = (a: Point, b: Point, t: number): Point => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  // With somebody there he puts everything down. His right hand talks along; the left one shows
  // the way to the switch, or finds the cat.
  const talk = talking(office);
  const show = here * (office.topic === 'job' ? between(office.since, 0.3, 0.7) : 0);
  const pet = here * (office.topic === 'cat' ? between(office.since, 1, 1.4) : 0);
  const free = Math.max(show, pet);
  const lively: Point = [15 + Math.sin(c * 2.6) * 1.6, 10.6 - talk * (6 + Math.sin(c * 4.1) * 2.8)];
  const left = mix(
    mix([24, 13.4], [8.8, 1.4], sip),
    show > pet
      ? [-13.4, -5.4 + Math.sin(office.since * 5) * 0.5]
      : [-16.4 + Math.sin(office.since * 3.4) * 1.1, -3.3],
    free,
  );
  const wet = m.wet('about');
  moreOfficeMoving(ctx, c, 'wall');
  drawSwitch(ctx, office.pulled, wet);
  drawRoll(ctx, office, wet);
  if (pet === 0) drawGuest(ctx, office, m.now);
  const holding = here < 0.5;
  ctx.save();
  ctx.translate(760, 290.6);
  ctx.scale(1.16, 1.16);
  paintChief(ctx, {
    hand: mix(mix(page, [4.6, 2.4], chin), lively, here),
    other: left,
    shut: c % 4.7 < 0.13,
    talk: talk * Math.max(0, Math.sin(c * 13) * 0.6 + Math.sin(c * 7.3) * 0.5),
    nod:
      0.05 * (writing ? 1 : 0) * (1 - seen) +
      chin * 0.06 -
      sip * 0.09 -
      seen * 0.04 +
      talk * Math.sin(c * 3.1) * 0.03 -
      free * 0.05,
    ...(holding
      ? {
          tool: (t: Context) => {
            // A pencil, of course. The other one is still behind his ear.
            t.rotate(-chin * 1.1);
            block(t, quad([-1.6, 3.6], [2.2, -5.2], [3.2, -4.8], [-0.7, 4]), 0.6, '#c2963faa');
          },
        }
      : {}),
    ...(free < 0.05
      ? {
          cup: (t: Context) => {
            t.rotate(-sip * 0.35);
            mug(t, 1.2, 3.4, c, wet, 0.82, 1 - sip * 0.7);
          },
        }
      : {}),
  });
  ctx.restore();
  if (pet > 0) {
    // His arm comes from behind the cat, and only the hand lies on its head.
    drawGuest(ctx, office, m.now);
    if (pet > 0.6) block(ctx, oval(760 + left[0] * 1.16, 290.6 + left[1] * 1.16, 2.5), 1);
  }
  if (free >= 0.05) mug(ctx, 789.2, 310, c, wet, 0.95);
  // The pencil lies where he was writing.
  if (!holding)
    block(ctx, quad([772, 309.6], [780.6, 308], [780.8, 308.8], [772.2, 310.4]), 0.6, '#c2963faa');
}

function mug(ctx: Context, mx: number, my: number, t: number, wet: number, k = 1, steam = 1): void {
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(k, k);
  const [x, y] = [0, 0];
  stroke(ctx, oval(x + 4.6, y - 4, 2.6, 2.6, -1.5, 1.5), 1.3);
  block(
    ctx,
    quad([x - 4, y - 8.5], [x + 4, y - 8.5], [x + 3.6, y], [x - 3.6, y]),
    0.9,
    `#b9694a${alpha(0.12 + 0.36 * wet)}`,
  );
  ctx.globalAlpha *= steam;
  for (const k of [-1.4, 1.4])
    stroke(
      ctx,
      curve(
        [0, 1, 2, 3].map((i): Point => [
          x + k + Math.sin(t * 2 + i * 1.5 + k) * 1.4,
          y - 10 - i * 3.6,
        ]),
      ),
      0.6,
    );
  ctx.restore();
}

const clouds: { canvas: HTMLCanvasElement; w: number; h: number }[] = [];
/** The two clouds that stayed after the opening, hardly moving. */
function drawSky(ctx: Context, m: Moment): void {
  if (clouds.length === 0) {
    for (const [w, seed] of [
      [180, 26],
      [190, 33],
    ] as const) {
      const made = board((w + 20) * 4, w * 0.6 * 4);
      made.ctx.scale(4, 4);
      made.ctx.translate(10, 26);
      drawCloud(made.ctx, w, seed);
      clouds.push({ canvas: made.canvas, w: w + 20, h: w * 0.6 });
    }
  }
  // They come in from the sides as the others leave.
  const come = soft(m.now / 5);
  for (const [i, x, y] of [
    [0, -190 + Math.sin(m.now * 0.041) * 26, 468],
    [1, 1420 + Math.sin(m.now * 0.033 + 2) * 30, 386],
  ] as const) {
    const cloud = clouds[i];
    if (cloud)
      ctx.drawImage(
        cloud.canvas,
        x + (i ? 1 : -1) * (1 - come) * 300,
        y + Math.sin(m.now * 0.05 + i) * 6,
        cloud.w,
        cloud.h,
      );
  }
}

/** The press would have come down long ago, were it not for the balloon. */
function drawBalloon(ctx: Context, m: Moment): void {
  const [x, y] = [1252 + Math.sin(m.now * 0.31) * 7, 92 + Math.sin(m.now * 0.5) * 5];
  const hold = [
    spot('articles', 1222, 192),
    spot('articles', 1096, 160),
    spot('articles', 1250, 200),
  ];
  for (const [i, [hx, hy]] of hold.entries())
    stroke(
      ctx,
      curve([
        [x + (i - 1) * 9, y + 62],
        [(x + hx) / 2 + (i - 1) * 7, (y + 62 + hy) / 2 + 2],
        [hx, hy],
      ]),
      1.1,
    );
  const skin = curve(
    [
      [x, y - 58],
      [x + 40, y - 42],
      [x + 54, y - 6],
      [x + 38, y + 30],
      [x + 13, y + 56],
      [x - 13, y + 56],
      [x - 38, y + 30],
      [x - 54, y - 6],
      [x - 40, y - 42],
    ],
    true,
  );
  block(ctx, skin, 1.4, `#c98f86${Math.round(40 + 90 * m.notice('articles')).toString(16)}`);
  for (const k of [-0.62, -0.22, 0.22, 0.62])
    stroke(
      ctx,
      curve([
        [x + k * 8, y - 57],
        [x + k * 54, y - 6],
        [x + k * 36, y + 32],
        [x + k * 12, y + 56],
      ]),
      0.8,
    );
  // Patches, from the times it wasn't.
  for (const [px, py, a] of [
    [x - 26, y - 14, 0.2],
    [x + 24, y + 12, -0.3],
    [x + 8, y - 34, 0.1],
  ] as const) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a);
    block(ctx, box(-6, -5, 12, 10), 0.8, '#c9a56a66');
    for (const d of [-4, 0, 4])
      for (const e of [-6, 6])
        stroke(
          ctx,
          [
            [d, e - 1.6],
            [d, e + 1.6],
          ],
          0.6,
        );
    ctx.restore();
  }
  block(ctx, box(x - 12, y + 55, 24, 7), 1, '#7d5c3866');
}

const outing = 12;
/** Creeps up, stops dead, and is gone: how far along, and in what mood. */
function prowl(u: number): { at: number; pose: CatPose } {
  if (u < 0.42) return { at: soft(u / 0.42) * 0.34, pose: 'stalk' };
  if (u < 0.62) return { at: 0.34, pose: 'stalk' };
  return { at: 0.34 + clamp((u - 0.62) / 0.3) ** 0.8 * 0.66, pose: 'run' };
}
const small = 0.5;
/** Comes running, stays, and runs off again: from 0 to 1 and back to 0. */
const stay = (u: number, come = 0.1, leave = 0.9): number =>
  clamp(u / come) - clamp((u - leave) / (1 - leave));
/** The insides of the rooms Dürüm visits; behind their beams it is out of sight. */
const dens: Readonly<Record<string, readonly [number, number, number, number]>> = {
  projects: [440, 404, 706, 300],
  education: [876, 728, 382, 204],
  skills: [306, 712, 526, 220],
  about: [711, 232, 126, 106],
};
/** What Dürüm is up to. Nobody is told in advance, and nobody is asked. */
function drawCat(ctx: Context, m: Moment, where: 'inside' | 'outside'): void {
  const { n, u: all } = round(m.now, outing, 0.72);
  // Between two outings there is nothing to see, and time to wonder.
  if (all > 0.86 || m.visitor > 0.6 || busyInOffice(m.office)) return;
  const u = all / 0.86;
  const pick = Math.floor(random(n * 13 + 5)() * 9);
  const t = m.now;
  const show = (id: string | undefined, draw: () => void): void => {
    ctx.save();
    if (id) settle(ctx, id);
    const den = where === 'inside' && id ? dens[id] : undefined;
    if (den) {
      ctx.beginPath();
      ctx.rect(...den);
      ctx.clip();
    }
    draw();
    ctx.restore();
  };
  const cat = (
    x: number,
    y: number,
    pose: CatPose,
    face: 1 | -1 = 1,
    carry = false,
    size = small,
  ): void => {
    putCat(ctx, x, y, { pose, t, face, size, carry });
  };
  /** Runs along a line while on its way, and rests at its end. */
  const visitTo = (path: Path, rest: CatPose, face: 1 | -1, size = small): void => {
    const s = stay(u);
    const at = along(path, s);
    const back = u > 0.5;
    const right = Math.cos(at.angle) >= 0;
    if (s < 1) cat(at.x, at.y, 'run', right !== back ? 1 : -1, false, size);
    else cat(at.x, at.y, rest, face, false, size);
  };
  if (where === 'inside') {
    if (pick === 0) {
      // The big wheel moves; the big wheel must be stopped.
      const hunt = prowl(clamp(u / 0.4));
      const off = clamp((u - 0.86) / 0.14);
      show('projects', () => {
        if (u < 0.4) cat(424 + hunt.at * 124, 675, hunt.pose);
        else if (u < 0.86) cat(548, 675, 'bat');
        else cat(548 - off * 130, 675, 'run', -1);
      });
    } else if (pick === 1) {
      show('projects', () => {
        visitTo(
          curve([
            [1176, 688],
            [1136, 684],
            [1118, 640],
            [1092, 598],
            [1062, 600],
          ]),
          'sleep',
          1,
        );
      });
    } else if (pick === 2) {
      // A free ride, up to the part with the stamp; then very quickly somewhere else.
      const ride = clamp(u / 0.7);
      const jump = clamp((u - 0.7) / 0.06);
      const off = clamp((u - 0.76) / 0.2);
      show('education', () => {
        cat(
          1284 - ride * 180 + jump * 10 + off * 190,
          876 + jump * 42 - Math.sin(jump * Math.PI) * 18,
          jump === 0 ? 'sit' : 'run',
          jump === 0 ? -1 : 1,
        );
      });
    } else if (pick === 3) {
      show('skills', () => {
        visitTo(
          curve([
            [860, 720],
            [800, 726],
            [730, 742],
            [650, 738],
            [566, 740],
          ]),
          'sleep',
          1,
        );
      });
    } else if (pick === 4) {
      show('about', () => {
        visitTo(
          curve([
            [856, 300],
            [836, 288],
            [818, 276],
            [806, 285],
          ]),
          'loaf',
          -1,
          0.42,
        );
      });
    } else if (pick === 5 || pick === 6) {
      // The tin was standing far too close to the edge. It isn't any more.
      const walk = prowl(clamp(u / 0.36));
      const push = between(u, 0.46, 0.62);
      const fall = clamp((u - 0.62) / 0.07);
      const flee = clamp((u - 0.68) / 0.3);
      show('projects', () => {
        const [tx, ty] = [1128 + push * 9 + fall * 5, 470 + fall * fall * 218];
        ctx.save();
        ctx.translate(tx, ty - 6);
        ctx.rotate(fall * 4.4);
        block(ctx, box(-5, -6, 10, 12), 1, '#b9694a66');
        stroke(
          ctx,
          [
            [-5.6, -5],
            [5.6, -5],
          ],
          1.2,
        );
        ctx.restore();
        if (fall === 1 && u < 0.76)
          for (let i = 0; i < 5; i++)
            stroke(
              ctx,
              [
                [tx + Math.cos(i * 0.8 + 3.1) * 10, ty - 4 + Math.sin(i * 0.8 + 3.1) * 8],
                [tx + Math.cos(i * 0.8 + 3.1) * 17, ty - 4 + Math.sin(i * 0.8 + 3.1) * 14],
              ],
              1,
            );
        // From behind the bomb, and back behind the wheels.
        const flight = curve([
          [1112, 470],
          [980, 470],
          [866, 470],
          [820, 520],
          [760, 675],
          [430, 675],
        ]);
        if (u < 0.36) {
          ctx.beginPath();
          ctx.rect(872, 400, 270, 74);
          ctx.clip();
          cat(850 + walk.at * 262, 470, walk.pose);
        } else if (u < 0.46) cat(1112, 470, 'sit');
        else if (u < 0.68) cat(1112, 470, 'bat');
        else {
          const at = along(flight, flee);
          cat(at.x, at.y, 'run', -1);
        }
      });
    } else if (pick === 7) {
      // Today's page will be late.
      const way = curve([
        spot('articles', 838, 391),
        spot('articles', 812, 393),
        [790, 392],
        [742, 398],
        [686, 400],
      ]);
      const steal = prowl(clamp(u / 0.5));
      const at = along(way, steal.at);
      if (u < 0.5) {
        show(undefined, () => {
          ctx.beginPath();
          ctx.rect(704, 330, 150, 80);
          ctx.clip();
          cat(at.x, at.y, steal.pose, -1, steal.pose === 'run');
        });
      }
    }
    return;
  }
  if (pick === 8) {
    // Up from behind the office roof, a word with the birds, and down again.
    show('about', () => {
      ctx.beginPath();
      ctx.moveTo(690, 150);
      ctx.lineTo(800, 150);
      ctx.lineTo(800, 203);
      ctx.lineTo(690, 225);
      ctx.clip();
      const up = stay(u, 0.08, 0.92);
      const spring = prowl(clamp((u - 0.32) / 0.3));
      const x = 726 + (u < 0.32 ? 0 : spring.at * 48);
      cat(
        x,
        217 - (x - 726) * 0.2 + (1 - up) * 34,
        u < 0.32 ? 'sit' : u < 0.62 ? spring.pose : 'bat',
      );
    });
  }
}

const flight = curve([
  [820, 160],
  [900, 120],
  [1010, 84],
  [1130, 40],
  [1330, 20],
  [1620, -50],
]);
const homeward = curve([
  [-60, 150],
  [150, 96],
  [330, 120],
  [470, 90],
  [560, 60],
  [588, 92],
]);

function bird(
  ctx: Context,
  x: number,
  y: number,
  flap: number,
  face: 1 | -1,
  letter: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  if (letter) {
    stroke(
      ctx,
      [
        [2, 5],
        [3, 11],
      ],
      0.7,
    );
    block(ctx, box(-5, 11, 17, 11), 0.9);
    stroke(
      ctx,
      [
        [-5, 11],
        [3.5, 17],
        [12, 11],
      ],
      0.7,
    );
  }
  const wing = (k: number): void =>
    block(
      ctx,
      curve(
        [
          [-4, -1],
          [-9 * k - 4, -16 * flap],
          [-1, -18 * flap],
          [6, -2],
        ],
        true,
      ),
      0.9,
      '#7d93a333',
    );
  wing(1);
  block(
    ctx,
    curve(
      [
        [-15, 1],
        [-7, -4],
        [5, -6],
        [11, -4],
        [8, 3],
        [-3, 6],
      ],
      true,
    ),
    1.1,
    '#7d93a344',
  );
  block(
    ctx,
    [
      [10, -5],
      [17, -3],
      [10, -1.4],
    ],
    0.8,
    '#c2963faa',
  );
  wing(0.6);
  dot(ctx, 7.6, -3.4, 0.9);
  ctx.restore();
}

function moveContact(ctx: Context, m: Moment): void {
  const { crew } = people();
  const c = m.clock('contact');
  const { u } = round(c, 3.8);
  const reach = between(u, 0.1, 0.3) - between(u, 0.5, 0.7);
  const row = round(c, 3.8).n % 3;
  put(ctx, crew.sorter, 642, 300, {
    tired: tiredness(m),
    face: -1,
    hand: [12 + reach * 17, 2 - reach * (22 - row * 12)],
    other: [9, 13],
    lean: reach * 0.12,
    ...(u < 0.36
      ? {
          tool: (t: Context) => {
            block(t, box(-1, -6, 13, 9), 0.9);
            stroke(
              t,
              [
                [-1, -6],
                [5.5, -1],
                [12, -6],
              ],
              0.6,
            );
          },
        }
      : {}),
  });
  rod(
    ctx,
    [
      [520, 301],
      [700, 298],
    ],
    5,
    '#e7d3a8',
  );
}

/** The lens is told places of the whole drawing; rooms speak of their own. */
function watch(m: Moment, place: (x: number, y: number) => Point): void {
  lens.on = (px, py) => {
    const [x, y] = place(px, py);
    // Asking whether a place is seen also tells the pen whether anybody looks closely.
    const before = nib.steady;
    const seen = m.sees(x - 5, y - 5, 10, 10) && nib.scale > 0.75 && !nib.steady;
    nib.steady = before;
    return seen;
  };
}

/** Everything that happens in front of the walls. */
function drawAhead(ctx: Context, m: Moment): void {
  const { crew, keepers } = people();
  const inside = (id: string, draw: () => void): void => {
    ctx.save();
    settle(ctx, id);
    draw();
    ctx.restore();
  };
  // The winch on the lift tower turns only while the lift moves.
  inside('experience', () => {
    const { n, u } = round(m.clock('experience'), 9);
    const wind = (n + between(u, 0.02, 0.38)) * 11 * (n % 2 ? 1 : -1);
    for (const x of [350, 378])
      stroke(
        ctx,
        [
          [x, 246],
          [364, 222],
        ],
        2.6,
      );
    block(ctx, oval(364, 224, 14), 1.3, '#c2963f55');
    for (let i = 0; i < 4; i++)
      stroke(
        ctx,
        [
          [364, 224],
          [364 + Math.cos(wind + i * 1.57) * 12, 224 + Math.sin(wind + i * 1.57) * 12],
        ],
        1.1,
      );
    const grip: Point = [364 + Math.cos(wind) * 11, 224 + Math.sin(wind) * 11];
    const resting = u > 0.42;
    put(ctx, crew.winch, 334, 247, {
      hand: resting ? [8, 12] : [(grip[0] - 334) / 0.767, (grip[1] - 217) / 0.767],
      other: [12, 8],
      lean: resting ? 0 : 0.12,
      tired: tiredness(m),
    });
  });

  // The bird keeper on the roof of the office, and a letter on its way to somebody.
  const c = m.clock('contact');
  const { u: b } = round(c, 7.5);
  const lift = between(b, 0.16, 0.26);
  const [fx, fy] = spot('about', 798, 202);
  put(ctx, crew.falconer, fx, fy, {
    hand: [14, 2 - lift * 16 + between(b, 0.34, 0.5) * 12],
    other: [5, 14],
    lean: -lift * 0.1,
    tired: tiredness(m),
  });
  const wait: Point = [fx + 15, fy - 37 - lift * 13];
  if (b < 0.26) bird(ctx, wait[0], wait[1], 0.35 + Math.sin(c * 9) * 0.08, 1, true);
  else {
    const f = (b - 0.26) / 0.74;
    const at = along(flight, f ** 1.25);
    const free = soft(f * 9);
    bird(
      ctx,
      wait[0] + (at.x - wait[0]) * free,
      wait[1] + (at.y - wait[1]) * free,
      Math.sin(c * 17),
      1,
      true,
    );
  }
  // Answers do come back.
  const { u: h } = round(c, 13, 0.4);
  if (h < 0.62) {
    const at = along(homeward, h / 0.62);
    bird(ctx, at.x, at.y, Math.sin(c * 14 + 1), 1, false);
  }

  // Steam and smoke: more of it when there is something on the fire.
  const s = m.clock('skills');
  const heat = pressure(s);
  for (let j = 0; j < 9; j++) {
    const f = (s * 0.075 + j / 9) % 1;
    const r = (5 + f * 21) * 1.2 * (0.8 + heat * 0.35);
    ctx.globalAlpha = Math.min(1, f * 8) * (1 - f) * 0.8;
    const [px, py] = [462 - f * 96 + Math.sin(f * 6 + j) * 8, 126 - f * 62];
    block(ctx, oval(px, py, r, r * 0.76, 0, Math.PI * 2, j), 0.9, '#e4dccb55');
    stroke(ctx, oval(px + r * 0.15, py, r * 0.55, r * 0.4, j, j + 3.4), 0.7);
  }
  ctx.globalAlpha = 1;

  drawBalloon(ctx, m);
  if (m.sees(-140, 780, 460, 200)) drawCart(ctx, m);
  // A shirt and two socks that belong to nobody.
  for (const [i, x] of [404, 420, 436].entries()) {
    const wave = Math.sin(m.now * 1.4 + i) * 2;
    const y = 238 + (i === 1 ? 5 : 0);
    block(
      ctx,
      i === 1
        ? quad([x - 7, y], [x + 7, y], [x + 8 + wave, y + 18], [x - 7 + wave, y + 18])
        : quad(
            [x - 3, y],
            [x + 3, y],
            [x + 4 + wave, y + 13],
            [x + 7 + wave, y + 16],
            [x - 2 + wave, y + 16],
          ),
      0.9,
      i === 1 ? '#7d93a355' : '#b9694a55',
    );
  }
  if (m.sees(700, 300, 140, 50))
    inside('about', () => {
      watch(m, (x, y) => spot('about', x, y));
      moreOfficeMoving(ctx, m.clock('about'), 'desk');
    });
  drawCat(ctx, m, 'outside');

  for (const { id } of parts) {
    const { x, y, w, h } = signBox(id, m.name(id));
    if (m.sees(x - 150, y - 40, w + 300, h + 180))
      drawNameSign(ctx, id, m.name(id), m.notice(id), m.now, m.knocked(id));
  }
  for (const part of parts) {
    const { w, h, cx, cy } = part.gate;
    if (part.id !== 'about' && m.sees(cx - w, cy - h, w * 2 + 60, h * 2)) {
      inside(part.id, () => {
        gate(ctx, part, keepers[part.id], m);
      });
    }
  }
}

/** The way in: a door, a lever, and the keeper who decides. */
function gate(ctx: Context, part: Part, keeper: Engineer | undefined, m: Moment): void {
  const { x, y, w, h } = part.gate;
  const open = m.open(part.id);
  const notice = m.notice(part.id);
  const hole = isRound(part.id)
    ? oval(x + w / 2, y + h / 2, w / 2 - 1, h / 2 - 1)
    : box(x, y, w, h);
  // Light from the room behind it.
  ctx.save();
  trace(ctx, hole);
  ctx.clip();
  ctx.fillStyle = open > 0.02 ? '#f6e8c6' : '#ddd1b7';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  for (const k of [0.46, 0.38, 0.29, 0.2]) {
    ctx.fillStyle = '#fffaf03c';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w * k, h * k, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  stroke(ctx, closed(hole), 1.2);
  drawDoor(ctx, part.id, x, y, w, h, soft(open), 0.45 + 0.55 * Math.max(notice, open));
  // The lever, and the keeper beside it.
  const pull = m.pull(part.id);
  const foot: Point = [x + w + 11, y + h];
  const a = -0.5 + pull * 1.35;
  const top: Point = [foot[0] + Math.sin(a) * 23, foot[1] - Math.cos(a) * 23];
  stroke(ctx, [foot, top], 2.4, '#7d5c38');
  block(ctx, oval(...top, 3), 0.9, '#b9694a');
  block(ctx, oval(foot[0], foot[1], 5, 5, Math.PI, Math.PI * 2), 0.9, '#7d93a355');
  if (!keeper) return;
  const kx = foot[0] + 19;
  const u = keeper.size / 60;
  put(ctx, keeper, kx, y + h + 1, {
    face: -1,
    hand:
      pull > 0.02
        ? [(kx - top[0]) / u, (top[1] - (y + h - 39 * u)) / u]
        : [8 + notice * 3, 13 - notice * 6],
    other: [4, 14],
    lean: pull > 0.02 ? 0.05 - pull * 0.25 : 0,
    notice,
    tired: tiredness(m) * (1 - notice),
    gaze: m.gaze,
  });
}

function drawMoving(ctx: Context, m: Moment): void {
  const moves = {
    skills: moveSkills,
    education: moveEducation,
    projects: moveProjects,
    experience: moveExperience,
    articles: moveArticles,
    contact: moveContact,
    about: moveAbout,
  };
  for (const part of parts) {
    // Arms and paper reach a little beyond their own room.
    if (!m.sees(part.x - 60, part.y - 40, part.w + 120, part.h + 80)) continue;
    ctx.save();
    settle(ctx, part.id);
    watch(m, (x, y) => spot(part.id, x, y));
    moreMoving(ctx, part.id, m.clock(part.id));
    ctx.restore();
    watch(m, (x, y) => [x, y]);
    morePlumbMoving(ctx, part.id, m.clock(part.id));
    watch(m, (x, y) => spot(part.id, x, y));
    ctx.save();
    settle(ctx, part.id);
    moves[part.id as keyof typeof moves](ctx, m);
    ctx.restore();
  }
  moveBridge(ctx, m);
  drawCat(ctx, m, 'inside');
}

export const house: Scene = {
  width: 1560,
  height: 1000,
  parts,
  drawBack,
  drawFront,
  drawMoving,
  drawAhead,
  drawSky,
  pace: (now) => 0.55 + 0.45 * between(beansLeft(now), 0.1, 0.34),
  drawVisitor: peekingCat,
};
