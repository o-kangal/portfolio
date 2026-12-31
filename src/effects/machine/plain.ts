// The visit without a graphics card: one still picture whose doors can be entered all the same.
import { employ } from './hands';
import plainWorker from './plain.worker.ts?worker&url';
import type { Wanted } from './plain.worker';
import type { Part, Scene } from './scene';
import { startTalk } from './talk';

export function startPlain(root: HTMLElement, scene: Scene): Promise<void> {
  const place = root.querySelector<HTMLElement>('[data-stage]');
  const canvas = document.createElement('canvas');
  const paper = canvas.getContext('2d');
  if (!place || !paper) return Promise.resolve();
  place.append(canvas);
  root.dataset['plain'] = '';
  const { width, height, parts } = scene;
  const home = { k: 1, x: 0, y: 0 };

  const links = [...root.querySelectorAll<HTMLElement>('[data-part]')];
  const card = root.querySelector<HTMLElement>('[data-card]');
  const talk = startTalk(root, new AbortController().signal, () => undefined);
  const enter = ({ id, stay }: Part): void => {
    if (stay) talk.visit(true, document.activeElement?.matches(':focus-visible') === true);
    root.dataset['inside'] = id;
    root.toggleAttribute('data-arrived', !stay);
    root.toggleAttribute('data-away', true);
    for (const text of card?.querySelectorAll<HTMLElement>('[data-about]') ?? [])
      text.hidden = text.dataset['about'] !== id;
  };
  const leave = (): void => {
    const link = links.find((l) => l.dataset['part'] === root.dataset['inside']);
    delete root.dataset['inside'];
    talk.visit(false, false);
    root.removeAttribute('data-arrived');
    root.removeAttribute('data-away');
    link?.focus({ preventScroll: true });
  };
  for (const link of links) {
    const part = parts.find((p) => p.id === link.dataset['part']);
    if (part)
      link.addEventListener('click', () => {
        enter(part);
      });
  }
  place.addEventListener('click', (event) => {
    if (root.dataset['inside']) {
      leave();
      return;
    }
    const box = root.getBoundingClientRect();
    const x = (event.clientX - box.left - home.x) / home.k;
    const y = (event.clientY - box.top - home.y) / home.k;
    const part = parts.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
    if (part) enter(part);
  });
  for (const back of root.querySelectorAll('[data-back]')) back.addEventListener('click', leave);
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.dataset['inside']) leave();
  });

  const artist = employ(plainWorker);
  const draw = (): void => {
    const [w, h] = [root.clientWidth, root.clientHeight];
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    home.k = Math.min(w / width, h / height);
    home.x = (w - width * home.k) / 2;
    home.y = (h - height * home.k) / 2;
    root.style.setProperty('--k', String(home.k));
    root.style.setProperty('--x', `${String(home.x)}px`);
    root.style.setProperty('--y', `${String(home.y)}px`);
    const wanted: Wanted = {
      w: Math.round(w * ratio),
      h: Math.round(h * ratio),
      x: home.x * ratio,
      y: home.y * ratio,
      k: home.k * ratio,
      names: Object.fromEntries(
        links.map(({ dataset }) => [dataset['part'] ?? '', dataset['name'] ?? '']),
      ),
    };
    artist.postMessage(wanted);
  };
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(draw, 200);
  });
  draw();
  return new Promise((resolve) => {
    artist.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
      canvas.width = data.width;
      canvas.height = data.height;
      paper.drawImage(data, 0, 0);
      data.close();
      resolve();
    };
  });
}
