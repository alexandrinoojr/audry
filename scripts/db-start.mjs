#!/usr/bin/env node
// Sobe o Supabase local (plan 01-03) igual ao da CI (D-13): Postgres, Auth (gotrue), Kong e Mailpit.
// Uso: pnpm db:start   (precisa do Docker Desktop aberto)
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Serviços que a fase 1 não usa (nomes de `supabase start --help` da CLI 3.6.0). O banco não é
// excluível; ficam de pé db, gotrue (Auth), kong (porta 54321 do Auth) e mailpit (e-mail local).
export const EXCLUDED_SERVICES = [
  'realtime',
  'storage-api',
  'imgproxy',
  'postgrest',
  'postgres-meta',
  'studio',
  'edge-runtime',
  'logflare',
  'vector',
  'supavisor',
];

/** Comando de subida com a lista de exclusão em uma flag só (separada por vírgula). */
export function buildStartCommand(excluded) {
  return `pnpm exec supabase start -x ${excluded.join(',')}`;
}

function run(command, options = {}) {
  return spawnSync(command, { cwd: ROOT, shell: true, stdio: 'inherit', ...options });
}

function isDockerRunning() {
  return run('docker info', { stdio: 'ignore' }).status === 0;
}

function main() {
  if (!isDockerRunning()) {
    console.log('Abra o Docker Desktop e rode de novo.');
    process.exit(1);
  }
  const started = run(buildStartCommand(EXCLUDED_SERVICES));
  if (started.status !== 0) {
    console.log(`FALHOU  supabase start (saida ${started.status})`);
    process.exit(1);
  }
  run('pnpm exec supabase status');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
