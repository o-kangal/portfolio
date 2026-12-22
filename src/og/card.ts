// The image a shared link shows (Open Graph, 1200×630), drawn at build: the page's title on paper,
// and code that turns into the pixels of the site's background toward the right.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import sharp, { type OverlayOptions } from 'sharp';

import { cardSize } from './size';

export interface Card {
  title: string;
  /** A short line above the title, such as the kind of page. */
  kicker: string;
  text: string;
  /** A screenshot file, shown on the right. */
  image?: string | undefined;
}

// The light values of src/styles/tokens.css; an image can't read custom properties.
const colour = {
  paper: '#f3efe5',
  raised: '#faf7f0',
  ink: '#1f1e1b',
  body: '#46443e',
  accent: '#b2350f',
  ramp: ['#4f6bed', '#2bb3a8', '#8fd18a', '#f7c548', '#f5936b', '#ec6a7e'],
} as const;

const require = createRequire(import.meta.url);
const fontFile = (name: string, subset: string, weight: number): Buffer =>
  readFileSync(
    require.resolve(`@fontsource/${name}/files/${name}-${subset}-${String(weight)}-normal.woff`),
  );
/** Each subset is a font of its own: Turkish letters come from the extended one. */
const fonts = [
  ['Text', 'bricolage-grotesque', 400],
  ['Text', 'bricolage-grotesque', 800],
  ['Mono', 'jetbrains-mono', 400],
  ['Mono', 'jetbrains-mono', 800],
].flatMap(([family, name, weight]) =>
  ['latin', 'latin-ext'].map((subset) => ({
    name: subset === 'latin' ? String(family) : `${String(family)} Ext`,
    data: fontFile(String(name), subset, Number(weight)),
    weight: weight as 400 | 800,
    style: 'normal' as const,
  })),
);

interface Node {
  type: string;
  props: { style: Record<string, string | number>; children?: Node[] | string };
}
const box = (style: Record<string, string | number>, children: Node[] | string = []): Node => ({
  type: 'div',
  props: { style: { display: 'flex', boxSizing: 'border-box', ...style }, children },
});

/** The same noise on every build, so an unchanged page keeps its image. */
function noise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Pixels in the colours of the background, dense at the right edge and gone before the text. */
function pixels(): string {
  const cell = 30;
  const rects: string[] = [];
  for (let y = 0; y < cardSize.height; y += cell) {
    for (let x = 0; x < cardSize.width; x += cell) {
      const across = x / cardSize.width;
      const density = Math.max(0, (across - 0.52) / 0.42);
      if (density === 0 || noise(x, y) > density ** 1.4) continue;
      const wave =
        5.6 - (y / cardSize.height) * 5 + (across - 0.75) * 2.4 + noise(y, x) * 1.2 - 0.6;
      const fill = colour.ramp[Math.min(5, Math.max(0, Math.floor(wave)))] ?? colour.paper;
      rects.push(
        `<rect x="${String(x)}" y="${String(y)}" width="${String(cell - 2)}" height="${String(cell - 2)}" fill="${fill}"/>`,
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${rects.join('')}</svg>`;
}

async function layer(node: Node): Promise<Buffer> {
  return Buffer.from(await satori(node as Parameters<typeof satori>[0], { ...cardSize, fonts }));
}

export async function drawCard({ title, kicker, text, image }: Card): Promise<Buffer> {
  const code = `<h1>${title}</h1> <p>${text}</p> `.repeat(24);
  const texture = await layer(
    box(
      {
        width: '100%',
        height: '100%',
        padding: '14px 0 0 14px',
        fontFamily: 'Mono, Mono Ext',
        fontSize: 17,
        lineHeight: 1.75,
        color: colour.ink,
        opacity: 0.1,
        wordBreak: 'break-all',
      },
      code,
    ),
  );
  const long = title.length > 26;
  const panel = await layer(
    box({ width: '100%', height: '100%', padding: 56 }, [
      box(
        {
          flexDirection: 'column',
          width: image ? 530 : 780,
          height: '100%',
          padding: '44px 48px',
          background: colour.raised,
          border: `3px solid ${colour.ink}`,
          borderRadius: 5,
          color: colour.ink,
        },
        [
          box({ fontFamily: 'Mono, Mono Ext', fontSize: 24, color: colour.accent }, kicker),
          box(
            {
              marginTop: 18,
              fontFamily: 'Mono, Mono Ext',
              fontWeight: 800,
              fontSize: long ? 50 : image ? (title.length > 12 ? 48 : 64) : 100,
              letterSpacing: '-0.05em',
              lineHeight: 1.08,
            },
            title,
          ),
          box(
            {
              marginTop: 28,
              fontFamily: 'Text, Text Ext',
              fontSize: image ? 29 : 34,
              lineHeight: 1.35,
              color: colour.body,
            },
            text,
          ),
          box({ marginTop: 'auto', fontFamily: 'Mono, Mono Ext', fontWeight: 800, fontSize: 28 }, [
            box({}, 'okangal.com'),
            box({ color: colour.accent }, '_'),
          ]),
        ],
      ),
    ]),
  );

  const layers: OverlayOptions[] = [{ input: texture }, { input: Buffer.from(pixels()) }];
  if (image) {
    const shot = await sharp(image)
      .resize({ width: 560 })
      .extend({ top: 3, bottom: 3, left: 3, right: 3, background: colour.ink })
      .toBuffer({ resolveWithObject: true });
    layers.push({
      input: shot.data,
      left: cardSize.width - 28 - shot.info.width,
      top: Math.round((cardSize.height - shot.info.height) / 2),
    });
  }
  layers.push({ input: panel });
  return sharp({ create: { ...cardSize, channels: 3, background: colour.paper } })
    .composite(layers)
    .png({ palette: true })
    .toBuffer();
}
