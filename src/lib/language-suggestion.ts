// Reveals the language suggestions the browser's languages call for (SPEC §4.2). Never redirects.

/** The storage key that remembers a dismissed suggestion for a locale. */
export const dismissKey = (locale: string): string => `language-suggestion-dismissed:${locale}`;

/** Whether the browser prefers a language of this locale ("tr", "tr-TR", …). */
export const prefers = (languages: readonly string[], locale: string): boolean =>
  languages.some((language) => language.toLowerCase().split('-')[0] === locale);

interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function showLanguageSuggestions(
  root: ParentNode,
  languages: readonly string[],
  store: Store,
): void {
  for (const box of root.querySelectorAll<HTMLElement>('[data-language-suggestion]')) {
    const locale = box.dataset['languageSuggestion'] ?? '';
    if (!prefers(languages, locale) || store.getItem(dismissKey(locale)) !== null) continue;
    box.hidden = false;
    box.querySelector('[data-dismiss]')?.addEventListener('click', () => {
      store.setItem(dismissKey(locale), '1');
      box.hidden = true;
    });
  }
}
