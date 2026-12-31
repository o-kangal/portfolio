// What the page and the one who works out everything that moves say to each other.
import type { Point } from './ink';
import type { Office } from './office';
import type { Area } from './still';

/** How things stand at one moment. */
export interface Situation {
  now: number;
  visitor: number;
  painted: number;
  gaze: Point | undefined;
  names: Readonly<Record<string, string>>;
  office: Office;
  /** The sign that was knocked on last, and how many seconds ago. */
  knock: { id: string; since: number } | undefined;
  /** What is in the picture, and what is under the lens. */
  seen: Area;
  under: Area | undefined;
  /** How thick the pen is. */
  nib: number;
  /** Only a rehearsal: it makes the pictures a door will need, and nobody looks at the rest. */
  rehearsal: boolean;
  states: Readonly<
    Record<string, { clock: number; notice: number; pull: number; open: number; spread: number }>
  >;
}

/** Triangles, and the number of the picture each stretch of them shows. */
export interface Shapes {
  data: Float32Array;
  count: number;
  batches: readonly { image: number | undefined; from: number; count: number }[];
}
export interface Drawn {
  sky: Shapes;
  inside: Shapes;
  outside: Shapes;
  cat: Shapes;
  rehearsal: boolean;
  /** Pictures that haven't been sent before. */
  pictures: readonly { id: number; picture: ImageBitmap }[];
}
