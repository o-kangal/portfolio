// Lint rules (AGENTS.md: strict TypeScript, no `any`). Needs the devDependencies @eslint/js,
// eslint, globals and typescript-eslint, at exact versions.
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // Build output, local tool state (`.wrangler`, a Python `.venv`) and test fixtures, which are
  // data and may be invalid on purpose.
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/.wrangler/**',
      '**/.venv/**',
      '**/tests/fixtures/**',
      '**/.astro/**',
      '**/docs/private/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // `_name` marks a parameter a signature requires but the body does not use.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['tests/**', '**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      // Vitest's asymmetric matchers (`expect.stringContaining`) are typed `any`.
      '@typescript-eslint/no-unsafe-assignment': 'off',
    },
  },
  ...astro.configs.recommended,
  {
    // astro-eslint-parser can't give type-aware rules the types of templates or `Astro.props`, so
    // they report every expression as an error type. `astro check` (strictest TypeScript, run by
    // `pnpm run typecheck`) type-checks .astro files instead; the rules without types still apply.
    // Scripts inside .astro files are linted as virtual files that no tsconfig project contains.
    files: ['**/*.astro', '**/*.astro/*.ts', '**/*.astro/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // Plain JavaScript config files are outside the tsconfig project.
    files: ['**/*.{js,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
  },
);
