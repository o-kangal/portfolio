/// <reference types="node" />
// Builds the site once per test run and hands its directory to every test file. The output stays
// on the project's file system (Astro moves files into it by renaming) and in an ignored folder.
import { build } from 'astro';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    outDir: string;
  }
}

export default async function setup(project: TestProject): Promise<void> {
  const root = new URL('../..', import.meta.url).pathname;
  const parent = join(root, 'node_modules', '.cache');
  mkdirSync(parent, { recursive: true });
  const outDir = mkdtempSync(join(parent, 'okangal-test-build-'));
  // The setup runs outside the test workers, so test.env doesn't reach it.
  process.env['ASTRO_TELEMETRY_DISABLED'] = '1';
  await build({ root, outDir, logLevel: 'error' });
  project.provide('outDir', outDir);
}
