import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  collectFindings,
  findFloatingCatalogEntries,
  findFloatingVersions,
  isPinned,
  listManifestPaths,
} from '../../scripts/check-pinned-deps.mjs';

// Teste herdado da plan 01-01 (hand-off): o script nasceu antes do Vitest estar instalado.
const tempDirs: string[] = [];

function createWorkspace(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'audry-pins-'));
  tempDirs.push(root);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('isPinned', () => {
  it.each(['1.2.3', '1.2.3-rc.1', '157.0.8090-0', 'catalog:', 'catalog:react', 'workspace:*'])(
    'aceita %s',
    (version) => {
      expect(isPinned(version)).toBe(true);
    },
  );

  it.each(['^1.2.3', '~1.2.3', '*', 'latest', '>=1.0.0', '1.x', 'workspace:^'])(
    'recusa %s',
    (version) => {
      expect(isPinned(version)).toBe(false);
    },
  );
});

describe('findFloatingVersions', () => {
  it('lista cada dependência flutuante com o campo de origem', () => {
    const manifest = {
      dependencies: { a: '1.0.0', b: '^2.0.0' },
      devDependencies: { c: 'latest' },
    };

    expect(findFloatingVersions(manifest)).toEqual([
      { pkg: 'b', field: 'dependencies', version: '^2.0.0' },
      { pkg: 'c', field: 'devDependencies', version: 'latest' },
    ]);
  });
});

describe('findFloatingCatalogEntries', () => {
  it('lê só o bloco catalog: do pnpm-workspace.yaml', () => {
    const root = createWorkspace({
      'pnpm-workspace.yaml':
        'catalog:\n  react: 19.3.1\n  zod: ^4.0.0\nallowBuilds:\n  esbuild: true\n',
    });

    expect(findFloatingCatalogEntries(root)).toEqual([
      { pkg: 'zod', field: 'catalog', version: '^4.0.0' },
    ]);
  });

  it('sem pnpm-workspace.yaml devolve lista vazia', () => {
    expect(findFloatingCatalogEntries(createWorkspace({}))).toEqual([]);
  });
});

describe('listManifestPaths e collectFindings', () => {
  it('varre a raiz, apps/* e packages/* e junta o arquivo de origem', () => {
    const root = createWorkspace({
      'package.json': '{"devDependencies":{"vitest":"5.1.2"}}',
      'apps/api/package.json': '{"dependencies":{"hono":"^5.0.0"}}',
      'packages/db/package.json': '{"dependencies":{"pg":"catalog:"}}',
    });

    expect(listManifestPaths(root)).toHaveLength(3);
    expect(collectFindings(root)).toEqual([
      {
        file: join(root, 'apps', 'api', 'package.json'),
        pkg: 'hono',
        field: 'dependencies',
        version: '^5.0.0',
      },
    ]);
  });
});
