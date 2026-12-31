// What the page gets from the one who draws everything that stands still.
import type { Plate } from './plate';

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Finished {
  /** Its lines, behind what moves and in front of it. */
  back: Plate;
  front: Plate;
  /** All of its paint. */
  paint: ImageBitmap;
}
