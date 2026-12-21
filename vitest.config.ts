import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // tests/build.test.ts runs a full Astro build once.
    hookTimeout: 120_000,
    // No usage data leaves the machine, also when a test builds the site.
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
});
