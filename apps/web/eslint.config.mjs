import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // base-ui components use short-circuit expressions in a few spots; the
      // shared node config disables this rule too. Keep it off for parity.
      '@typescript-eslint/no-unused-expressions': 'off',
      // Some pages fetch data with `useEffect(() => { ...; setState() })`.
      // React 19's new rule flags that pattern as an error; treat it as a
      // warning until/if the app adopts a data-fetching library.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
  ]),
]);

export default eslintConfig;
