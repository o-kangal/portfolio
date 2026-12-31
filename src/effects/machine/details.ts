// Small things, for whoever comes near. A few of them can be made out from afar; most are only
// there under the lens or on the way to a door, where each grows out of nothing by its own size.
import { oval } from './atelier';
import { box, curve, random, type Context, type Point } from './ink';
import { block, stroke } from './live';
import { brush, dot, hair, sketch, solid, tint, type Sheet } from './pen';
import {
  belt,
  counter,
  gauge,
  hatch,
  loose,
  near,
  piston,
  puff,
  rivets,
  run,
  spring,
  tiny,
  train,
  valve,
  wires,
} from './works';

/** A board that has been mended: a plate, and more nails than it takes. */
function mend(
  s: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  ink = false,
): void {
  if (ink) solid(s, box(x, y, w, h), { seed, width: 0.7, colour: tint.slate });
  else tiny(s, box(x, y, w, h), seed, tint.slate);
  for (const [u, v] of [
    [0.14, 0.18],
    [0.86, 0.18],
    [0.86, 0.82],
    [0.14, 0.82],
  ] as const)
    dot(ink ? s.ink : near(s), x + w * u, y + h * v, 0.42);
}
/** A parcel with string around it and somebody's address. */
function parcel(s: Sheet, x: number, y: number, w: number, h: number, seed: number): void {
  solid(s, box(x, y - h, w, h), { seed, width: 0.9, colour: tint.earth });
  const pen = near(s);
  const chance = random(seed);
  sketch(
    pen,
    [
      [x + w * 0.36, y - h],
      [x + w * 0.37, y],
    ],
    seed + 1,
    0.5,
  );
  sketch(
    pen,
    [
      [x, y - h * 0.46],
      [x + w, y - h * 0.5],
    ],
    seed + 2,
    0.5,
  );
  for (const k of [-1, 1])
    sketch(
      pen,
      curve([
        [x + w * 0.36, y - h],
        [x + w * 0.36 + k * 1.9, y - h - 1.6],
        [x + w * 0.36 + k * 0.5, y - h],
      ]),
      seed + 3 + k,
      0.4,
    );
  tiny(s, box(x + w * 0.5, y - h * 0.36, w * 0.4, h * 0.24), seed + 6, undefined, 0.35);
  for (const v of [0.29, 0.22])
    hair(pen, x + w * 0.55, y - h * v, x + w * 0.82, y - h * v, chance, 0.35);
}

