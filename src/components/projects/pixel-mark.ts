// A small mirrored pixel pattern drawn from a project's name: its mark until it has a real logo.
// The same name always gives the same pattern, on every page and in every build.
import { rampColours } from '../../effects/compile/progress';

/** The pattern is this many cells wide and high; its left half is mirrored to the right. */
export const markSize = 7;

export interface MarkCell {
  x: number;
  y: number;
  colour: (typeof rampColours)[number];
}

/** FNV-1a: a small, stable hash. Not for security. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  return h;
}

/** The filled cells of a name's mark, in two neighbouring colours of the effect ramp. */
export function pixelMark(name: string): MarkCell[] {
  let state = hash(name) || 1;
  // xorshift32, seeded by the name.
  const next = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
  const first = Math.floor(next() * rampColours.length);
  const pair = [first, (first + 1) % rampColours.length].map((i) => rampColours[i] ?? 'cobalt');
  const half = Math.ceil(markSize / 2);
  const cells: MarkCell[] = [];
  for (let y = 0; y < markSize; y++) {
    for (let x = 0; x < half; x++) {
      const filled = next() < 0.55;
      const colour = pair[next() < 0.65 ? 0 : 1] ?? 'cobalt';
      if (!filled) continue;
      cells.push({ x, y, colour });
      if (x !== markSize - 1 - x) cells.push({ x: markSize - 1 - x, y, colour });
    }
  }
  return cells;
}
