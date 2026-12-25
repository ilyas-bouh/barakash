const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['dist/*', 'drizzle/*', '.expo/*', 'design/*'] },
  {
    // The plugin cannot read enums re-exported by this package. TypeScript checks them.
    files: ['src/core/notifications/*.ts'],
    rules: { 'import/namespace': 'off' },
  },
  {
    // Financial rules stay pure: no UI, device or database access.
    files: ['src/features/*/logic/**/*.ts', 'src/core/money/**/*.ts', 'src/core/dates/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['react', 'react-native', 'react-native-*', 'expo*', 'drizzle-orm*', '@/core/db/*', '@/ui/*'] },
      ],
    },
  },
]);