const rooms: Record<string, (s: Sheet) => void> = {
  contact: (s) => {
    const pen = near(s);
    const chance = random(2200);
    // The post arrives by pipe: up along the pigeonholes, and off through the roof.
    run(
      s,
      [
        [624, 163],
        [624, 188],
        [632, 194],
        [632, 232],
      ],
      1.9,
      2201,
      tint.brass,
      true,
    );
    gauge(s, 624, 174, 3.4, 5.4, 2205, true);
    valve(s, 632, 212, 3, 2208, true);
    // A bell that rings when something is in it.
    sketch(
      s.ink,
      [
        [616, 204],
        [622, 204],
        [622, 208],
      ],
      2211,
      0.9,
    );
    solid(
      s,
      curve([
        [619, 216],
        [619.6, 211],
        [622, 208.4],
        [624.4, 211],
        [625.4, 216],
      ]),
      { seed: 2212, width: 0.8, colour: tint.brass },
    );
    dot(pen, 622, 217.2, 0.7);
    spring(s, [622, 204], [617, 199], 0.8, 4, 2213);
    // A name and a little flap wheel for every hole; some letters have waited for long.
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 5; c++) {
        const [x, y] = [535 + c * 16, 193 + r * 16.4];
        tiny(s, box(x + 4.6, y + 0.7, 5.4, 1.9), 2220 + r * 5 + c, undefined, 0.3);
        hair(pen, x + 5.4, y + 1.7, x + 9.2, y + 1.6, chance, 0.35);
        dot(pen, x + 1.4, y + 1.6, 0.32);
        dot(pen, x + 13.2, y + 1.6, 0.32);
        const luck = chance();
        if (luck < 0.34) {
          const [lx, ly] = [x + 2 + chance() * 3, y + 12.6];
          tiny(
            s,
            [
              [lx, ly],
              [lx + 1, ly - 6.6],
              [lx + 8, ly - 5.6],
              [lx + 7.4, ly],
            ],
            2250 + r * 5 + c,
            luck < 0.12 ? tint.rose : undefined,
            0.5,
          );
          sketch(
            pen,
            [
              [lx + 1, ly - 6.6],
              [lx + 4, ly - 3.6],
              [lx + 8, ly - 5.6],
            ],
            2280 + r * 5 + c,
            0.35,
          );
        } else if (luck > 0.88) {
          // Two eyes. Nobody has asked.
          for (const d of [5.6, 9]) {
            tiny(s, oval(x + d, y + 8, 1.2), 2310 + c + d, undefined, 0.4);
            dot(pen, x + d + 0.2, y + 8.1, 0.45);
          }
        } else if (luck > 0.74) loose(s, x + 7.4, y + 9, 2.4, 9, 2315 + r * 5 + c);
        else if (luck > 0.64)
          spring(s, [x + 3, y + 11.6], [x + 11.6, y + 11.4], 1.1, 6, 2318 + r + c);
      }
    // The sorter's machine: wheels under the shelf and a belt that brings what he asks for.
    solid(s, box(537, 278, 40, 14), { seed: 2330, width: 0.8, colour: tint.slate });
    tiny(s, box(539, 279.8, 36, 10.4), 2331, tint.bone, 0.45);
    rivets(s, [538, 279], [576, 279], 12);
    rivets(s, [538, 291], [576, 291], 12);
    for (const x of [579, 611])
      tiny(
        s,
        [
          [x - 1, 285],
          [x + 1, 285],
          [x + 1.6, 295],
          [x - 1.6, 295],
        ],
        2333 + x,
        tint.slate,
        0.5,
      );
    counter(s, 546, 293, 5, 2340);
    parcel(s, 584, 299.6, 13, 9, 2350);
    parcel(s, 599, 299, 10, 7, 2360);
    // Cards from people who got their answer.
    for (const [i, [x, y, a, colour]] of (
      [
        [637, 252, 0.08, tint.slate],
        [637.6, 262, -0.07, tint.moss],
      ] as const
    ).entries()) {
      const turn = ([px, py]: Point): Point => [
        x + px * Math.cos(a) - py * Math.sin(a),
        y + px * Math.sin(a) + py * Math.cos(a),
      ];
      tiny(s, box(0, 0, 11, 7.6).map(turn), 2370 + i, colour, 0.45);
      sketch(
        pen,
        curve([
          [1, 5.4],
          [3.4, 3],
          [5, 4.6],
          [7.4, 2.2],
          [10, 5],
        ]).map(turn),
        2372 + i,
        0.35,
      );
    }
    // Below the gallery: steam for the doors, with somebody's thumb on the pressure.
    run(
      s,
      [
        [536, 311],
        [602, 307.6],
        [610, 303.6],
        [672, 301.4],
      ],
      1.3,
      2380,
    );
    valve(s, 566, 309.4, 2.4, 2390);
    gauge(s, 590, 305.4, 2.6, 4.2, 2392);
    gauge(s, 640, 299.6, 2.4, 5.8, 2396);
    wires(
      s,
      [
        [618, 311],
        [634, 309.6],
        [650, 308.4],
      ],
      2400,
    );
    // The coats have pockets, and the pockets have things in them.
    for (const [i, x] of [645, 662, 679].entries()) {
      const y = 340 + (i % 2) * 2;
      sketch(
        pen,
        [
          [x - 5, y],
          [x - 0.4, y + 0.2],
          [x - 0.8, y + 4.6],
          [x - 4.6, y + 4.4],
          [x - 5, y],
        ],
        2410 + i,
        0.4,
      );
      for (let k = 0; k < 4; k++)
        tiny(s, oval(x + 1.8, 331 + k * 4.6, 0.6), 2413 + i * 4 + k, tint.brass, 0.3);
      sketch(
        pen,
        curve([
          [x - 4, 327],
          [x - 1, 329],
          [x + 3, 327.4],
        ]),
        2430 + i,
        0.4,
      );
      if (i === 0)
        tiny(
          s,
          [
            [x - 4, y + 0.6],
            [x - 3.4, y - 3],
            [x - 1, y - 2.6],
            [x - 1.2, y + 0.6],
          ],
          2434,
          tint.rose,
          0.35,
        );
      if (i === 1) {
        sketch(
          pen,
          [
            [x - 3, y + 0.4],
            [x - 3.2, y - 3.4],
          ],
          2436,
          0.9,
        );
        sketch(pen, oval(x - 3.2, y - 4.4, 1.1, 1.1, -0.9, 4), 2437, 0.7);
      }
      if (i === 2) loose(s, x - 2.6, y - 0.8, 1.7, 8, 2438);
    }
    hair(pen, 661, 311, 667, 305, chance, 0.7);
    for (let i = 0; i < 5; i++) hair(pen, 662.4 + i, 309.4 - i, 663.6 + i, 311 - i, chance, 0.35);
  },
  projects: (s) => {
    const pen = near(s);
    const chance = random(2500);
    // What it runs on can be seen through a window in its flank.
    hatch(s, 1082, 607, 17, 16, 2501, true);
    for (let i = 0; i < 9; i++)
      hair(pen, 1044 + i * 3.1, 644.6 - i * 0.5, 1045.2 + i * 3.1, 647.4 - i * 0.5, chance, 0.55);
    for (let i = 0; i < 7; i++)
      hair(pen, 1018 + i * 4, 634 + (i % 3) * 3, 1021 + i * 4, 632 + (i % 3) * 3, chance, 0.35);
    // Steam goes from its shoulder to the pressure gauge and out at the top.
    run(
      s,
      [
        [1030, 640],
        [1030, 628],
        [1040, 622],
      ],
      1.3,
      2510,
      tint.brass,
    );
    gauge(s, 1030, 623, 2.8, 4.6, 2515);
    run(
      s,
      [
        [1104, 612],
        [1108, 604],
        [1118, 603],
      ],
      1.2,
      2518,
      tint.brass,
    );
    spring(s, [1101, 632], [1113, 634], 1.4, 7, 2521);
    // Around the key it is polished by use, and marked by who forgot which way.
    for (let i = 0; i < 9; i++)
      hair(
        pen,
        1060 + Math.cos(i * 0.7) * 8.6,
        618 + Math.sin(i * 0.7) * 9,
        1060 + Math.cos(i * 0.7) * 10,
        618 + Math.sin(i * 0.7) * 10.4,
        chance,
        0.4,
      );
    sketch(
      pen,
      curve([
        [1053, 612],
        [1056, 608.6],
        [1061, 608],
      ]),
      2525,
      0.5,
    );
    sketch(
      pen,
      [
        [1059.4, 606.6],
        [1061.4, 608],
        [1059.6, 609.6],
      ],
      2526,
      0.5,
    );

    // Jars behind it: gears by size, springs, and one kept for luck.
    for (const [i, [x, y, r]] of (
      [
        [1023, 652, 2.2],
        [1027.6, 654, 1.6],
        [1021.6, 656.4, 1.7],
        [1043, 654.6, 2.4],
        [1047.4, 651.6, 1.6],
        [1048.6, 656, 1.8],
        [1078, 652, 1.7],
        [1076, 656, 2],
      ] as const
    ).entries())
      loose(s, x, y, r, 8 + (i % 3), 2530 + i, i % 2 ? tint.brass : tint.slate);
    // On the bench: oil, a vice, a spanner, what was left over.
    solid(
      s,
      [
        [1009, 661],
        [1009.6, 654.6],
        [1016, 654.4],
        [1016.8, 660.8],
      ],
      { seed: 2550, width: 0.8, colour: tint.rust },
    );
    sketch(
      s.ink,
      [
        [1012.6, 654.4],
        [1015.6, 649.6],
        [1020.4, 647.6],
      ],
      2551,
      0.8,
    );
    tiny(
      s,
      [
        [1053, 661],
        [1053, 657],
        [1056, 657],
        [1056, 652.4],
        [1059, 652.4],
        [1059, 657],
        [1062, 657],
        [1062, 652.4],
        [1065, 652.4],
        [1065, 661],
      ],
      2553,
      tint.slate,
      0.7,
    );
    sketch(
      pen,
      [
        [1065, 655],
        [1070, 655],
      ],
      2554,
      0.9,
    );
    sketch(
      pen,
      [
        [1070, 652.6],
        [1070, 657.4],
      ],
      2555,
      0.7,
    );
    sketch(
      pen,
      [
        [1087, 661],
        [1097, 660.4],
      ],
      2556,
      1.4,
    );
    for (const [x, k] of [
      [1086.4, -1],
      [1098, 1],
    ] as const)
      sketch(pen, oval(x, 660.7, 1.5, 1.2, k > 0 ? 0.8 : 3.8, k > 0 ? 5.6 : 8.6), 2557 + k, 0.8);

    // Under the bench runs what the bench runs on.
    run(
      s,
      [
        [1008, 676],
        [1052, 675],
        [1052, 684],
      ],
      1.7,
      2560,
      tint.rust,
    );
    valve(s, 1022, 675.6, 2.8, 2566);
    gauge(s, 1037, 671.8, 2.9, 5, 2568);
    hatch(s, 1066, 669, 19, 14, 2572);
    // Someone counts the days until it walks.
    for (let g = 0; g < 3; g++) {
      for (let i = 0; i < 4; i++)
        hair(pen, 1012 + g * 8 + i * 1.4, 681.4, 1012.2 + g * 8 + i * 1.4, 685.4, chance, 0.45);
      if (g < 2) hair(pen, 1011 + g * 8, 685, 1017.6 + g * 8, 681.8, chance, 0.45);
    }
    // A door for somebody very small, who has to be wound up as well.
    tiny(
      s,
      [
        ...curve([
          [1091, 684.6],
          [1091.4, 679.4],
          [1094.4, 677.4],
          [1097.4, 679.4],
          [1097.8, 684.2],
        ]),
      ],
      2580,
      tint.bone,
      0.7,
    );
    for (const d of [-0.9, 0.9]) dot(pen, 1094.4 + d, 681.4, 0.35);
    for (const k of [-1, 1])
      for (let i = 0; i < 2; i++)
        hair(pen, 1094.4 + k * 0.8, 682.6, 1094.4 + k * 2.8, 682.2 + i, chance, 0.28);
    sketch(
      pen,
      [
        [1096.4, 679.6],
        [1099, 677.8],
      ],
      2584,
      0.6,
    );
    sketch(pen, oval(1100, 677, 1, 0.8), 2585, 0.55);

    // The board that feeds it: fuses, a knife switch, and wires on porcelain.
    solid(s, box(1128, 634, 14, 20), { seed: 2590, width: 0.9, colour: tint.slate });
    gauge(s, 1135, 640, 3, 5.2, 2592);
    for (const x of [1131, 1135, 1139]) {
      tiny(s, box(x - 0.9, 645.4, 1.8, 4), 2595 + x, undefined, 0.4);
      dot(pen, x, 651.4, 0.4);
    }
    sketch(
      s.ink,
      curve([
        [1135, 654],
        [1133, 662],
        [1136, 670],
      ]),
      2600,
      0.8,
    );
    wires(
      s,
      [
        [1121, 607],
        [1132, 611],
        [1143, 608],
      ],
      2604,
      3,
    );
  },
};

