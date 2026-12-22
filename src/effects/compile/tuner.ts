// The small code block whose values steer the compile effect (TASKS.md Task 9), in a panel that a
// button of the effect's bar opens. It stays open while the visitor clicks on the page, so the
// waves can be tried; the button or Esc closes it. Nothing is stored, so a reload starts from the defaults.
import type { CompileEngine } from './engine';
import { defaultTuned, tunedBy, tuning, type Tuned, type TuningName } from './progress';

export function startTuner(
  root: HTMLElement,
  button: HTMLButtonElement,
  engine: CompileEngine,
): void {
  const inputs = new Map<TuningName, HTMLInputElement>();
  for (const name of Object.keys(tuning) as TuningName[]) {
    const input = root.querySelector<HTMLInputElement>(`[data-tune="${name}"]`);
    if (!input) throw new Error(`the tuner must list ${name}`);
    inputs.set(name, input);
  }

  const apply = (values: Tuned): void => {
    for (const [name, input] of inputs) {
      input.valueAsNumber = values[name];
      const shown = input.nextElementSibling;
      if (shown) shown.textContent = input.value;
    }
    engine.tuned = values;
    if (!engine.running) engine.drawStill();
  };

  for (const [name, input] of inputs) {
    input.addEventListener('input', () => apply(tunedBy(engine.tuned, name, input.valueAsNumber)));
  }
  root.querySelector('[data-tune-reset]')?.addEventListener('click', () => apply(defaultTuned()));
  apply(engine.tuned);

  const show = (open: boolean): void => {
    root.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => show(root.hidden !== false));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || root.hidden) return;
    if (root.contains(document.activeElement)) button.focus();
    show(false);
  });
}
