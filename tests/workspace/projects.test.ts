import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// FUND-01: um só `pnpm test` na raiz precisa executar os quatro pacotes exigidos. Se um pacote
// perder o vitest.config.ts ou os testes unitários, o Vitest o pula em silêncio; este teste não.
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REQUIRED_PACKAGES = ['apps/web', 'apps/api', 'packages/auditoria', 'packages/db'];
const REQUIRED_PROJECT_GLOBS = [
  'apps/*/vitest.config.ts',
  'packages/*/vitest.config.ts',
  'tests/vitest.config.ts',
];

/** Caminhos relativos de todos os arquivos sob `dir`, sem entrar em node_modules. */
function listFilesRecursively(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(
    (path) => !path.split(/[\\/]/).includes('node_modules'),
  );
}

/** Testes que entram no `pnpm test` (os de integração só rodam no `pnpm test:db`). */
function listUnitTestFiles(packageDir: string): string[] {
  return listFilesRecursively(join(REPO_ROOT, packageDir, 'test')).filter(
    (path) => /\.test\.tsx?$/.test(path) && !path.endsWith('.integration.test.ts'),
  );
}

describe('pnpm test cobre os pacotes exigidos (FUND-01)', () => {
  it.each(REQUIRED_PACKAGES)('%s tem vitest.config.ts', (packageDir) => {
    expect(existsSync(join(REPO_ROOT, packageDir, 'vitest.config.ts'))).toBe(true);
  });

  it.each(REQUIRED_PACKAGES)('%s tem pelo menos um teste unitário', (packageDir) => {
    expect(listUnitTestFiles(packageDir).length).toBeGreaterThan(0);
  });

  it.each(REQUIRED_PROJECT_GLOBS)('o vitest.config.ts da raiz declara %s', (projectGlob) => {
    const rootConfig = readFileSync(join(REPO_ROOT, 'vitest.config.ts'), 'utf8');
    expect(rootConfig).toContain(`'${projectGlob}'`);
  });
});