/** The desks of the lift tower, floor by floor. */
const floors = [345, 452, 566] as const;
rooms['experience'] = (s) => {
  const pen = near(s);
  const chance = random(3100);
  for (const [i, y] of floors.entries()) {
    const x = 270 + (y - 262) * 0.045;
    // Speaking pipe and pressure, on every floor a little older.
    run(
      s,
      [
        [x + 70, y - 82],
        [x + 70, y - 34],
        [x + 66, y - 30],
      ],
      1.2,
      3110 + i * 40,
      i % 2 ? tint.rust : tint.brass,
      i === 0,
    );
    gauge(s, x + 58, y - 64, 3.4, 4.4 + i * 0.6, 3120 + i * 40, true);
    valve(s, x + 70, y - 54, 2.4, 3125 + i * 40);
    counter(s, x + 38, y - 57, 3, 3130 + i * 40);
    wires(
      s,
      [
        [x + 36, y - 70],
        [x + 50, y - 72],
      ],
      3135 + i * 40,
    );
    // Under the desk: a chest with works in it. On it: paper, a cup, a gear to play with.
    hatch(s, x + 40, y - 17, 18, 13, 3140 + i * 40);
    tiny(
      s,
      [
        [x + 33, y - 26],
        [x + 34, y - 28.4],
        [x + 42, y - 28.6],
        [x + 42.6, y - 26],
      ],
      3145 + i * 40,
      undefined,
      0.45,
    );
    for (let k = 0; k < 2; k++) hair(pen, x + 35, y - 27.8 + k, x + 41, y - 28 + k, chance, 0.35);
    loose(s, x + 66, y - 28.4, 2, 9, 3150 + i * 40);
    tiny(s, box(x + 28, y - 29.6, 2.8, 3.4), 3155 + i * 40, tint.rust, 0.45);
    rivets(s, [x - 2, y + 2], [x + 70, y - 1], 11, 0.32);
  }
};

