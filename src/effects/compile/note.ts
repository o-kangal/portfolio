// Tells visitors that the code they saw is the page itself, and shows it to them again on request:
// the page turns back into its code and compiles anew (TASKS.md Task 9b). The note stays until the
// visitor closes it, and then for good.
import { introductionTurn } from '../opening';
import { reveal, revealTargets, showCode } from '../reveal';

const closedKey = 'compile-note-closed';

/** How long after the introduction has compiled the note appears, in milliseconds. */
const pause = 800;

/** The width global.css calls small. */
export const smallScreen = '(max-width: 40rem)';
/** Too low for the introduction and the note of the linear page. */
export const lowScreen = '(max-height: 52rem)';

/**
 * Whether the note would lie over the introduction and its buttons. The hub has room for both: it
 * places the introduction higher and draws the note as a thin strip.
 */
export const coversIntroduction = (hub: boolean, matches: (query: string) => boolean): boolean =>
  matches(smallScreen) || (!hub && matches(lowScreen));

/** Resolves once the visitor has scrolled past the element. */
const passed = (element: Element): Promise<void> =>
  new Promise((resolve) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => !entry.isIntersecting && entry.boundingClientRect.bottom <= 0)) {
        return;
      }
      observer.disconnect();
      resolve();
    });
    observer.observe(element);
  });

export interface NoteParts {
  note: HTMLElement;
  /** Every button that shows the code again: the note's and the one in the settings. */
  replays: Iterable<HTMLButtonElement>;
  close: HTMLButtonElement;
  /** Where the focus goes when the note closes under it. */
  settings: HTMLButtonElement;
  /** Tells the background to go back to its code, too, or to carry on. */
  rewind: (on: boolean) => void;
}

export function startNote({ note, replays, close, settings, rewind }: NoteParts): void {
  let playing = false;
  const replay = async (): Promise<void> => {
    if (playing) return;
    playing = true;
    rewind(true);
    await showCode(document);
    rewind(false);
    playing = false;
  };
  for (const button of replays) button.addEventListener('click', () => void replay());
  close.addEventListener('click', () => {
    settings.focus();
    note.hidden = true;
    localStorage.setItem(closedKey, '1');
  });

  if (localStorage.getItem(closedKey) === '1') return;
  const show = async (): Promise<void> => {
    await introductionTurn();
    await new Promise((resolve) => {
      setTimeout(resolve, reveal.duration * 1000 + pause);
    });
    const introduction = document.querySelector(revealTargets);
    const hub = document.documentElement.classList.contains('hub-on');
    if (introduction && coversIntroduction(hub, (query) => matchMedia(query).matches)) {
      await passed(introduction);
    }
    note.hidden = false;
  };
  void show();
}
