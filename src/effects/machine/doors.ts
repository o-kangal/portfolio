// Every part has a door of its own kind. Doors are drawn once with the real pen and the real
// paint, so they belong to the wall they are in, and then only moved.
import { board, type Board } from './boards';
import { box, nib, oval, random, type Context } from './ink';
import { quad } from './live';
import {
  dot,
  hair,
  planks,
  plating,
  shade,
  sketch,
  solid,
  tint,
  trace,
  within,
  type Sheet,
} from './pen';

type Kind = 'hatch' | 'barn' | 'shutter' | 'grille' | 'window' | 'sliding';
const kinds: Readonly<Record<string, Kind>> = {
  skills: 'hatch',
  projects: 'barn',
  articles: 'shutter',
  experience: 'grille',
  contact: 'window',
  education: 'sliding',
};

type Draw = (s: Sheet, w: number, h: number) => void;
const leaves: Readonly<Record<Kind, Draw>> = {
  // An iron lid on a hinge, with a wheel to turn.
  hatch: (s, w, h) => {
    const lid = oval(w / 2, h / 2, w / 2 - 3, h / 2 - 3);
    solid(s, lid, { seed: 5, width: 1.5, round: true, colour: tint.slate, strength: 1.3 });
    within(s, lid, () => {
      plating(s, box(0, 0, w, h), 6, 30);
      shade(s, quad([w * 0.55, 0], [w, 0], [w, h], [w * 0.4, h]), 7, {
        angle: 1,
        gap: 4,
        width: 0.5,
        shadow: true,
      });
    });
    for (let i = 0; i < 12; i++)
      dot(
        s.ink,
        w / 2 + Math.cos(i * 0.5236) * (w / 2 - 8),
        h / 2 + Math.sin(i * 0.5236) * (h / 2 - 8),
        1.4,
      );
    sketch(s.ink, oval(w / 2, h / 2, 13), 9, 2.1);
    for (let i = 0; i < 3; i++)
      sketch(
        s.ink,
        [
          [w / 2 - Math.cos(i * 1.05) * 13, h / 2 - Math.sin(i * 1.05) * 13],
          [w / 2 + Math.cos(i * 1.05) * 13, h / 2 + Math.sin(i * 1.05) * 13],
        ],
        10 + i,
        1.4,
      );
    dot(s.ink, w / 2, h / 2, 2.6);
  },
  // Old boards, a brace, and iron straps bent by somebody in a hurry.
  barn: (s, w, h) => {
    const leaf = quad([1, 2], [w - 1, 1], [w - 2, h - 1], [1, h - 2]);
    solid(s, leaf, { seed: 21, width: 1.3, colour: tint.earth, strength: 1.1 });
    planks(s, leaf, 22, w / 4.4);
    solid(s, quad([3, h - 14], [w - 9, 10], [w - 3, 15], [9, h - 8]), {
      seed: 26,
      width: 1,
      colour: tint.earth,
    });
    for (const y of [h * 0.1, h * 0.86]) {
      solid(s, quad([1, y], [w - 5, y + 1], [w - 5, y + 6], [1, y + 6.5]), {
        seed: 30 + y,
        width: 1,
        colour: tint.slate,
        strength: 1.3,
      });
      for (let i = 0; i < 4; i++) dot(s.ink, 6 + (i * (w - 16)) / 3, y + 3.4, 1.1);
    }
    sketch(s.ink, oval(w - 8, h * 0.52, 3, 4), 36, 1.6);
  },
  shutter: (s, w, h) => {
    const leaf = quad([1, 0], [w - 1, 0], [w - 1, h - 1], [1, h - 1]);
    solid(s, leaf, { seed: 41, width: 1.2, colour: tint.slate, strength: 1.2 });
    const chance = random(42);
    for (let y = 6; y < h - 6; y += 6) {
      sketch(
        s.ink,
        [
          [1, y + (chance() - 0.5)],
          [w - 1, y + (chance() - 0.5)],
        ],
        43 + y,
        0.8,
      );
      for (let i = 0; i < 9; i++) {
        const x = chance() * w;
        hair(s.fine ?? s.ink, x, y + 1.6, x + 5 + chance() * 12, y + 1.8, chance, 0.45);
      }
    }
    solid(s, box(2, h - 9, w - 4, 7), { seed: 60, width: 1.1, colour: tint.brass });
    sketch(
      s.ink,
      [
        [w / 2 - 9, h - 5],
        [w / 2 + 9, h - 5],
      ],
      64,
      2.4,
    );
  },
  // A folding grille: one can see the hall behind it.
  grille: (s, w, h) => {
    for (let i = -4; i < 12; i++) {
      const x = (i * w) / 4;
      within(s, box(0, 2, w, h - 4), () => {
        sketch(
          s.ink,
          [
            [x, 2],
            [x + h * 0.55, h - 2],
          ],
          70 + i,
          1,
        );
        sketch(
          s.ink,
          [
            [x + h * 0.55, 2],
            [x, h - 2],
          ],
          90 + i,
          1,
        );
      });
    }
    for (const x of [1.5, w / 2, w - 2])
      sketch(
        s.ink,
        [
          [x, 1],
          [x, h - 1],
        ],
        110 + x,
        1.8,
      );
    for (const y of [2, h - 3])
      sketch(
        s.ink,
        [
          [0, y],
          [w, y],
        ],
        120 + y,
        1.9,
      );
  },
  window: (s, w, h) => {
    const leaf = quad([1, 1], [w - 1, 2], [w - 1, h - 1], [1, h - 2]);
    solid(s, leaf, { seed: 131, width: 1.2, colour: tint.moss, strength: 1.2 });
    const inner = box(5, 6, w - 10, h - 12);
    solid(s, inner, { seed: 135, width: 0.8, colour: tint.moss });
    const chance = random(139);
    for (let y = 10; y < h - 8; y += 4.4) {
      hair(s.ink, 6, y, w - 6, y + 0.6, chance, 0.8);
      hair(s.fine ?? s.ink, 6, y + 1.5, w - 6, y + 2, chance, 0.45);
    }
    dot(s.ink, w - 4, h / 2, 1.6);
  },
  sliding: (s, w, h) => {
    const leaf = quad([1, 1], [w - 1, 1], [w - 1, h - 1], [1, h - 1]);
    solid(s, leaf, { seed: 151, width: 1.2, colour: tint.rust, strength: 0.9 });
    planks(s, leaf, 152, 12);
    solid(s, box(w * 0.24, h * 0.14, w * 0.52, h * 0.34), {
      seed: 156,
      width: 1.1,
      colour: tint.slate,
    });
    shade(s, box(w * 0.24, h * 0.14, w * 0.52, h * 0.34), 157, { angle: 0.8, gap: 3, width: 0.5 });
    sketch(
      s.ink,
      [
        [w * 0.5, h * 0.14],
        [w * 0.5, h * 0.48],
      ],
      158,
      1,
    );
    sketch(
      s.ink,
      [
        [w * 0.86, h * 0.5],
        [w * 0.86, h * 0.68],
      ],
      159,
      2.6,
    );
    for (const x of [8, w - 8]) dot(s.ink, x, h - 6, 2);
  },
};