/** The small things of one room, in the room's own, leaning frame. */
export function moreInside(s: Sheet, id: string): void {
  brush.near = true;
  rooms[id]?.(s);
  brush.near = false;
}
/**
 * The same for rooms whose machines take most of the wall. These hang plumb, however much the room
 * leans, so their places are those of the whole drawing.
 */
const plumb: Readonly<Record<string, (s: Sheet) => void>> = {
  skills: (s) => {
    const pen = near(s);
    const chance = random(3300);
    // Steam that has found another way: along the top, down, and into the boiler again.
    run(
      s,
      [
        [462, 743],
        [462, 730],
        [540, 728],
        [540, 741],
      ],
      1.9,
      3301,
      tint.slate,
      true,
    );
    gauge(s, 480, 725.4, 3.8, 5.2, 3310, true);
    valve(s, 512, 728.8, 3.2, 3315, true);
    spring(s, [576, 741], [576, 731], 1.5, 6, 3318);
    tiny(s, box(573.4, 727.6, 5.2, 3.4), 3319, tint.brass, 0.6);
    // What the boiler is doing inside, for those who insist.
    hatch(s, 560, 803, 24, 18, 3322, true);
    counter(s, 563, 824, 8, 3326);
    // A glass that shows the water.
    tiny(s, box(712, 756, 4.6, 27), 3330, undefined, 0.7);
    for (let i = 0; i < 9; i++)
      hair(pen, 713, 759 + i * 2.7, 713.8 + (i % 2) * 0.8, 759 + i * 2.7, chance, 0.35);
    tiny(s, box(713, 768, 2.6, 14), 3331, tint.slate, 0.3);
    gauge(s, 660, 768, 4, 4.8, 3334);
    // Plates that say what must not be done.
    for (const [i, [x, y]] of (
      [
        [430, 772],
        [604, 832],
        [452, 884],
      ] as const
    ).entries()) {
      tiny(s, box(x, y, 13, 6.6), 3340 + i, tint.brass, 0.5);
      for (const k of [2.2, 4]) hair(pen, x + 2, y + k, x + 10.6 - k * 0.6, y + k, chance, 0.4);
      for (const dx of [0.9, 12.1]) dot(pen, x + dx, y + 3.3, 0.3);
    }
    // By the beans: a mill, a scale, and yesterday's cup.
    tiny(
      s,
      [
        [352, 868],
        [364, 868],
        [362, 876],
        [354, 876],
      ],
      3350,
      tint.earth,
      0.6,
    );
    tiny(s, box(353.4, 876, 9.2, 7), 3351, tint.earth, 0.6);
    sketch(
      pen,
      [
        [358, 868],
        [358, 864],
        [364, 863],
      ],
      3352,
      0.7,
    );
    dot(pen, 364.6, 863, 0.8);
    for (const [i, x] of [311, 321, 330, 341, 356, 366].entries())
      hair(pen, x, 808 + (i % 2), x + 4.6, 808 + (i % 2), chance, 0.4);
    // Behind the man at the valve: tools in order of size, and what they fell out of.
    wires(
      s,
      [
        [752, 742],
        [778, 741],
        [806, 743],
        [832, 741],
      ],
      3360,
      3,
    );
    run(
      s,
      [
        [752, 860],
        [752, 905],
      ],
      1.5,
      3365,
      tint.rust,
    );
    valve(s, 752, 884, 2.8, 3368);
    for (const [i, h] of [9, 11, 13].entries()) {
      sketch(
        pen,
        [
          [772 + i * 4.4, 816],
          [772 + i * 4.4, 816 + h],
        ],
        3370 + i,
        0.9,
      );
      sketch(pen, oval(772 + i * 4.4, 814.4, 1.3, 1.3, -0.8, 4.1), 3374 + i, 0.8);
    }
    rivets(s, [768, 811.4], [786, 811], 7, 0.36);
    tiny(
      s,
      [
        [730, 916],
        [731, 922.6],
        [740, 922.6],
        [741, 916],
      ],
      3380,
      tint.slate,
      0.6,
    );
    for (let i = 0; i < 5; i++)
      tiny(s, oval(732 + i * 2, 915.4 - (i % 2) * 0.9, 1.2, 0.9), 3381 + i, tint.earth, 0.35);
  },
  education: (s) => {
    const pen = near(s);
    const chance = random(3400);
    // On the board, below what was taught: what is true.
    for (const [i, [x, y, r]] of (
      [
        [916, 797, 3.4],
        [924, 799.4, 2.4],
      ] as const
    ).entries()) {
      sketch(pen, oval(x, y, r), 3401 + i, 0.45);
      dot(pen, x, y, 0.4);
    }
    sketch(
      pen,
      [
        [932, 798],
        [946, 797],
        [943, 795],
        [946, 797],
        [943.4, 799],
      ],
      3404,
      0.45,
    );
    for (const x of [905, 911, 917]) tiny(s, box(x, 809.4, 4.4, 1.3), 3405 + x, undefined, 0.35);
    // Every tool has its outline and its number.
    for (let i = 0; i < 6; i++)
      tiny(s, box(1011.6 + i * 5.7, 757.4, 3.2, 2), 3410 + i, undefined, 0.3);
    // Drawers for screws by kind.
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 2; k++) {
        const [x, y] = [1084 + k * 21, 765 + r * 15];
        tiny(s, box(x, y, 9, 3), 3420 + r * 4 + k, undefined, 0.35);
        hair(pen, x + 1.4, y + 1.6, x + 6.8, y + 1.5, chance, 0.4);
      }
    // The clock that rings for lunch, with its pendulum.
    solid(s, box(966, 818, 20, 34), { seed: 3430, width: 0.9, colour: tint.earth });
    gauge(s, 976, 827, 6.6, 5.6, 3435, true);
    tiny(s, box(970, 836, 12, 13), 3438, undefined, 0.5);
    // Medals for parts that have passed.
    for (const [i, x] of [940, 948, 956].entries()) {
      tiny(
        s,
        [
          [x - 1.6, 828],
          [x + 1.6, 828],
          [x + 0.8, 834],
          [x - 0.8, 834],
        ],
        3445 + i,
        [tint.rust, tint.slate, tint.moss][i],
        0.4,
      );
      loose(s, x, 836.4, 2, 9, 3448 + i);
    }
    counter(s, 1052, 806, 6, 3455);
    rivets(s, [1036, 808], [1116, 812], 15, 0.4);
    spring(s, [1052, 822], [1052, 840], 1.7, 8, 3458);
    spring(s, [1088, 823], [1088, 841], 1.7, 8, 3459);
    // What moves the belt.
    run(
      s,
      [
        [930, 924],
        [930, 912],
        [1016, 916],
        [1016, 926],
      ],
      1.7,
      3460,
      tint.rust,
      true,
    );
    valve(s, 972, 914, 3, 3466, true);
    gauge(s, 996, 910, 3.4, 5, 3469);
    hatch(s, 1040, 901, 32, 18, 3472, true);
    counter(s, 1076, 906, 5, 3476);
    // To the right: air for the press, and somebody's lunch.
    run(
      s,
      [
        [1134, 852],
        [1164, 853],
        [1246, 857],
        [1246, 846],
      ],
      1.4,
      3480,
    );
    gauge(s, 1180, 848.6, 3.6, 4.4, 3485);
    valve(s, 1212, 855.4, 2.8, 3488);
    wires(
      s,
      [
        [1130, 846],
        [1150, 847],
        [1174, 846],
      ],
      3490,
    );
    for (let i = 0; i < 10; i++)
      hair(pen, 900 + i * 34.8, 877.8 + i * 1.18, 903 + i * 34.8, 877.9 + i * 1.18, chance, 0.5);
    tiny(
      s,
      [
        [1096, 921],
        [1097, 914],
        [1112, 914.6],
        [1112.6, 921.6],
      ],
      3495,
      tint.rust,
      0.6,
    );
    sketch(
      pen,
      curve([
        [1101, 914],
        [1104.6, 910.6],
        [1108.4, 914.4],
      ]),
      3496,
      0.6,
    );
  },
  articles: (s) => {
    const pen = near(s);
    const chance = random(3500);
    // Ink comes by pipe, and it is black.
    run(
      s,
      [
        [966, 262],
        [966, 292],
        [1000, 294],
      ],
      1.7,
      3501,
      tint.slate,
      true,
    );
    gauge(s, 984, 279, 4.2, 5, 3506, true);
    valve(s, 966, 276, 2.9, 3510, true);
    run(
      s,
      [
        [1246, 268],
        [1246, 330],
        [1240, 336],
        [1240, 372],
      ],
      1.6,
      3512,
      tint.slate,
    );
    valve(s, 1246, 300, 2.8, 3518);
    // Every sheet has a headline and a stamp; one is a drawing.
    for (const [i, x] of [976, 1000, 1024, 1048, 1072, 1096, 1120].entries()) {
      const y = 226 + (i < 3 ? i * 2.6 : 8 - Math.abs(i - 3) * 0.6);
      hair(pen, x, y, x + 9, y + 0.4, chance, 0.9);
      if (i % 3 === 1) loose(s, x + 6, y + 13, 1.9, 9, 3520 + i, tint.rust);
    }
    // Jars of ink and what drips from them.
    for (const [i, x] of [885, 896, 906, 918, 932, 942].entries()) {
      sketch(
        pen,
        curve([
          [x, 291 + i * 0.3],
          [x + 2, 290.4 + i * 0.3],
          [x + 4, 291.4 + i * 0.3],
          [x + 6, 290.8 + i * 0.3],
        ]),
        3530 + i,
        0.4,
      );
      if (i % 2) dot(pen, x + 3, 297 + i * 0.4, 0.4);
    }
    // Type, in its case: every letter twice, except the one that is needed.
    tiny(
      s,
      [
        [926, 350],
        [955, 352],
        [955, 368],
        [926, 366],
      ],
      3541,
      tint.earth,
      0.6,
    );
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 7; k++) {
        const [x, y] = [928 + k * 3.8, 351.6 + r * 3.8 + k * 0.26];
        hair(pen, x, y + 2.8, x + 3, y + 3, chance, 0.35);
        if ((r * 7 + k) % 5) hair(pen, x + 0.8, y + 0.6, x + 1.6 + chance(), y + 2.2, chance, 0.5);
      }
    // The press counts, strains and is held together.
    counter(s, 1040, 256, 6, 3550);
    rivets(s, [1010, 254], [1160, 266], 22, 0.42);
    spring(s, [1022, 270], [1022, 300], 1.8, 11, 3552);
    hatch(s, 966, 344, 24, 18, 3555, true);
    wires(
      s,
      [
        [962, 220],
        [980, 222],
        [1002, 223],
      ],
      3560,
    );
    tiny(
      s,
      [
        [884, 326],
        [896, 326.6],
        [896.4, 330],
        [884.4, 329.4],
      ],
      3565,
      tint.slate,
      0.5,
    );
    hair(pen, 890, 326, 890.6, 321, chance, 1);
    dot(pen, 890.8, 320.4, 0.9);
    for (let i = 0; i < 6; i++)
      dot(pen, 1186 + chance() * 48, 336 + chance() * 30, 0.2 + chance() * 0.3);
  },
};
export function morePlumb(s: Sheet, id: string): void {
  brush.near = true;
  plumb[id]?.(s);
  brush.near = false;
}
/** What moves in those rooms. */
export function morePlumbMoving(ctx: Context, id: string, t: number): void {
  if (id === 'skills') {
    train(
      ctx,
      [
        [567, 811, 4, 12, 1],
        [574.6, 813, 3.4, 10, -1.2, tint.slate],
        [580, 808.6, 2.6, 8, 1.4],
      ],
      t,
      true,
    );
    piston(ctx, 764, 906, 5, 15, t);
    piston(ctx, 771, 906, 5, 15, t, Math.PI);
    puff(ctx, 576, 726, t);
    puff(ctx, 540, 740, t, 0.5);
  } else if (id === 'education') {
    train(
      ctx,
      [
        [1048, 910.4, 5, 14, 1],
        [1057.4, 909, 4, 12, -1.1, tint.slate],
        [1065.6, 911, 4, 12, 1],
      ],
      t,
      true,
    );
    const a = Math.sin(t * 2.4) * 0.34;
    stroke(
      ctx,
      [
        [976, 834],
        [976 + Math.sin(a) * 11, 834 + Math.cos(a) * 11],
      ],
      0.6,
    );
    block(ctx, oval(976 + Math.sin(a) * 12, 834 + Math.cos(a) * 12, 1.8), 0.6, `${tint.brass}88`);
    puff(ctx, 1246, 844, t);
  } else if (id === 'articles') {
    train(
      ctx,
      [
        [972.6, 351, 3.6, 11, 1, tint.slate],
        [980, 353, 3.8, 12, -1],
        [986, 348.6, 2.4, 8, 1.5],
      ],
      t,
      true,
    );
    puff(ctx, 1000, 291, t);
  }
}
/** What was added to the timbers over the years. */
export function moreOutside(s: Sheet): void {
  brush.near = true;
  mend(s, 676.6, 296, 11, 8, 2700, true);
  mend(s, 511, 250, 8.4, 6.6, 2710);
  mend(s, 1052, 689.6, 12, 6, 2720);
  mend(s, 1022, 692, 7, 5, 2722);
  const pen = near(s);
  const chance = random(2730);
  rivets(s, [540, 316], [622, 312], 16, 0.3);
  // Initials, and a heart that somebody was teased about.
  sketch(
    pen,
    curve([
      [1100, 693.6],
      [1098.4, 691.6],
      [1099.4, 690.4],
      [1100.4, 691.6],
      [1101.4, 690.2],
      [1102.4, 691.4],
      [1100, 693.6],
    ]),
    2731,
    0.45,
  );
  for (let i = 0; i < 3; i++)
    hair(pen, 1104.4 + i * 1.4, 690.4, 1104 + i * 1.5, 693.2, chance, 0.4);
  brush.near = false;
}

