// The conversation in the office: which question was asked, and whether the switch was pulled. The
// words are on the page already; this only shows the right ones, and tells the drawing about it.

export interface Talk {
  /** The question that is being answered; empty while he only says hello. */
  topic: string;
  /** When it was asked, and when the switch was pulled last, by the page's own clock. */
  asked: number;
  pulled: number;
  /** When the last visitor went. */
  left: number;
  /** Whether somebody is here to talk to. */
  open: boolean;
  /** The visitor comes in, or goes. */
  visit: (here: boolean, byKeyboard: boolean) => void;
}

/** How long after the switch the paper has landed and the download begins, in milliseconds. */
const falling = 950;

export function startTalk(root: HTMLElement, signal: AbortSignal, changed: () => void): Talk {
  const talk: Talk = {
    topic: '',
    asked: 0,
    pulled: -1e9,
    left: -1e9,
    open: false,
    visit(here, byKeyboard) {
      if (here === talk.open) return;
      talk.open = here;
      // Whatever was left on the desk has been seen to by then.
      if (here) talk.pulled = talk.left = -1e9;
      else talk.left = performance.now();
      root.toggleAttribute('data-talking', here);
      if (here) say('');
      if (here && byKeyboard) questions[0]?.focus({ preventScroll: true });
    },
  };
  const questions = [...root.querySelectorAll<HTMLElement>('[data-ask]')];
  const words = root.querySelector<HTMLElement>('.words');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const answers = [...root.querySelectorAll<HTMLElement>('[data-answer]')];
  const say = (topic: string): void => {
    talk.topic = topic;
    talk.asked = performance.now();
    const before = words?.offsetHeight ?? 0;
    for (const answer of answers) answer.hidden = answer.dataset['answer'] !== topic;
    // The bubble breathes in and out with what is said, and the boards go along.
    const after = words?.offsetHeight ?? 0;
    if (words && talk.open && before && before !== after && !still.matches)
      words.animate([{ height: `${String(before)}px` }, { height: `${String(after)}px` }], {
        duration: 380,
        easing: 'cubic-bezier(0.3, 0.9, 0.4, 1)',
      });
    for (const question of questions) {
      const now = question.dataset['ask'] === topic;
      if (now) question.dataset['asked'] = '';
      question.setAttribute('aria-pressed', String(now));
    }
    changed();
  };
  for (const question of questions)
    question.addEventListener(
      'click',
      () => {
        say(question.dataset['ask'] ?? '');
      },
      { signal },
    );

  const lever = root.querySelector<HTMLAnchorElement>('[data-switch]');
  let ready = false;
  lever?.addEventListener(
    'click',
    (event) => {
      const special = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (ready || special || still.matches || 'plain' in root.dataset) return;
      event.preventDefault();
      if (performance.now() - talk.pulled < falling + 400) return;
      talk.pulled = performance.now();
      changed();
      setTimeout(() => {
        ready = true;
        lever.click();
        ready = false;
      }, falling);
    },
    { signal },
  );
  return talk;
}
