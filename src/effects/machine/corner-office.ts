// The office for close views, with the tools the whole house was drawn with. What it has more of
// than other rooms are small things, not another hand.
import { oval } from './atelier';
import { moreOffice } from './details';
import { box, curve, type Path } from './ink';
import { write } from './letters';
import { black, brush, dot, hair, shade, sketch, solid, tint, type Sheet } from './pen';
import { chart, jars, plan } from './props';
import { random } from './ink';

const round = { round: true } as const;

/** What hangs on the wall; the lever of the switch is alive (`office.ts`). */
export function officeBack(s: Sheet): void {
  brush.near = true;
  const chance = random(5);
  // The slanting lines under every roof of this house.
  for (let x = 714; x < 826; x += 4.4)
    hair(s.ink, x, 236, x + 7 + chance() * 3, 242 + chance() * 3, chance, 0.6);
  for (let i = 0; i < 9; i++) {
    const [x, y] = [744 + chance() * 48, 250 + chance() * 50];
    hair(s.ink, x, y, x + 2 + chance() * 2, y + 0.3, chance, 0.4);
  }

  plan(s, 714, 242, 32, 24, 'house', 1504);
  // It has been corrected since: two wheels, and measures along the side.
  for (const [i, [x, y, r]] of (
    [
      [727.4, 257.6, 2.2],
      [731.4, 256.2, 1.5],
    ] as const
  ).entries()) {
    sketch(s.ink, oval(x, y, r), 1512 + i, 0.5);
    dot(s.ink, x, y, 0.4);
  }
  hair(s.ink, 717.4, 250, 717.2, 262, chance, 0.45);

  // The lamp, on its cord.
  sketch(
    s.ink,
    [
      [772, 235],
      [771.6, 240],
      [772, 245],
    ],
    1550,
    0.7,
  );
  solid(s, oval(772, 257, 3.2), { seed: 1552, width: 0.8, ...round, colour: tint.brass });
  solid(
    s,
    [
      [768.6, 245],
      [775.4, 245],
      [784.6, 255],
      [759.4, 255],
    ],
    { seed: 1551, width: 1.1, colour: tint.moss },
  );
  hair(s.ink, 761.6, 253.4, 782.4, 253.4, chance, 0.45);
  for (let i = 0; i < 4; i++) hair(s.ink, 775 + i * 0.6, 247, 777 + i * 1.8, 252.6, chance, 0.4);
  for (let i = 0; i < 5; i++) {
    const a = 0.5 + i * 0.53;
    hair(
      s.ink,
      772 + Math.cos(a) * 5,
      257.4 + Math.sin(a) * 5,
      772 + Math.cos(a) * 7,
      257.4 + Math.sin(a) * 7,
      chance,
      0.5,
    );
  }

  chart(s, 800, 238, 30, 24, 1530);
  jars(s, 796, 284, 38, 1540);

  // The pipe that brings the mail, and its gauge.
  const elbow: Path = [
    ...curve([
      [699, 274.6],
      [708, 274.4],
      [716.6, 277.4],
      [721, 284],
      [721.2, 293],
    ]),
    ...curve([
      [710.8, 293],
      [710.4, 287.6],
      [706.6, 285],
      [699, 284.8],
    ]),
  ];
  solid(s, elbow, { seed: 1708, width: 1.1, ...round, colour: tint.brass });
  sketch(
    s.ink,
    curve([
      [706, 277.4],
      [711, 277.6],
      [715.6, 280],
      [718, 285],
    ]),
    1709,
    0.5,
  );
  for (const [i, ring] of [box(704.6, 273, 3.8, 13.4), box(708.4, 289.6, 15, 4)].entries()) {
    solid(s, ring, { seed: 1710 + i * 3, width: 0.9, colour: tint.brass });
    for (const u of [0.16, 0.5, 0.84])
      dot(s.ink, i ? 708.4 + 15 * u : 706.5, i ? 291.6 : 273 + 13.4 * u, 0.5);
  }
  sketch(
    s.ink,
    [
      [713.4, 275],
      [713.4, 272],
    ],
    1720,
    1.2,
  );
  solid(s, oval(713.4, 269, 3.1), { seed: 1721, width: 0.8, ...round });
  sketch(
    s.ink,
    [
      [713, 269.6],
      [714.8, 267.6],
    ],
    1722,
    0.6,
  );
  for (let i = 0; i < 6; i++) {
    const a = 2.7 + i * 0.74;
    hair(
      s.ink,
      713.4 + Math.cos(a) * 2,
      269 + Math.sin(a) * 2,
      713.4 + Math.cos(a) * 2.6,
      269 + Math.sin(a) * 2.6,
      chance,
      0.45,
    );
  }

  // The switch.
  solid(s, box(725, 268, 18, 28), { seed: 1700, width: 1.1, colour: tint.slate, strength: 1.3 });
  for (const [x, y] of [
    [727.2, 270.2],
    [740.8, 270.2],
    [740.8, 293.8],
    [727.2, 293.8],
  ] as const)
    dot(s.ink, x, y, 0.6);
  write(s.ink, 'CV', 729.6, 271, 5.6, { seed: 1712, width: 1.15, colour: black });
  solid(s, box(731.4, 279.6, 5.2, 14), { seed: 1704, width: 0.7 });
  shade(s, box(731.4, 279.6, 5.2, 14), 1705, { gap: 1.1, width: 0.5, shadow: true });
  moreOffice(s, 'wall');
  brush.near = false;
}

