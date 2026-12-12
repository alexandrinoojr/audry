#!/usr/bin/env node
// Build e deploy dos dois Workers de dev (plan 01-15, D-11/D-12): audry-dev (app + /api/*) e
// audry-site-dev (landing, só assets). Quem publica é o dono, logado no próprio wrangler; o
// script nunca lê nem imprime segredo. Antes de qualquer build ou rede, `readDevTargets` recusa
// o env.dev com SUBDOMINIO, REF ou id zerado do Hyperdrive (ameaça T-01-55).
// Uso: node scripts/deploy-dev.mjs [--dry-run | --check]
//   (sem flag)  build + csp-lint + `wrangler deploy --env dev` nos dois pacotes
//   --dry-run   igual, mas `wrangler deploy --env dev --dry-run --outdir TEMP` (aceita exemplos)
//   --check     só confere os alvos: saída 0 (prontos) ou 1 (ainda de exemplo); sem build nem rede
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDevTargets } from './lib/dev-targets.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = join(ROOT, 'apps', 'api');
const SITE_DIR = join(ROOT, 'apps', 'site');
const API_CONFIG_PATH = join(API_DIR, 'wrangler.jsonc');
// O site não tem wrangler próprio: usa o binário fixado do apps/api (nenhum pacote novo, T-01-SC).
const WRANGLER_BIN = join(API_DIR, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const MODE_FLAGS = new Map([
  ['--dry-run', 'dry-run'],
  ['--check', 'check'],
]);
// Sem telemetria nem checagem de versão no npm: o deploy só fala com a conta do dono.
const QUIET_TOOL_ENV = {
  ASTRO_TELEMETRY_DISABLED: '1',
  WRANGLER_SEND_METRICS: 'false',
  WRANGLER_HIDE_BANNER: 'true',
};

/**
 * Lê o modo da linha de comando: 'deploy' (padrão), 'dry-run' ou 'check'.
 * Uso: parseDeployMode(['--dry-run']) // 'dry-run'
 */
export function parseDeployMode(argv) {
  if (argv.length === 0) return 'deploy';
  const mode = argv.length === 1 ? MODE_FLAGS.get(argv[0]) : undefined;
  if (mode === undefined) {
    throw new Error(
      `argumentos inválidos: "${argv.join(' ')}"; esperado nada, --dry-run ou --check`,
    );
  }
  return mode;
}

function wranglerDeployArgs(outDir) {
  const args = [WRANGLER_BIN, 'deploy', '--env', 'dev'];
  return outDir === null ? args : [...args, '--dry-run', '--outdir', outDir];
}

/** Passos de build do app e do site com as URLs públicas do dev (nenhum valor secreto). */
export function buildSteps(targets) {
  return [
    {
      label: 'build do app (apps/web)',
      command: 'pnpm --filter @audry/web build',
      env: { VITE_SITE_URL: targets.siteOrigin },
    },
    {
      label: 'build do site (apps/site)',
      command: 'pnpm --filter @audry/site build',
      env: {
        PUBLIC_SITE_ENV: 'dev',
        PUBLIC_SITE_URL: targets.siteOrigin,
        PUBLIC_APP_URL: targets.appOrigin,
      },
    },
    { label: 'csp-lint do site', command: 'node scripts/csp-lint.mjs apps/site/dist', env: {} },
  ];
}

/**
 * Passos de `wrangler deploy --env dev` nos dois pacotes. `outDir` não nulo = dry-run, com uma
 * subpasta por Worker. Uso: deploySteps(null) // deploy real
 */
export function deploySteps(outDir) {
  const subDir = (name) => (outDir === null ? null : join(outDir, name));
  return [
    {
      label: 'wrangler deploy do audry-dev',
      cwd: API_DIR,
      args: wranglerDeployArgs(subDir('api')),
    },
    {
      label: 'wrangler deploy do audry-site-dev',
      cwd: SITE_DIR,
      args: wranglerDeployArgs(subDir('site')),
    },
  ];
}

function runBuildStep(step) {
  console.log(`\n>> ${step.label}`);
  const result = spawnSync(step.command, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...QUIET_TOOL_ENV, ...step.env },
  });
  if (result.status !== 0) throw new Error(`${step.label} falhou (saída ${result.status})`);
}

function runDeployStep(step) {
  console.log(`\n>> ${step.label}`);
  const result = spawnSync(process.execPath, step.args, {
    cwd: step.cwd,
    stdio: 'inherit',
    env: { ...process.env, ...QUIET_TOOL_ENV },
  });
  if (result.status !== 0) throw new Error(`${step.label} falhou (saída ${result.status})`);
}

function runPipeline(targets, outDir) {
  for (const step of buildSteps(targets)) runBuildStep(step);
  for (const step of deploySteps(outDir)) runDeployStep(step);
}

function runDryRun(configText) {
  const targets = readDevTargets(configText, { allowExamples: true });
  const outDir = mkdtempSync(join(tmpdir(), 'audry-deploy-dev-'));
  try {
    runPipeline(targets, outDir);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
  console.log('\nDry-run OK: os dois Workers de dev montam (nada foi publicado).');
}

function runDeploy(configText) {
  const targets = readDevTargets(configText);
  runPipeline(targets, null);
  console.log(`\nDeploy OK.\n  app: ${targets.appOrigin}\n  site: ${targets.siteOrigin}`);
  console.log('Confira com: pnpm smoke:remote --from-config');
}

function main() {
  const mode = parseDeployMode(process.argv.slice(2));
  const configText = readFileSync(API_CONFIG_PATH, 'utf8');
  if (mode === 'check') {
    readDevTargets(configText);
    console.log('OK      env.dev pronto: nenhum alvo de exemplo.');
    return;
  }
  if (mode === 'dry-run') return runDryRun(configText);
  runDeploy(configText);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.log(`FALHOU  deploy de dev: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
