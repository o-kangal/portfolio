// Whoever works away from the page is let in here. The site's security policy (`public/_headers`)
// starts no worker unless a policy with a name has looked at its address.

interface Trust {
  createPolicy: (
    name: string,
    rules: { createScriptURL: (url: string) => string },
  ) => { createScriptURL: (url: string) => string };
}

const own = (url: string): string => {
  const { origin, pathname } = new URL(url, location.href);
  if (origin === location.origin && (import.meta.env.DEV || pathname.startsWith('/_astro/')))
    return url;
  throw new TypeError(`Not one of the machine's own workers: ${url}`);
};
const trust = (globalThis as { trustedTypes?: Trust }).trustedTypes?.createPolicy('machine', {
  createScriptURL: own,
});

export const employ = (url: string): Worker =>
  new Worker(trust ? trust.createScriptURL(url) : own(url), { type: 'module' });