/** The desk, and what has piled up on it. */
export function officeFront(s: Sheet): void {
  brush.near = true;
  const chance = random(6);
  // Boards below, unevenly wide, as on every bench in the house.
  solid(s, box(722, 318, 105, 21), { seed: 1562, width: 0.6, colour: tint.earth, strength: 0.7 });
  let x = 753;
  while (x < 824) {
    hair(s.ink, x, 319, x + 0.4, 339, chance, 1);
    if (chance() < 0.7)
      hair(s.ink, x + 3, 322 + chance() * 5, x + 3.2, 330 + chance() * 7, chance, 0.4);
    if (chance() < 0.5) hair(s.ink, x + 6, 320, x + 6, 326 + chance() * 6, chance, 0.4);
    dot(s.ink, x + 1.6, 321.6, 0.4);
    x += 8 + chance() * 4.6;
  }
  shade(s, box(750, 318, 76, 5), 1563, { angle: 0.8, gap: 3.2, width: 0.5, shadow: true });
  solid(s, box(722, 318, 27, 22), { seed: 1564, width: 1, colour: tint.earth });
  for (const y of [321, 331.4]) {
    sketch(
      s.ink,
      [
        [724, y],
        [747, y],
        [747, y + 8.6],
        [724, y + 8.6],
        [724, y],
      ],
      1568 + y,
      0.6,
    );
    solid(s, box(731.4, y + 1.6, 8, 2.6), { seed: 1570 + y, width: 0.45 });
    sketch(
      s.ink,
      curve([
        [733, y + 5.4],
        [735.4, y + 7.2],
        [737.8, y + 5.4],
      ]),
      1572 + y,
      0.8,
    );
    for (const [gx, gy] of [
      [725, 2],
      [741, 2.6],
      [725.6, 6],
      [739, 6.6],
    ] as const)
      hair(s.ink, gx, y + gy, gx + 3.6 + chance() * 2, y + gy + 0.2, chance, 0.4);
  }
  const top: Path = [
    [716, 312],
    [830, 309],
    [831, 317],
    [716, 320],
  ];
  solid(s, top, { seed: 1560, width: 1.25, colour: tint.earth });
  for (let i = 0; i < 16; i++) {
    const [gx, gy] = [718 + chance() * 92, chance() * 5.6];
    const y = 313 - (gx - 716) * 0.026 + gy;
    hair(s.ink, gx, y, gx + 7 + chance() * 15, y - 0.3, chance, 0.4);
  }
  sketch(s.ink, oval(752, 315.4, 1.9, 1), 1561, 0.45);

  // The screen, seen from its side of the desk, with a note that has been there for months.
  sketch(
    s.ink,
    [
      [805, 304],
      [805, 310],
    ],
    1578,
    2.2,
  );
  sketch(
    s.ink,
    [
      [797, 310],
      [813, 309.6],
    ],
    1579,
    1.6,
  );
  solid(
    s,
    [
      [794, 284],
      [816, 286],
      [816, 305],
      [794, 305],
    ],
    { seed: 1574, width: 1.1, colour: tint.slate, strength: 1.4 },
  );
  solid(
    s,
    [
      [797, 295.6],
      [802.4, 295.2],
      [802.8, 300.2],
      [797.4, 300.4],
    ],
    { seed: 1575, width: 0.5, colour: tint.brass },
  );
  for (const y of [297, 298.6]) hair(s.ink, 798.2, y, 801.6, y - 0.2, chance, 0.4);
  for (let i = 0; i < 4; i++) hair(s.ink, 809 + i * 1.4, 301.6, 809.2 + i * 1.4, 299, chance, 0.45);

  for (const [i, sheet] of (
    [
      [
        [771, 311],
        [783, 310.6],
        [785.4, 307],
        [774, 307.4],
      ],
      [
        [769, 311.2],
        [781, 311],
        [783, 306.6],
        [772, 306.8],
      ],
    ] as const
  ).entries())
    solid(s, sheet, { seed: 1580 + i * 5, width: 0.7 });
  for (let i = 0; i < 4; i++)
    hair(
      s.ink,
      772.8 - i * 0.5,
      307.8 + i * 0.8,
      781 - i * 0.5 - (i === 3 ? 4 : 0),
      307.6 + i * 0.8,
      chance,
      0.4,
    );
  moreOffice(s, 'desk');
  brush.near = false;
}
