// Works out everything that moves, away from the page, so that the lens never waits for it.
import type { Drawn, Shapes, Situation } from './crew';
import { Geometry, stride } from './geometry';
import { house } from './house';
import { nib, type Context } from './ink';
import { black } from './pen';
import type { Moment } from './scene';
import type { Area } from './still';

const port = globalThis as unknown as {
  onmessage: ((event: MessageEvent<Situation>) => void) | null;
  postMessage: (message: Drawn, transfer: Transferable[]) => void;
};

const [sky, inside, outside, cat] = [
  new Geometry(),
  new Geometry(),
  new Geometry(),
  new Geometry(),
];
const numbers = new Map<HTMLCanvasElement, number>();

const overlap = (a: Area | undefined, x: number, y: number, w: number, h: number): boolean =>
  a !== undefined && x < a.x + a.w && x + w > a.x && y < a.y + a.h && y + h > a.y;

port.onmessage = ({ data: s }) => {
  const moment: Moment = {
    now: s.now,
    visitor: s.visitor,
    gaze: s.gaze,
    office: s.office,
    name: (id) => s.names[id] ?? '',
    knocked: (id) => (s.knock?.id === id ? s.knock.since : -1),
    clock: (id) => s.states[id]?.clock ?? 0,
    notice: (id) => s.states[id]?.notice ?? 0,
    pull: (id) => s.states[id]?.pull ?? 0,
    open: (id) => s.states[id]?.open ?? 0,
    wet: (id) => (0.3 + 0.7 * (s.states[id]?.spread ?? 0)) * s.painted,
    sees: (x, y, w, h) => {
      // The hand is unsteady only where somebody could see it.
      nib.steady = nib.scale > 0.75 && !overlap(s.under, x, y, w, h);
      return overlap(s.seen, x, y, w, h);
    },
  };
  nib.scale = s.nib;
  for (const [shapes, draw] of [
    [sky, house.drawSky],
    [inside, house.drawMoving],
    [outside, house.drawAhead],
  ] as const) {
    nib.steady = nib.scale > 0.75;
    const ctx = shapes.begin();
    ctx.strokeStyle = black;
    draw(ctx, moment);
  }
  const lens: Context = cat.begin();
  if (s.visitor > 0.01) {
    nib.steady = false;
    house.drawVisitor(lens, 0, 0, s.visitor, s.now, 1);
  }

  const pictures: { id: number; picture: ImageBitmap }[] = [];
  const pack = ({ data, count, batches }: Geometry): Shapes => ({
    data: data.slice(0, count * stride),
    count,
    batches: batches.map(({ image, from, count: n }) => {
      let id = image && numbers.get(image);
      if (image && id === undefined) {
        id = numbers.size;
        numbers.set(image, id);
        const picture = (image as unknown as OffscreenCanvas).transferToImageBitmap();
        pictures.push({ id, picture });
      }
      return { image: id, from, count: n };
    }),
  });
  const drawn: Drawn = {
    sky: pack(sky),
    inside: pack(inside),
    outside: pack(outside),
    cat: pack(cat),
    rehearsal: s.rehearsal,
    pictures,
  };
  port.postMessage(drawn, [
    ...[drawn.sky, drawn.inside, drawn.outside, drawn.cat].map(({ data }) => data.buffer),
    ...pictures.map(({ picture }) => picture),
  ]);
};
