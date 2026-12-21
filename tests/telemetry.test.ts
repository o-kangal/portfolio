/// <reference types="node" />
// Astro sends anonymous usage data unless told not to; the owner wants none sent, locally or in CI.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  scripts: Record<string, string>;
};

describe('telemetry', () => {
  for (const [name, command] of Object.entries(pkg.scripts)) {
    if (!/\bastro\b/.test(command)) continue;

    it(`script "${name}" runs Astro with telemetry disabled`, () => {
      expect(command).toMatch(/^ASTRO_TELEMETRY_DISABLED=1 astro /);
    });
  }

  it('is disabled for the build the tests run', () => {
    expect(process.env['ASTRO_TELEMETRY_DISABLED']).toBe('1');
  });
});
