// ESLint 9 flat config para Heavy.
// Combina las reglas base de Expo SDK 56 (eslint-config-expo) con prettier
// para evitar conflictos de formato. Las overrides cubren los archivos en
// los que console.* está permitido a propósito (logger, ErrorBoundary, tests).

const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = [
  {
    ignores: [
      'node_modules/**',
      '.expo/**',
      'dist/**',
      'web-build/**',
      'android/**',
      'ios/**',
      'coverage/**',
      '*.log'
    ]
  },
  ...expoConfig,
  prettier,
  {
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      // Las dos reglas de abajo vienen del plugin react-hooks de React 19.
      // El patrón "useEffect + loader async con useCallback" que usa toda
      // la app es el patrón canónico para Expo Router + SQLite. Migrar a
      // TanStack Query u otra librería es deuda explícita registrada en
      // spec_template/produccion.md (Fase 2). Hasta entonces, se silencian.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off'
    }
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx', 'jest.setup.ts'],
    rules: {
      'no-console': 'off'
    }
  },
  {
    files: ['src/utils/logger.ts', 'src/components/ErrorBoundary.tsx'],
    rules: {
      'no-console': 'off'
    }
  }
];
