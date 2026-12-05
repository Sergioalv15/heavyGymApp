/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

// Design-system rule (odd/tasks/premium-redesign.md S5): colours come from src/ui/tokens.ts only.
// ErrorBoundary keeps hardcoded colours on purpose (it must render if the theme provider fails).
const ALLOW = [/src[\\/]ui[\\/]tokens\.ts$/, /src[\\/]ui[\\/]contrast\.ts$/, /ErrorBoundary\.tsx$/, /\.test\.tsx?$/];

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name: string) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return walk(path);
    }
    return /\.tsx?$/.test(path) ? [path] : [];
  });

it('has no colour literals outside the design tokens', () => {
  const offenders = [...walk('app'), ...walk('src')]
    .filter((path) => !ALLOW.some((rule) => rule.test(path)))
    .filter((path) => /['"`]#[0-9a-fA-F]{3,8}['"`]|rgba?\(/.test(readFileSync(path, 'utf8')));

  expect(offenders).toEqual([]);
});