/** The small things of the office, on its wall and on its desk. */
export function moreOffice(s: Sheet, where: 'wall' | 'desk'): void {
  const pen = near(s);
  const chance = random(where === 'wall' ? 2800 : 2900);
  if (where === 'wall') {
    // The cable of the switch, and the thinner pipe that knows when a paper has gone through.
    wires(
      s,
      [
        [741, 265.6],
        [751, 263],
        [756, 252],
        [756, 239],
      ],
      2801,
    );
    run(
      s,
      [
        [721, 279],
        [723, 272],
        [723, 266.6],
        [712.6, 265],
      ],
      0.9,
      2810,
    );
    valve(s, 706.4, 293, 2.6, 2815);
    // His lamp hangs from a pulley.
    tiny(s, oval(772, 239, 2.4), 2820, tint.brass, 0.55);
    dot(pen, 772, 239, 0.5);
    // A window onto the works behind the wall.
    hatch(s, 781, 262, 13, 17, 2830, true);
    counter(s, 781.6, 281, 5, 2835);
    // Jars: gears, springs, screws. Each has a word on its label.
    for (const [i, [x, y, w]] of (
      [
        [801.4, 276.2, 4.4],
        [812.8, 277.6, 5],
        [824.6, 278, 4.4],
      ] as const
    ).entries())
      sketch(
        pen,
        curve([
          [x, y],
          [x + w * 0.3, y - 0.5],
          [x + w * 0.6, y + 0.4],
          [x + w, y - 0.2],
        ]),
        2840 + i,
        0.35,
      );
    for (const [i, [x, y, r]] of (
      [
        [802, 281.6, 1.5],
        [805.6, 282, 1.3],
        [814, 282, 1.4],
      ] as const
    ).entries())
      loose(s, x, y, r, 8, 2845 + i);
    spring(s, [816, 282.4], [820, 281.6], 0.7, 4, 2850);
    const [rx, ry] = [833.2, 284];
    tiny(s, box(rx - 1.8, ry - 4.8, 3.6, 3.2), 2855, tint.moss, 0.5);
    tiny(s, box(rx - 1.4, ry - 7.4, 2.8, 2.3), 2856, tint.moss, 0.5);
    for (const d of [-0.65, 0.65]) {
      dot(pen, rx + d, ry - 6.3, 0.3);
      hair(pen, rx + d * 1.6, ry - 1.6, rx + d * 1.6, ry, chance, 0.6);
      hair(pen, rx + d * 2.8, ry - 4.4, rx + d * 4, ry - 2.6, chance, 0.45);
    }
    // The calendar turns its own pages, by a crank.
    sketch(
      pen,
      [
        [830, 244],
        [833, 244],
        [833, 248],
      ],
      2860,
      0.7,
    );
    dot(pen, 833, 248.4, 0.6);
    sketch(pen, oval(811.4, 258.2, 3.2, 2.8, 0.2, 6.9), 2861, 0.5);
    // Reminders on the plan, and on a string at the pipe.
    tiny(
      s,
      [
        [741, 255],
        [747.6, 254.4],
        [748.2, 260.6],
        [741.6, 261.2],
      ],
      2865,
      tint.brass,
      0.45,
    );
    for (const y of [256.6, 258.2]) hair(pen, 742.4, y, 746.4, y - 0.3, chance, 0.35);
    hair(pen, 713, 293.8, 712.4, 299, chance, 0.35);
    tiny(
      s,
      [
        [710, 299],
        [715, 298.6],
        [715.5, 302.6],
        [710.5, 303],
      ],
      2870,
      tint.bone,
      0.45,
    );
    for (const y of [300.2, 301.5]) hair(pen, 711.2, y, 714.2, y - 0.2, chance, 0.35);
    // Under the switch: what it does, for those who can read it.
    sketch(
      pen,
      [
        [738.6, 276.6],
        [738.6, 279],
        [737.8, 278],
        [738.6, 279],
        [739.4, 278],
      ],
      2875,
      0.35,
    );
    rivets(s, [727, 269.4], [741, 269.4], 6, 0.24);
    return;
  }
  // The desk is a machine as well: a hatch in its front, and pipes that go down into the house.
  hatch(s, 764, 322, 26, 15, 2901);
  run(
    s,
    [
      [797, 319],
      [797, 330],
      [806, 334],
      [806, 341],
    ],
    1.6,
    2905,
    tint.rust,
  );
  gauge(s, 806.4, 326, 3, 5.4, 2910);
  valve(s, 797, 325, 2.4, 2914);
  counter(s, 812, 330, 4, 2916);
  rivets(s, [752, 320.4], [826, 319], 18, 0.26);
  // Rings from many cups, crumbs, and a small heater for the mug.
  sketch(pen, oval(800, 313.4, 3.4, 1), 2920, 0.35);
  for (let i = 0; i < 6; i++)
    dot(pen, 764 + chance() * 20, 312.8 + chance() * 3, 0.14 + chance() * 0.14);
  tiny(
    s,
    [
      [785, 310],
      [795, 309.8],
      [795.6, 311.6],
      [784.6, 311.8],
    ],
    2922,
    tint.slate,
    0.5,
  );
  sketch(
    pen,
    curve([
      [795.4, 310.8],
      [799, 312],
      [801, 310],
    ]),
    2923,
    0.4,
  );
  // Round keys on stalks, as on a typewriter.
  tiny(
    s,
    [
      [803, 312],
      [818, 311.6],
      [820, 315.6],
      [804.4, 316],
    ],
    2925,
    tint.bone,
    0.45,
  );
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 7; k++)
      tiny(
        s,
        oval(805 + k * 1.95 + r * 0.45, 312.8 + r * 1.1 - k * 0.04, 0.62, 0.42),
        2926 + r * 7 + k,
        undefined,
        0.3,
      );
  // The screen has bolts, a knob, and says what screens say.
  for (const [x, y] of [
    [795, 285.6],
    [815, 287.2],
    [815, 303.8],
    [795, 303.8],
  ] as const)
    dot(pen, x, y, 0.4);
  for (let i = 0; i < 6; i++)
    hair(
      pen,
      797 + (i % 3) * 1.6,
      288.4 + i * 1.1,
      803 + chance() * 8,
      288.8 + i * 1.1,
      chance,
      0.35,
    );
  tiny(s, oval(818, 292, 1.5), 2950, tint.brass, 0.5);
  tiny(s, oval(818, 297, 1.5), 2951, tint.brass, 0.5);
  hair(pen, 818, 292, 818.8, 291, chance, 0.4);
  hair(pen, 818, 297, 817, 296.4, chance, 0.4);
  // Drawers: words on their labels, and a corner of paper that didn't fit.
  for (const y of [321, 331.4]) {
    sketch(
      pen,
      curve([
        [732.6, y + 3],
        [734.4, y + 2.6],
        [736, y + 3.2],
        [738, y + 2.8],
      ]),
      2955 + y,
      0.35,
    );
    dot(pen, 744.6, y + 4.4, 0.5);
    hair(pen, 744.6, y + 4.6, 744.6, y + 5.8, chance, 0.45);
    for (const x of [725.4, 745.8]) dot(pen, x, y + 1.2, 0.3);
  }
  tiny(
    s,
    [
      [727, 331.6],
      [728.4, 328.8],
      [731.4, 329.6],
      [731, 331.6],
    ],
    2970,
    undefined,
    0.4,
  );
  // A gear he has been missing since spring, and the screwdriver that was beside it.
  loose(s, 824, 311.4, 2.2, 10, 2975);
  sketch(
    pen,
    [
      [764, 314.4],
      [772, 314.2],
    ],
    2978,
    0.7,
  );
  tiny(
    s,
    [
      [758.6, 313.6],
      [764, 313.5],
      [764, 315.1],
      [758.6, 315.2],
    ],
    2979,
    tint.rust,
    0.45,
  );
}