interface Leaf {
  pale: HTMLCanvasElement;
  full: HTMLCanvasElement;
}
const drawn = new Map<string, Leaf>();

function leafOf(kind: Kind, w: number, h: number): Leaf {
  const near = nib.scale < 0.6;
  const key = `${kind}${near ? '-near' : ''}`;
  const known = drawn.get(key);
  if (known) return known;
  const sharp = near ? 9 : 3;
  const sheet = (scale: number): Board => {
    const made = board(w * scale, h * scale);
    made.ctx.scale(scale, scale);
    return made;
  };
  const [ink, water] = [sheet(sharp), sheet(2)];
  const before = nib.scale;
  nib.scale = near ? 0.42 : 1;
  leaves[kind]({ ink: ink.ctx, water: water.ctx }, w, h);
  nib.scale = before;
  const mixed = (strength: number): HTMLCanvasElement => {
    const { canvas, ctx } = sheet(sharp);
    ctx.drawImage(ink.canvas, 0, 0, w, h);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = strength;
    ctx.drawImage(water.canvas, 0, 0, w, h);
    return canvas;
  };
  const leaf = { pale: mixed(0.45), full: mixed(1) };
  drawn.set(key, leaf);
  return leaf;
}

/** Whether a part's opening is round. */
export const isRound = (id: string): boolean => kinds[id] === 'hatch';

/** The leaves of a door in its frame, `open` from 0 to 1; `wet` is how much of its paint shows. */
export function drawDoor(
  ctx: Context,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  open: number,
  wet: number,
): void {
  const kind = kinds[id];
  if (!kind) return;
  const pair = kind === 'barn' || kind === 'grille' || kind === 'window';
  const width = pair ? w / 2 : w;
  const leaf = leafOf(kind, width, h);
  const put = (): void => {
    ctx.drawImage(leaf.pale, 0, 0, width, h);
    if (wet < 0.46) return;
    ctx.save();
    ctx.globalAlpha = (wet - 0.45) / 0.55;
    ctx.drawImage(leaf.full, 0, 0, width, h);
    ctx.restore();
  };
  ctx.save();
  if (kind !== 'hatch') {
    trace(ctx, box(x, y, w, h));
    ctx.clip();
  }
  if (kind === 'hatch') {
    // The lid swings out on its left hinge.
    ctx.translate(x, y);
    ctx.scale(1 - open * 1.24, 1);
    put();
  } else if (kind === 'shutter') {
    ctx.translate(x, y - open * h);
    put();
  } else if (kind === 'sliding') {
    ctx.translate(x - open * w, y);
    put();
  } else {
    for (const k of [0, 1]) {
      ctx.save();
      // Barn doors roll aside; a grille folds up and shutters turn on their hinges.
      const fold = kind === 'barn' ? 1 : 1 - open * (kind === 'grille' ? 0.86 : 0.92);
      const slide = kind === 'barn' ? open * width : 0;
      if (k === 0) ctx.translate(x - slide, y);
      else ctx.translate(x + w + slide, y);
      ctx.scale(k === 0 ? fold : -fold, 1);
      put();
      ctx.restore();
    }
  }
  ctx.restore();
}
