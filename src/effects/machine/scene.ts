// What a drawing needs to be looked at through the lens.
import type { Context, Point } from './ink';
import type { Office } from './office';
import type { Sheet } from './pen';

export interface Part {
  id: string;
  /** Nobody goes through a door here: one comes near, stays and talks. */
  stay?: true;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The doors one enters by. */
  gate: {
    x: number;
    y: number;
    w: number;
    h: number;
    /** Its middle, in the whole drawing. */ cx: number;
    cy: number;
  };
}

/** The state of the world at one frame. */
export interface Moment {
  /** Seconds that pass the same for everyone. */
  now: number;
  /** How much of the cat is busy with the lens. */
  visitor: number;
  /** Seconds lived by a part: they pass faster while someone is watching it. */
  clock: (id: string) => number;
  /** How much its keeper has noticed the visitor. */
  notice: (id: string) => number;
  /** How far its lever is pulled, and how far its doors are open. */
  pull: (id: string) => number;
  open: (id: string) => number;
  /** How much of its paint shows. */
  wet: (id: string) => number;
  /** Whether a stretch of the drawing is in the picture at all. */
  sees: (x: number, y: number, w: number, h: number) => boolean;
  /** What is going on between the chief and a visitor. */
  office: Office;
  /** Seconds since somebody knocked on its sign; below zero if nobody has. */
  knocked: (id: string) => number;
  /** What a part is called, in the language of the page. */
  name: (id: string) => string;
  /** Where the visitor is looking. */
  gaze: Point | undefined;
}

export interface Scene {
  width: number;
  height: number;
  parts: readonly Part[];
  /** Still, behind and in front of what moves. */
  drawBack: (s: Sheet) => void;
  drawFront: (s: Sheet) => void;
  /** Behind everything. */
  drawSky: (ctx: Context, m: Moment) => void;
  /** Moving, inside the rooms and outside them. */
  drawMoving: (ctx: Context, m: Moment) => void;
  drawAhead: (ctx: Context, m: Moment) => void;
  /** How fast the crew works; 1 is wide awake. */
  pace: (now: number) => number;
  /** Somebody climbs onto the lens when it has been still for a while. */
  drawVisitor: (ctx: Context, x: number, y: number, up: number, t: number, size: number) => void;
}
