// The order of the home page's opening: the background moves first; when it is done, the
// introduction compiles. It never waits for long.

/** The longest the introduction waits, in milliseconds, when the background never says so. */
export const longestWait = 4000;

let release: () => void = () => undefined;
const opened = new Promise<void>((resolve) => {
  release = resolve;
});

/** The background's opening is over, or there is none. */
export const backgroundOpened = (): void => release();

/** Resolves when the introduction may compile. */
export const introductionTurn = (): Promise<void> =>
  Promise.race([
    opened,
    new Promise<void>((resolve) => {
      setTimeout(resolve, longestWait);
    }),
  ]);
