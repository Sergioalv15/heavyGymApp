/**
 * Jest config para Heavy.
 *
 * - Usa el preset jest-expo (RN 0.85, React 19, Expo SDK 56).
 * - Cubre tests unitarios y de componentes.
 * - Para tests con SQLite real se necesita un adaptador Node (better-sqlite3
 *   o similar). Hoy cubrimos lógica pura y errores de mapping; los tests
 *   de repositorio quedan pendientes de Fase 2.
 */
module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.expo/',
    '/dist/',
    '/web-build/',
    '/android/',
    '/ios/'
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|expo-modules-core|expo-(.*)|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|@sentry/.*)/)'
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    'app/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/index.ts'
  ],
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 50,
      lines: 50,
      statements: 50
    },
    './src/utils/userError.ts': {
      branches: 80,
      functions: 100,
      lines: 90,
      statements: 90
    }
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1'
  }
};
