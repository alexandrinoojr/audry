#!/usr/bin/env node
// Smoke de ponta a ponta (plan 01-02): builda o app, sobe o Worker com `wrangler dev` e confere
// que a MESMA origem entrega a casca do app (com a CSP do _headers) e a API (com no-store).
// Uso: pnpm smoke:local [--flow NOME ...]   (fluxos extras em scripts/smoke/flows/NOME.mjs)
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assertSmoke, createSmokeContext } from './smoke/smoke-context.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = join(ROOT, 'apps', 'api');
const WRANGLER_BIN = join(API_DIR, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const PORT = 8787;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const HEALTH_TIMEOUT_MS = 60_000;
const IS_WINDOWS = process.platform === 'win32';
const BROWSER_NAVIGATION = { accept: 'text/html', 'sec-fetch-mode': 'navigate' };

/** Lê `--flow NOME` (pode repetir). Nome só com [a-z0-9-] para não importar caminho arbitrário. */
export function parseFlowNames(argv) {
  const names = [];
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] !== '--flow') continue;
    const name = argv[index + 1] ?? '';
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`--flow invalido: "${name}" (use [a-z0-9-]+)`);
    names.push(name);
  }
  return names;
}

async function loadFlows(names) {
  const flows = [];
  for (const name of names) {
    const module = await import(
      pathToFileURL(join(ROOT, 'scripts', 'smoke', 'flows', `${name}.mjs`))
    );
    flows.push({ name, needsSupabase: module.needsSupabase === true, run: module.run });
  }
  return flows;
}

function runOrExit(command, label) {
  const result = spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true });
  if (result.status !== 0) {
    console.log(`FALHOU  ${label} (saida ${result.status})`);
    process.exit(1);
  }
}

/** Extrai PUBLISHABLE_KEY da saida `supabase status -o env` (CLI 3). Só em memória. */
export function parsePublishableKey(statusOutput) {
  const match = statusOutput.match(/^PUBLISHABLE_KEY="?([^"\r\n]+)"?\s*$/m);
  return match?.[1] ?? null;
}

function readLocalPublishableKey() {
  const result = spawnSync('pnpm exec supabase status -o env', { cwd: ROOT, shell: true });
  const key = parsePublishableKey(String(result.stdout ?? ''));
  if (result.status !== 0 || key === null) {
    console.log('FALHOU  supabase status: rode "pnpm db:start" antes deste fluxo.');
    process.exit(1);
  }
  return key;
}

/** Segredos aleatorios gerados na hora para o wrangler dev; nada vai para o disco. */
function buildSecretVars(publishableKey) {
  return {
    SUPABASE_PUBLISHABLE_KEY:
      publishableKey ?? `sb_publishable_smoke_${randomBytes(16).toString('hex')}`,
    CSRF_SIGNING_KEY: randomBytes(48).toString('hex'),
    COOKIE_SIGNING_KEY: randomBytes(48).toString('hex'),
    RATE_LIMIT_PEPPER: randomBytes(48).toString('hex'),
  };
}

function startWrangler(secretVars) {
  const varFlags = Object.entries(secretVars).flatMap(([name, value]) => [
    '--var',
    `${name}:${value}`,
  ]);
  const args = [WRANGLER_BIN, 'dev', '--port', String(PORT), '--ip', '127.0.0.1', ...varFlags];
  const child = spawn(process.execPath, args, {
    cwd: API_DIR,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: !IS_WINDOWS,
  });
  const output = [];
  child.stdout.on('data', (chunk) => output.push(String(chunk)));
  child.stderr.on('data', (chunk) => output.push(String(chunk)));
  return { child, output };
}

/** Encerra a árvore inteira (wrangler + workerd). No Windows só o taskkill /T pega os filhos. */
function stopProcessTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (IS_WINDOWS) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    return;
  }
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    child.kill('SIGTERM');
  }
}

