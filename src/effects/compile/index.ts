// Starts the compile effect on the home page, after the text is on screen. Nothing on the page
// depends on it: without WebGL or with reduced motion it stays a calm static background.
import { hubChanged, hubProgress, motionChanged } from '../hub';
import { backgroundOpened } from '../opening';
import { CompileEngine, type Palette } from './engine';
import {
  intro,
  modeFor,
  rampColours,
  scrollProgress,
  stageOf,
  stages,
  targetProgress,
} from './progress';
import { startNote } from './note';
import { startTuner } from './tuner';

const pausedKey = 'compile-effect-paused';

function palette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string): string => style.getPropertyValue(name).trim();
  return {
    paper: token('--surface-page'),
    ink: token('--text-strong'),
    accent: token('--accent-text'),
    ramp: rampColours.map((name) => token(`--effect-${name}`)),
  };
}

/** The page's own built HTML, line by line: what the "source" stage shows. */
const sourceLines = (): string[] =>
  document.documentElement.outerHTML
    .split('\n')
    .map((line) => line.replace(/\t/g, '  ').trimEnd())
    .filter((line) => line.trim() !== '');

export function startCompileEffect(root: HTMLElement): void {
  const canvas = root.querySelector('canvas');
  const hud = root.querySelector<HTMLElement>('[data-compile-hud]');
  const pause = root.querySelector<HTMLButtonElement>('[data-compile-pause]');
  if (!canvas || !hud || !pause) return;
  const html = document.documentElement;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A browser that would draw WebGL on the processor gets the static background: it manages a few
  // frames a second there and holds up the page.
  const gl = reducedMotion
    ? null
    : canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        failIfMajorPerformanceCaveat: true,
      });
  if (modeFor({ reducedMotion, webgl: gl !== null }) === 'static' || !gl) {
    html.classList.add('compile-static');
    backgroundOpened();
    return;
  }

  let engine: CompileEngine;
  try {
    engine = new CompileEngine(canvas, gl, palette(), sourceLines());
  } catch {
    html.classList.add('compile-static');
    backgroundOpened();
    return;
  }

  const steps = [...hud.querySelectorAll<HTMLElement>('[data-stage]')];
  let shown = '';
  // The intro runs on wall-clock time, so a slow device doesn't stretch it.
  const started = performance.now();
  let rewinding = false;
  engine.aim = () => {
    const progress = rewinding
      ? 0
      : targetProgress(
          (performance.now() - started) / 1000,
          hubProgress(scrollProgress(window.scrollY, html.scrollHeight, window.innerHeight)),
          engine.tuned.compiled,
        );
    const stage = stageOf(progress);
    if (stage !== shown) {
      shown = stage;
      for (const step of steps) {
        if (step.dataset['stage'] === stage) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      }
    }
    return progress;
  };

  let paused = localStorage.getItem(pausedKey) === '1';
  const run = (): void => {
    html.classList.toggle('motion-paused', paused);
    document.dispatchEvent(new Event(motionChanged));
    pause.textContent = (paused ? pause.dataset['play'] : pause.dataset['pause']) ?? '';
    if (paused || document.hidden) {
      engine.stop();
      engine.drawStill();
    } else {
      engine.start();
    }
  };
  pause.addEventListener('click', () => {
    paused = !paused;
    localStorage.setItem(pausedKey, paused ? '1' : '0');
    run();
  });
  document.addEventListener('visibilitychange', run);

  if (matchMedia('(pointer: fine)').matches) {
    addEventListener(
      'pointermove',
      (event) => engine.pointAt(event.clientX, event.clientY, event.pointerType === 'mouse'),
      { passive: true },
    );
    document.addEventListener('pointerleave', () => engine.pointAt(-1e4, -1e4, false));
  }
  // A click or tap anywhere sends a ring through the background; a paused effect stays still.
  addEventListener(
    'pointerdown',
    (event) => {
      if (engine.running && event.isPrimary) engine.rippleAt(event.clientX, event.clientY);
    },
    { passive: true },
  );
  // A paused effect still follows the scroll, one still frame at a time.
  addEventListener(
    'scroll',
    () => {
      if (!engine.running) engine.drawStill();
    },
    { passive: true },
  );

  document.addEventListener(hubChanged, () => {
    if (!engine.running) engine.drawStill();
  });

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      engine.resize();
      if (!engine.running) engine.drawStill();
    }, 160);
  });

  if (steps.length !== stages.length) throw new Error('the HUD must list every stage');
  canvas.hidden = false;
  hud.hidden = false;
  html.classList.add('compile-live');
  run();
  // The introduction follows the opening; a paused background has none, and a visitor who already
  // scrolls doesn't have to wait for it.
  setTimeout(backgroundOpened, paused ? 0 : intro.duration * 1000);
  addEventListener('scroll', backgroundOpened, { once: true, passive: true });
  const tuner = hud.querySelector<HTMLElement>('[data-compile-tuner]');
  const settings = hud.querySelector<HTMLButtonElement>('[data-compile-settings]');
  if (tuner && settings) startTuner(tuner, settings, engine);
  const note = hud.querySelector<HTMLElement>('[data-code-note]');
  const close = hud.querySelector<HTMLButtonElement>('[data-note-close]');
  if (note && close && settings) {
    startNote({
      note,
      close,
      settings,
      replays: hud.querySelectorAll<HTMLButtonElement>('[data-show-code]'),
      rewind: (on) => {
        rewinding = on;
        if (!engine.running) engine.drawStill();
      },
    });
  }
}
