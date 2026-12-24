module.exports = {
  extends: ['@dobby-pet/eslint-config'],
  parserOptions: {
    project: 'tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  root: true,
  overrides: [
    {
      // Pre-existing fixture transcription: a straight, verbatim port of
      // docs/design/fixtures.js kept ambient (via @ts-nocheck) so it never
      // has to be hand-typed, plus the seed script that walks it — both are
      // one-shot data-loading code, not app logic, so the stricter app rules
      // (which the app code in modules/ meets in full) don't apply here.
      files: ['src/prisma/dobby-pet-fixtures.ts', 'src/prisma/seed-dobby-pet.ts'],
      rules: {
        '@typescript-eslint/ban-ts-comment': 'off',
        '@typescript-eslint/no-non-null-assertion': 'off',
      },
    },
  ],
};