async function waitForHealth(child) {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline && child.exitCode === null) {
    try {
      const response = await fetch(`${BASE_URL}/api/v1/health`);
      if (response.status === 200) return true;
    } catch {
      // Ainda subindo: tenta de novo.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

/** A CSP do app precisa de default-src 'self' e não pode liberar script/estilo inline. */
export function assertAppCsp(csp) {
  assertSmoke(csp !== null, 'sem header Content-Security-Policy');
  assertSmoke(csp.includes("default-src 'self'"), `CSP sem default-src 'self': ${csp}`);
  for (const forbidden of [
    "'unsafe-inline'",
    "'unsafe-eval'",
    "'unsafe-hashes'",
    "'nonce-",
    "'sha",
  ]) {
    assertSmoke(!csp.includes(forbidden), `CSP libera conteudo inline (${forbidden}): ${csp}`);
  }
}

export async function checkAppShell(context, path) {
  const response = await fetch(`${context.baseUrl}${path}`, { headers: BROWSER_NAVIGATION });
  assertSmoke(response.status === 200, `GET ${path} = ${response.status}, esperado 200`);
  const contentType = response.headers.get('content-type') ?? '';
  assertSmoke(contentType.includes('text/html'), `GET ${path} content-type ${contentType}`);
  assertAppCsp(response.headers.get('content-security-policy'));
}

export async function checkHealth(context) {
  const response = await fetch(`${context.baseUrl}/api/v1/health`);
  assertSmoke(response.status === 200, `status ${response.status}, esperado 200`);
  assertSmoke(response.headers.get('cache-control') === 'no-store', 'sem Cache-Control no-store');
  assertSmoke(response.headers.get('x-content-type-options') === 'nosniff', 'sem nosniff');
  assertSmoke(response.headers.has('strict-transport-security'), 'sem Strict-Transport-Security');
}

export async function checkApiNotFound(context) {
  const response = await fetch(`${context.baseUrl}/api/v1/rota-inexistente`);
  assertSmoke(response.status === 404, `status ${response.status}, esperado 404`);
  const contentType = response.headers.get('content-type') ?? '';
  assertSmoke(contentType.includes('application/json'), `content-type ${contentType}`);
  assertSmoke(response.headers.get('cache-control') === 'no-store', 'sem Cache-Control no-store');
}

// Plan 01-14: o manifesto do app sai como arquivo estático (não o fallback HTML do SPA).
export async function checkManifest(context) {
  const response = await fetch(`${context.baseUrl}/manifest.webmanifest`);
  assertSmoke(response.status === 200, `status ${response.status}, esperado 200`);
  const manifest = JSON.parse(await response.text());
  assertSmoke(
    manifest.display === 'standalone',
    `display ${manifest.display}, esperado standalone`,
  );
}

async function runBaseChecks(context) {
  await context.check('(a) GET /api/v1/health = 200 com no-store, nosniff e HSTS', () =>
    checkHealth(context),
  );
  await context.check("(b) GET / = 200 text/html com CSP default-src 'self' sem inline", () =>
    checkAppShell(context, '/'),
  );
  await context.check('(c) GET /cadastro/1 (fallback do SPA) = 200 com a mesma CSP', () =>
    checkAppShell(context, '/cadastro/1'),
  );
  await context.check('(d) GET /api/v1/rota-inexistente = 404 JSON com no-store', () =>
    checkApiNotFound(context),
  );
  await context.check('(e) GET /manifest.webmanifest = 200 com display standalone', () =>
    checkManifest(context),
  );
}

function redact(text, secretVars) {
  return Object.values(secretVars).reduce(
    (acc, value) => acc.split(value).join('[redacted]'),
    text,
  );
}

async function runSmoke(flows, secretVars) {
  const { child, output } = startWrangler(secretVars);
  try {
    if (!(await waitForHealth(child))) {
      console.log(redact(output.join(''), secretVars));
      return ['wrangler dev nao respondeu /api/v1/health em 60 s'];
    }
    const context = createSmokeContext(BASE_URL);
    await runBaseChecks(context);
    for (const flow of flows) await flow.run(context);
    return context.failures;
  } finally {
    stopProcessTree(child);
  }
}

async function main() {
  const flows = await loadFlows(parseFlowNames(process.argv.slice(2)));
  const publishableKey = flows.some((flow) => flow.needsSupabase)
    ? readLocalPublishableKey()
    : null;
  runOrExit('pnpm --filter @audry/web build', 'build do app');
  const failures = await runSmoke(flows, buildSecretVars(publishableKey));
  if (failures.length > 0) {
    console.log(`\n${failures.length} checagem(ns) FALHOU:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('\nSmoke local OK.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.log(`FALHOU  smoke: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
