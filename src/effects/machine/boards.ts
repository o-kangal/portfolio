// Something to draw on, on the page or away from it.
import type { Context } from './ink';

export interface Board {
  canvas: HTMLCanvasElement;
  ctx: Context;
}

export function board(w: number, h: number, name?: string): Board {
  const [width, height] = [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
  let canvas: HTMLCanvasElement;
  if (typeof document === 'undefined') {
    // A worker has no page. Its canvas draws alike, and nothing here uses the differences.
    canvas = new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement;
  } else {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    if (name) canvas.className = name;
  }
  // Away from the page the processor draws, so that the graphics card stays free for the page.
  const ctx = canvas.getContext('2d', { willReadFrequently: typeof document === 'undefined' });
  if (!ctx) throw new Error('no canvas');
  ctx.strokeStyle = '#2f2a26';
  ctx.lineCap = 'round';
  return { canvas, ctx };
}
