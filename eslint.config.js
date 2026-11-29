// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'admin/*', 'supabase/functions/*', 'legal-site/*', 'coverage/*'] },
  {
    // React Compiler qaydaları: app hələ React Compiler istifadə etmir, bu nümunələr (fetch effektdə setState,
    // özünü təkrar çağıran polling, useAsync-də deps ötürmə) işləyir. Xəbərdarlıq kimi saxlayırıq.
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/use-memo': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
]);