/** The parts of all this that move; `id` is the room, `t` its own time. */
export function moreMoving(ctx: Context, id: string, t: number): void {
  if (id === 'contact') {
    train(
      ctx,
      [
        [544, 285, 4, 12, 1],
        [551.4, 284, 3.2, 10, -1.2, tint.slate],
        [558.4, 285.6, 3.6, 11, 1],
        [566, 284.6, 3.8, 12, -1, tint.slate],
        [572.6, 286.6, 2.6, 8, 1.4],
      ],
      t,
      true,
    );
    belt(ctx, [579, 284], [611, 284], 1.7, t, (x, y) => {
      block(
        ctx,
        [
          [x - 2.6, y - 3.8],
          [x + 2.6, y - 3.6],
          [x + 2.6, y - 0.2],
          [x - 2.6, y - 0.2],
        ],
        0.6,
      );
      stroke(
        ctx,
        [
          [x - 2.6, y - 3.8],
          [x, y - 1.8],
          [x + 2.6, y - 3.6],
        ],
        0.45,
      );
    });
    puff(ctx, 610, 302, t);
  } else if (id === 'projects') {
    train(
      ctx,
      [
        [1087, 612.4, 3, 9, 1],
        [1093.4, 612, 3, 9, -1, tint.slate],
        [1090.4, 618, 3.2, 10, 1.1],
      ],
      t,
      true,
    );
    train(
      ctx,
      [
        [1071.4, 675.4, 3.6, 11, 1, tint.slate],
        [1078.8, 675.8, 3.4, 10, -1.1],
      ],
      t,
    );
    puff(ctx, 1119, 602, t);
    puff(ctx, 1052, 674, t, 0.4);
  } else if (id === 'experience') {
    for (const [i, y] of floors.entries()) {
      const x = 270 + (y - 262) * 0.045;
      train(
        ctx,
        [
          [x + 45, y - 10.6, 2.8, 9, 1],
          [x + 50.4, y - 11, 2.6, 8, -1.1, tint.slate],
          [x + 54.6, y - 9, 2, 7, 1.4],
        ],
        t + i,
      );
    }
  }
}
/** The same for the office: behind its wall, and in the desk. */
export function moreOfficeMoving(ctx: Context, t: number, where: 'wall' | 'desk'): void {
  if (where === 'wall') {
    train(
      ctx,
      [
        [785, 266.6, 2.5, 8, 1],
        [789.8, 268.6, 2.4, 8, -1, tint.slate],
        [786.6, 273.6, 2.9, 9, 1],
      ],
      t,
      true,
    );
    puff(ctx, 706, 289, t);
  } else {
    train(
      ctx,
      [
        [770, 329, 4, 12, 1],
        [777.6, 327.4, 3.2, 10, -1.2, tint.slate],
      ],
      t,
    );
    piston(ctx, 785, 334.6, 4, 11, t);
    puff(ctx, 798.6, 318, t, 0.3);
  }
}
