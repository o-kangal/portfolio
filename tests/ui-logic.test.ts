import { describe, expect, it } from 'vitest';

import { coversIntroduction, lowScreen, smallScreen } from '../src/effects/compile/note';
import { formatCvDate, formatPeriod } from '../src/lib/dates';
import { dismissKey, prefers, showLanguageSuggestions } from '../src/lib/language-suggestion';

describe('CV dates', () => {
  it('write a month as the locale abbreviates it, and a year as it is', () => {
    expect(formatCvDate('2022-12', 'en')).toBe('Dec 2022');
    expect(formatCvDate('2022-12', 'tr')).toBe('Ara 2022');
    expect(formatCvDate('2014', 'tr')).toBe('2014');
  });

  it('end an open period with the word for present', () => {
    expect(formatPeriod('2021-09', undefined, 'en', 'present')).toBe('Sep 2021 – present');
    expect(formatPeriod('2014', '2021', 'tr', 'günümüz')).toBe('2014 – 2021');
  });
});

/** A suggestion box as the script sees it, without a DOM. */
function fakeBox(locale: string) {
  let onDismiss = (): void => undefined;
  const box = {
    hidden: true,
    dataset: { languageSuggestion: locale } as Record<string, string>,
    querySelector: () => ({
      addEventListener: (_type: string, listener: () => void) => {
        onDismiss = listener;
      },
    }),
    dismiss: () => onDismiss(),
  };
  return box;
}

const rootWith = (box: ReturnType<typeof fakeBox>) =>
  ({ querySelectorAll: () => [box] }) as unknown as ParentNode;

function memoryStore() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe('language suggestion', () => {
  it('matches a language with or without its region', () => {
    expect(prefers(['tr-TR', 'en'], 'tr')).toBe(true);
    expect(prefers(['TR'], 'tr')).toBe(true);
    expect(prefers(['en-US', 'de'], 'tr')).toBe(false);
  });

  it('shows the offer to a browser that prefers the language, until it is dismissed', () => {
    const store = memoryStore();
    const box = fakeBox('tr');
    showLanguageSuggestions(rootWith(box), ['tr-TR'], store);
    expect(box.hidden).toBe(false);

    box.dismiss();
    expect(box.hidden).toBe(true);
    expect(store.getItem(dismissKey('tr'))).not.toBeNull();

    const later = fakeBox('tr');
    showLanguageSuggestions(rootWith(later), ['tr-TR'], store);
    expect(later.hidden).toBe(true);
  });

  it('keeps the offer hidden from other browsers', () => {
    const box = fakeBox('tr');
    showLanguageSuggestions(rootWith(box), ['en-GB'], memoryStore());
    expect(box.hidden).toBe(true);
  });
});

describe('the note about the code', () => {
  const on =
    (...screen: string[]) =>
    (query: string) =>
      screen.includes(query);

  it('waits behind the introduction on a small screen, and on a low one without the hub', () => {
    expect(coversIntroduction(false, on(smallScreen))).toBe(true);
    expect(coversIntroduction(false, on(lowScreen))).toBe(true);
    expect(coversIntroduction(true, on(lowScreen))).toBe(false);
    expect(coversIntroduction(false, on())).toBe(false);
  });
});
