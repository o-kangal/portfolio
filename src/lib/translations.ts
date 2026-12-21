// Which entries miss a translation (SPEC §4.1). Ids are "<locale>/<slug>".

/** Slugs that exist in at least one locale but not in every one, sorted. */
export function untranslated(ids: readonly string[], locales: readonly string[]): string[] {
  const slugsBy = new Map(locales.map((locale) => [locale, new Set<string>()]));
  for (const id of ids) {
    const slash = id.indexOf('/');
    slugsBy.get(id.slice(0, slash))?.add(id.slice(slash + 1));
  }
  const all = new Set([...slugsBy.values()].flatMap((slugs) => [...slugs]));
  return [...all].filter((slug) => [...slugsBy.values()].some((slugs) => !slugs.has(slug))).sort();
}
