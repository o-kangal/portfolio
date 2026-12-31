// The house as one picture, for browsers whose graphics card can't be used: the same lines and the
// same paint, on ordinary paper, with everybody standing still for a moment.
import { board, type Board } from './boards';
import { house } from './house';
import { nib, type Context } from './ink';
import { nobody } from './office';
import { black, paper, type Sheet } from './pen';
import type { Moment } from './scene';

export interface Wanted {
  /** Where the house stands on the page, and how large, in pixels of the screen. */
  w: number;
  h: number;
  x: number;
  y: number;
  k: number;
  names: Readonly<Record<string, string>>;
}
const port = globalThis as unknown as {
  onmessage: ((event: MessageEvent<Wanted>) => void) | null;
  postMessage: (message: ImageBitmap, transfer: Transferable[]) => void;
};
/** How much of the paint shows. */
const wet = 0.4;

let names: Wanted['names'] = {};
const moment: Moment = {
  now: 40,
  visitor: 0,
  gaze: undefined,
  office: nobody,
  name: (id) => names[id] ?? '',
  knocked: () => -1,
  clock: () => 21,
  notice: () => 0,
  pull: () => 0,
  open: () => 0,
  wet: () => wet,
  sees: () => true,
};

port.onmessage = ({ data: { w, h, x, y, k, names: called } }) => {
  names = called;
  const sheet = (): Board => {
    const made = board(w, h);
    made.ctx.setTransform(k, 0, 0, k, x, y);
    return made;
  };
  const over = (to: Context, from: Board, how: GlobalCompositeOperation, alpha = 1): void => {
    to.save();
    to.setTransform(1, 0, 0, 1, 0, 0);
    to.globalCompositeOperation = how;
    to.globalAlpha = alpha;
    to.drawImage(from.canvas, 0, 0);
    to.restore();
  };
  const page = sheet();
  page.ctx.save();
  page.ctx.setTransform(1, 0, 0, 1, 0, 0);
  page.ctx.fillStyle = paper;
  page.ctx.fillRect(0, 0, w, h);
  page.ctx.restore();
  // The smallest marks are left out, as they are from afar.
  const unseen = board(1, 1);
  const paint = sheet();
  const layer = (draw: (s: Sheet) => void): Board => {
    const ink = sheet();
    draw({ ink: ink.ctx, water: paint.ctx, fine: unseen.ctx });
    return ink;
  };
  const [back, front] = [layer(house.drawBack), layer(house.drawFront)];
  const lay = (ink: Board): void => {
    const both = sheet();
    over(both.ctx, ink, 'source-over');
    over(both.ctx, paint, 'multiply', wet);
    // Paint without anything to hold it is taken away again.
    over(both.ctx, ink, 'destination-in');
    over(page.ctx, both, 'source-over');
  };
  const live = (draw: (ctx: Context, m: Moment) => void): void => {
    page.ctx.strokeStyle = black;
    page.ctx.lineJoin = 'round';
    draw(page.ctx, moment);
  };
  nib.steady = true;
  live(house.drawSky);
  lay(back);
  live(house.drawMoving);
  lay(front);
  live(house.drawAhead);
  nib.steady = false;
  const picture = (page.canvas as unknown as OffscreenCanvas).transferToImageBitmap();
  port.postMessage(picture, [picture]);
};
