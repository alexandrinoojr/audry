import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installHook, resolveHooksDir } from '../../scripts/install-git-hooks.mjs';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'audry-install-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  vi.unstubAllEnvs();
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('resolveHooksDir', () => {
  it('devolve <git-common-dir>/hooks dentro de um repositório', () => {
    const repo = createTempDir();
    spawnSync('git', ['init', '--quiet'], { cwd: repo });

    expect(resolveHooksDir(repo)).toBe(join(repo, '.git', 'hooks'));
  });

  it('devolve null fora de um repositório git', () => {
    // O teto impede o git de subir até um repositório que por acaso contenha o tmpdir.
    vi.stubEnv('GIT_CEILING_DIRECTORIES', tmpdir());

    expect(resolveHooksDir(createTempDir())).toBeNull();
  });
});

describe('installHook', () => {
  it('copia o hook e cria a pasta de hooks se faltar', () => {
    const source = createTempDir();
    const hooksDir = join(createTempDir(), 'nova', 'hooks');
    writeFileSync(join(source, 'pre-commit'), '#!/bin/sh\nexit 0\n');

    const target = installHook(source, hooksDir, 'pre-commit');

    expect(readFileSync(target, 'utf8')).toBe('#!/bin/sh\nexit 0\n');
  });

  it.skipIf(process.platform === 'win32')('marca o hook como executável (0o755)', () => {
    const source = createTempDir();
    writeFileSync(join(source, 'pre-commit'), '#!/bin/sh\n');

    const target = installHook(source, createTempDir(), 'pre-commit');

    expect(statSync(target).mode & 0o777).toBe(0o755);
  });
});

describe('scripts/install-git-hooks.mjs', () => {
  it('nunca mexe na configuração de caminho de hooks do git', () => {
    const text = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'install-git-hooks.mjs'),
      'utf8',
    );

    expect(text).not.toMatch(/hooksPath/i);
    expect(text).not.toMatch(/git\s+config/);
  });
});
