// Hand lettering: every letter is a few pen strokes on a grid 4 wide and 6 high, written with the
// same unsteady pen as the rest of the drawing.
import { ink, random, type Context, type Point } from './ink';

const strokes: Readonly<Record<string, string>> = {
  A: '0,6 2,0 4,6|.8,4 3.2,4',
  B: '0,6 0,0 2.6,.2 3.2,1.5 2.4,2.8 0,3|2.4,2.9 3.7,4.3 2.8,5.8 0,6',
  C: '3.8,1 2.4,0 .6,1 0,3 .6,5 2.4,6 3.8,5',
  D: '0,6 0,0 2.4,.3 3.8,2 3.7,4.2 2.3,5.8 0,6',
  E: '3.6,0 0,0 0,6 3.7,6|0,3 2.8,3',
  F: '3.6,0 0,0 0,6|0,3 2.8,3',
  G: '3.7,1 2.3,0 .6,1 0,3 .6,5 2.4,6 3.8,5 3.8,3.4 2.4,3.4',
  H: '0,0 0,6|3.8,0 3.8,6|0,3 3.8,3',
  I: '2,0 2,6',
  J: '3,0 3,4.8 2,6 .7,5.8 0,4.8',
  K: '0,0 0,6|3.6,0 0,3.4|1.2,2.5 3.8,6',
  L: '0,0 0,6 3.6,6',
  M: '0,6 .3,0 2,3.4 3.8,0 4.1,6',
  N: '0,6 0,0 3.8,6 3.8,0',
  O: '2,0 .5,1 0,3 .5,5 2,6 3.5,5 4,3 3.5,1 2,0',
  P: '0,6 0,0 2.7,.2 3.6,1.7 2.7,3.2 0,3.4',
  Q: '2,0 .5,1 0,3 .5,5 2,6 3.5,5 4,3 3.5,1 2,0|2.5,4.4 4.1,6.4',
  R: '0,6 0,0 2.7,.2 3.5,1.6 2.6,3 0,3.2|1.7,3.2 3.8,6',
  S: '3.6,.9 2.2,0 .5,.7 .4,2.1 2,3 3.6,4 3.4,5.4 1.8,6 .1,5.1',
  T: '0,0 4,0|2,0 2,6',
  U: '0,0 .1,4.6 1.3,6 2.7,6 3.8,4.6 3.9,0',
  V: '0,0 2,6 4,0',
  W: '0,0 1,6 2.1,2.4 3.2,6 4.3,0',
  X: '0,0 3.8,6|3.8,0 0,6',
  Y: '0,0 2,3 3.9,0|2,3 2,6',
  Z: '.1,0 3.8,0 0,6 3.9,6',
  Ü: '0,0 .1,4.6 1.3,6 2.7,6 3.8,4.6 3.9,0|1.1,-1.6 1.3,-1.3|2.7,-1.6 2.9,-1.3',
  İ: '2,0 2,6|1.9,-1.6 2.1,-1.3',
  Ö: '2,0 .5,1 0,3 .5,5 2,6 3.5,5 4,3 3.5,1 2,0|1.1,-1.6 1.3,-1.3|2.7,-1.6 2.9,-1.3',
  Ş: '3.6,.9 2.2,0 .5,.7 .4,2.1 2,3 3.6,4 3.4,5.4 1.8,6 .1,5.1|1.9,6.4 2.4,7.2 1.5,7.6',
  Ç: '3.8,1 2.4,0 .6,1 0,3 .6,5 2.4,6 3.8,5|2.2,6.4 2.7,7.2 1.8,7.6',
  Ğ: '3.7,1 2.3,0 .6,1 0,3 .6,5 2.4,6 3.8,5 3.8,3.4 2.4,3.4|1.2,-1.7 2,-1.1 2.9,-1.7',
  '0': '2,0 .5,1 0,3 .5,5 2,6 3.5,5 4,3 3.5,1 2,0|3.2,1 .8,5',
  '1': '.8,1.2 2.2,0 2.2,6|.9,6 3.5,6',
  '2': '.2,1.3 1.7,0 3.5,1 3.2,2.6 0,6 3.9,6',
  '3': '.2,.6 2,0 3.4,1.2 1.6,2.8 3.7,4.4 2,6 0,5.3',
  '4': '2.9,6 2.9,0 0,4.2 4,4.2',
  '5': '3.5,0 .5,0 .3,2.6 2.4,2.3 3.7,4 2.4,6 .1,5.4',
  '6': '3.2,.2 1.1,1.5 .1,4 1.4,6 3.3,5.3 3.3,3.5 1.8,2.8 .2,4',
  '7': '0,0 3.8,0 1.4,6',
  '8': '2,2.8 .5,1.5 2,0 3.5,1.5 2,2.8 .2,4.5 2,6 3.8,4.5 2,2.8',
  '9': '.8,5.8 2.9,4.5 3.8,2 2.5,0 .7,.7 .6,2.5 2.2,3.2 3.7,2',
  '.': '1.8,5.8 2.1,6.1',
  ',': '2.1,5.5 1.5,7',
  '!': '2,0 1.9,4|1.9,5.7 2.1,6',
  '?': '.4,1.2 2,0 3.5,1.3 2,3 2,4.2|1.9,5.7 2.1,6',
  '-': '.6,3 3.4,3',
  '#': '1.3,.4 .8,5.6|3.2,.4 2.7,5.6|0,2 4,2|0,4 4,4',
  // Marks that mean nothing without the key.
  '1a': '0,1 4,1|2,1 2,5|.4,5 3.6,5',
  '2a': '2,.4 3.8,3 2,5.6 .2,3 2,.4|2,2.6 2.1,3.4',
  '3a': '0,.6 3.8,.6 0,5.4 3.8,5.4',
  '4a': '.2,5.6 .2,1 3.6,1 3.6,5.6|1.9,1 1.9,3.4',
  '5a': '0,3 4,3|2,.6 2,5.4|.6,1.4 3.4,4.6',
  '6a': '3.6,.6 .4,3 3.6,5.4|0,.6 0,5.4',
  '7a': '.4,4.8 1.2,1 2.2,4.8 3.2,1 4,4.8',
};

