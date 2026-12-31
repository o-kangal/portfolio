// What moves in the office while somebody is there: the switch, the paper that drops from the pipe,
// and Dürüm, who has heard its name.
import { paintCat } from './portrait';
import { curve, type Context, type Point } from './ink';
import { between, block, clamp, soft, stroke } from './live';
import { black, dot } from './pen';

/** What the drawing knows about the conversation. Times are in seconds. */
export interface Office {
  /** How much of a visitor is there, 0 to 1. */
  here: number;
  topic: string;
  /** Since the question, and since the switch was pulled. */
  since: number;
  pulled: number;
  /** Since the last visitor went, if a paper was left behind. */
  left: number;
}
export const nobody: Office = { here: 0, topic: '', since: 0, pulled: 1e6, left: 1e6 };
/** From afar colours are thin; they come when somebody looks. */
export const alpha = (share: number): string =>
  Math.round(Math.min(1, Math.max(0, share)) * 255)
    .toString(16)
    .padStart(2, '0');

/** After a visitor has gone: Dürüm comes, considers the paper, and it falls. In seconds. */
const tidy = { up: 2.6, push: 4.4, gone: 5.2, down: 7 } as const;
const tidying = ({ left, pulled }: Office): boolean =>
  pulled < 1e5 && left > tidy.up && left < tidy.down + 0.6;
/** Whether Dürüm is needed on the desk, and nowhere else. */
export const busyInOffice = (office: Office): boolean =>
  (office.here > 0 && office.topic === 'cat') ||
  (office.pulled < 1e5 && office.left < tidy.down + 1);

/** The plate the switch is on, and the mouth of the pipe, in the room before it leaned. */
export const plate = { x: 725, y: 268, w: 18, h: 28 } as const;
export const spout: Point = [716, 293];
const desk = 311;

/** How far down the switch is: quickly down, and slowly up again by itself. */
export const lowered = (pulled: number): number => soft(pulled / 0.16) - soft((pulled - 1.3) / 0.5);

export function drawSwitch(ctx: Context, pulled: number, wet: number): void {
  const down = lowered(pulled);
  const cx = plate.x + plate.w / 2;
  const pivot = plate.y + 18.2;
  // Seen from the front a lever gets short in the middle of its way.
  const y = pivot - Math.cos(down * Math.PI) * 6.6;
  for (const dx of [-3.4, 3.4])
    stroke(
      ctx,
      [
        [cx + dx * 0.8, pivot],
        [cx + dx, y],
      ],
      1.2 + 0.6,
      black,
    );
  for (const dx of [-2.7, 2.7]) dot(ctx, cx + dx, pivot, 1.1);
  block(
    ctx,
    [
      [cx - 5.6, y - 1.7],
      [cx + 5.6, y - 1.9],
      [cx + 5.7, y + 1.6],
      [cx - 5.5, y + 1.8],
    ],
    0.9,
    `#b9694a${alpha(0.1 + 0.62 * wet)}`,
  );
}

/** A rolled paper with a ribbon: out of the pipe, onto the desk, and a small bounce. */
export function drawRoll(ctx: Context, office: Office, wet: number): void {
  const { pulled, left } = office;
  const t = pulled - 0.42;
  if (t < 0 || pulled > 1e5 || (left < 1e5 && left > tidy.gone + 0.7)) return;
  // Pushed: along the desk, over its end, and down.
  const slide = left < 1e5 ? clamp((left - tidy.push) / 0.8) : 0;
  const drop = left < 1e5 ? clamp((left - tidy.gone) / 0.5) : 0;
  const fall = clamp(t / 0.34);
  const after = clamp((t - 0.34) / 0.4);
  const top = spout[1] - 1;
  const rest = desk - 3.1;
  const y = top + (rest - top) * fall * fall - Math.sin(after * Math.PI) * 2.6 * (1 - after * 0.4);
  const x = spout[0] + 1 + soft(t / 0.7) * 8;
  ctx.save();
  if (fall < 0.35) {
    // Only what has left the pipe can be seen.
    ctx.beginPath();
    ctx.rect(x - 20, spout[1] + 0.6, 40, 40);
    ctx.clip();
  }
  ctx.translate(x - slide * slide * 13, y + drop * drop * 40);
  ctx.rotate((1 - soft(t / 0.5)) * 1.5 - 0.06 - drop * 1.4);
  block(
    ctx,
    [
      [-8, -2.7],
      [8, -2.7],
      [8.4, 0],
      [8, 2.7],
      [-8, 2.7],
      [-8.4, 0],
    ],
    0.9,
    '#fffaf0',
  );
  stroke(
    ctx,
    curve([
      [7.9, -2.6],
      [6.6, 0],
      [7.9, 2.6],
    ]),
    0.6,
  );
  block(
    ctx,
    [
      [-1.4, -2.9],
      [1.4, -2.9],
      [1.4, 2.9],
      [-1.4, 2.9],
    ],
    0.6,
    `#b9694a${alpha(0.12 + 0.6 * wet)}`,
  );
  ctx.restore();
}

/** Up from behind the desk, and there it sits: when asked for, and when there is something to tidy. */
export function drawGuest(ctx: Context, office: Office, t: number): void {
  const called = office.topic === 'cat' && office.here >= 0.5;
  const tidies = tidying(office);
  if (!called && !tidies) return;
  const up = called
    ? soft((office.since - 0.35) / 0.5)
    : soft((office.left - tidy.up) / 0.6) - soft((office.left - tidy.down) / 0.5);
  if (up <= 0.01) return;
  const paw =
    tidies && !called
      ? soft((office.left - tidy.push + 0.5) / 0.35) - soft((office.left - tidy.push - 0.5) / 0.4)
      : 0;
  ctx.save();
  ctx.translate(called ? 740 : 744, desk + 0.6 + (1 - up) * 30);
  ctx.scale(called ? 0.56 : -0.56, 0.56);
  paintCat(ctx, { t, paw });
  ctx.restore();
}

/** How lively he talks: a little while after each question, then he listens. */
export const talking = ({ here, since, topic }: Office): number =>
  here * between(since, 0.25, 0.5) * (1 - between(since, topic ? 4.6 : 2.6, topic ? 5.2 : 3.1));
