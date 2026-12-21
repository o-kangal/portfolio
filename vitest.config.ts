import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Builds the site once for every test file that reads the output.
    globalSetup: ['tests/support/global-setup.ts'],
    hookTimeout: 120_000,
    // No usage data leaves the machine, also when the tests build the site.
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
});