const parse = (key: string): Point[][] =>
  (strokes[key] ?? '').split('|').map((stroke) =>
    stroke.split(' ').map((pair) => {
      const [x = 0, y = 0] = pair.split(',').map(Number);
      return [x, y] as const;
    }),
  );
const glyphs = new Map(Object.keys(strokes).map((key) => [key, parse(key)]));
const secret = ['1a', '2a', '3a', '4a', '5a', '6a', '7a', '#', '?', '8', 'X', 'Z'];

/** A mark for one place of a locked text; it changes with `turn`. */
export const cipher = (place: number, turn: number): string =>
  secret[Math.floor(random(place * 97 + turn * 13 + 5)() * secret.length)] ?? '#';

export interface Hand {
  seed: number;
  width?: number;
  colour?: string;
  angle?: number;
}

export function glyph(
  ctx: Context,
  key: string,
  x: number,
  y: number,
  size: number,
  hand: Hand,
): void {
  const unit = size / 6;
  const a = hand.angle ?? 0;
  for (const [i, stroke] of (glyphs.get(key) ?? []).entries()) {
    ink(
      ctx,
      stroke.map(([gx, gy]) => [
        x + (gx * Math.cos(a) - gy * Math.sin(a)) * unit,
        y + (gx * Math.sin(a) + gy * Math.cos(a)) * unit,
      ]),
      {
        seed: hand.seed + i,
        width: hand.width ?? Math.max(1, size / 11),
        wobble: size / 38,
        ...(hand.colour ? { colour: hand.colour } : {}),
      },
    );
  }
}

/** The strokes of a letter, on its grid. */
export const strokesOf = (key: string): readonly (readonly Point[])[] => glyphs.get(key) ?? [];

export const advance = 0.92;

export function write(
  ctx: Context,
  text: string,
  x: number,
  y: number,
  size: number,
  hand: Hand,
): void {
  const chance = random(hand.seed);
  const a = hand.angle ?? 0;
  for (const [i, letter] of Array.from(text.toUpperCase()).entries()) {
    const d = i * size * advance;
    glyph(
      ctx,
      letter,
      x + d * Math.cos(a) + (chance() - 0.5) * size * 0.05,
      y + d * Math.sin(a) + (chance() - 0.5) * size * 0.1,
      size,
      { ...hand, seed: hand.seed + i * 17, angle: a + (chance() - 0.5) * 0.09 },
    );
  }
}
