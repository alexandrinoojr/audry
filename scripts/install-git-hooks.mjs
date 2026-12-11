#!/usr/bin/env node
// Instala os hooks versionados em scripts/hooks/ dentro do diretório de hooks do repositório
// ($(git rev-parse --git-common-dir)/hooks). Roda no "prepare" do package.json (pnpm install).
// NUNCA altera a configuração de caminho de hooks do git (local ou global): o dono tem hooks
// globais que encadeiam o hook local (_encadear), e husky/lefthook quebrariam isso (Pitfall 7).
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HOOK_NAMES = ['pre-commit'];

/**
 * Diretório de hooks do repositório em `cwd`, ou null fora de um repositório git.
 * Usa --git-common-dir para funcionar também dentro de um git worktree.
 * Uso: resolveHooksDir(process.cwd()) → 'C:/.../Audry/.git/hooks'
 */
export function resolveHooksDir(cwd) {
  const result = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd, encoding: 'utf8' });
  if (result.status !== 0) return null;
  return join(resolve(cwd, result.stdout.trim()), 'hooks');
}

/** Copia um hook para o diretório de hooks e marca como executável (0o755). */
export function installHook(sourceDir, hooksDir, hookName) {
  mkdirSync(hooksDir, { recursive: true });
  const target = join(hooksDir, hookName);
  copyFileSync(join(sourceDir, hookName), target);
  chmodSync(target, 0o755);
  return target;
}

function main() {
  const hooksDir = resolveHooksDir(ROOT);
  if (hooksDir === null) {
    console.log('AVISO: fora de um repositório git; hooks não instalados.');
    return;
  }
  for (const hookName of HOOK_NAMES) {
    const target = installHook(join(ROOT, 'scripts', 'hooks'), hooksDir, hookName);
    console.log(`hook instalado: ${target}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
