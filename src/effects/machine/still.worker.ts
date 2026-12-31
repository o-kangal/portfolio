// Draws everything that stands still, once, away from the page, so that nobody waits for it.
import { board } from './boards';
import { house } from './house';
import type { Sheet } from './pen';
import { Burin, Engraving, type Plate } from './plate';
import type { Finished } from './still';

const port = globalThis as unknown as {
  postMessage: (message: Finished, transfer: Transferable[]) => void;
};
/** Paint is soft, but in the office one looks at it from close by for a while. */
const detail = 2;
const water = board(house.width * detail, house.height * detail);
water.ctx.scale(detail, detail);
const plate = (draw: (s: Sheet) => void): Plate => {
  const on = new Engraving();
  draw({ ink: new Burin(on, false).pen, fine: new Burin(on, true).pen, water: water.ctx });
  return on.finish();
};
const [back, front] = [plate(house.drawBack), plate(house.drawFront)];
const paint = (water.canvas as unknown as OffscreenCanvas).transferToImageBitmap();
port.postMessage({ back, front, paint }, [
  back.corners,
  back.order.buffer,
  front.corners,
  front.order.buffer,
  paint,
]);
