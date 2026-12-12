#!/usr/bin/env node
// Smoke remoto do ambiente de dev (plan 01-15, FUND-05): só GETs sem cookie nem segredo contra os
// Workers publicados. Confere CSP sem inline e HSTS na casca do app, no-store e nosniff na API,
// o 302 do Google para o Supabase do audry-dev (redirect_to preso ao APP_ORIGIN, T-01-52) e o
// noindex do site de dev (T-01-54).
// Uso: pnpm smoke:remote --app URL --site URL --supabase URL
//      pnpm smoke:remote --from-config   (lê os três alvos do env.dev de apps/api/wrangler.jsonc)
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDevTargets } from './lib/dev-targets.mjs';
import { assertSmoke, createSmokeContext } from './smoke/smoke-context.mjs';
import {
  assertAppCsp,
  checkApiNotFound,
  checkAppShell,
  checkHealth,
  checkManifest,
} from './smoke-local.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_CONFIG_PATH = join(ROOT, 'apps', 'api', 'wrangler.jsonc');
const FLOW_COOKIE = '__Host-audry-flow';
const CALLBACK_PATH = '/api/v1/auth/callback';
const TARGET_FLAGS = new Map([
  ['--app', 'appOrigin'],
  ['--site', 'siteOrigin'],
  ['--supabase', 'supabaseUrl'],
]);

/** Origem https de uma URL da linha de comando; lança com o valor e o formato esperado. */
function readHttpsOrigin(flag, raw) {
  const parsed = URL.parse(raw ?? '');
  if (parsed === null || parsed.protocol !== 'https:') {
    throw new Error(
      `${flag} inválido: "${raw ?? ''}"; esperado uma URL https, ex.: https://x.workers.dev`,
    );
  }
  return parsed.origin;
}

function parseTargetFlags(argv) {
  const targets = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = TARGET_FLAGS.get(argv[index]);
    if (key === undefined) throw new Error(`argumento desconhecido: "${argv[index]}"`);
    targets[key] = readHttpsOrigin(argv[index], argv[index + 1]);
  }
  const missing = [...TARGET_FLAGS].filter(([, key]) => targets[key] === undefined);
  if (missing.length > 0) {
    throw new Error(`faltam ${missing.map(([flag]) => flag).join(', ')}; ou use --from-config`);
  }
  return targets;
}

/**
 * Alvos do smoke: dos argumentos ou, com `--from-config`, do env.dev (recusa valores de exemplo).
 * Uso: parseRemoteTargets(['--from-config'], () => readFileSync(caminho, 'utf8'))
 */
export function parseRemoteTargets(argv, readApiConfig) {
  if (argv.length === 1 && argv[0] === '--from-config') {
    const { appOrigin, siteOrigin, supabaseUrl } = readDevTargets(readApiConfig());
    return { appOrigin, siteOrigin, supabaseUrl };
  }
  return parseTargetFlags(argv);
}

/** O `Set-Cookie` do cookie `name` na resposta, ou null. */
function findSetCookie(response, name) {
  return response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`)) ?? null;
}

/**
 * Confere o 302 do `google/start`: Location no authorize do Supabase do dev, `redirect_to` no
 * callback do APP_ORIGIN e cookie de fluxo `__Host-` Lax. Uso: assertGoogleStart(res, targets)
 */
export function assertGoogleStart(response, targets) {
  assertSmoke(response.status === 302, `google/start = ${response.status}, esperado 302`);
  const location = response.headers.get('location') ?? '';
  const authorizeUrl = `${targets.supabaseUrl}/auth/v1/authorize?`;
  assertSmoke(
    location.startsWith(authorizeUrl),
    `Location "${location}", esperado ${authorizeUrl}…`,
  );
  const redirectTo = new URL(location).searchParams.get('redirect_to');
  const expected = `${targets.appOrigin}${CALLBACK_PATH}`;
  assertSmoke(redirectTo === expected, `redirect_to "${redirectTo}", esperado "${expected}"`);
  const attributes = (findSetCookie(response, FLOW_COOKIE) ?? '')
    .split(';')
    .map((part) => part.trim().toLowerCase());
  for (const flag of ['httponly', 'secure', 'samesite=lax', 'path=/']) {
    assertSmoke(attributes.includes(flag), `${FLOW_COOKIE} sem ${flag}`);
  }
}

/** O site de dev não pode ser indexado. Uso: assertNoindex(res.headers.get('x-robots-tag')) */
export function assertNoindex(robotsTag) {
  assertSmoke(
    (robotsTag ?? '').includes('noindex'),
    `X-Robots-Tag "${robotsTag}", esperado noindex`,
  );
}

/** O robots.txt do dev bloqueia tudo. Uso: assertRobotsDisallowAll(await res.text()) */
export function assertRobotsDisallowAll(robotsText) {
  const disallowsAll = robotsText.split(/\r?\n/).some((line) => line.trim() === 'Disallow: /');
  assertSmoke(disallowsAll, `robots.txt sem "Disallow: /": ${JSON.stringify(robotsText)}`);
}

async function checkAppPage(context, path) {
  await checkAppShell(context, path);
  const response = await fetch(`${context.baseUrl}${path}`);
  assertSmoke(response.headers.has('strict-transport-security'), `${path} sem HSTS`);
}

async function checkManifestHeaders(context) {
  await checkManifest(context);
  const response = await fetch(`${context.baseUrl}/manifest.webmanifest`);
  assertAppCsp(response.headers.get('content-security-policy'));
  assertSmoke(response.headers.has('strict-transport-security'), 'manifesto sem HSTS');
}

async function checkGoogleStart(context, targets) {
  const url = new URL('/api/v1/auth/google/start?next=/cadastro/1', context.baseUrl);
  assertGoogleStart(await fetch(url, { redirect: 'manual' }), targets);
}

async function runAppChecks(targets) {
  const app = createSmokeContext(targets.appOrigin);
  await app.check('(r1) app GET / = 200 com CSP sem inline e HSTS', () => checkAppPage(app, '/'));
  await app.check('(r2) app GET /cadastro/1 = 200 com CSP sem inline e HSTS', () =>
    checkAppPage(app, '/cadastro/1'),
  );
  await app.check('(r3) app GET /manifest.webmanifest = 200 com CSP e HSTS', () =>
    checkManifestHeaders(app),
  );
  await app.check('(r4) API /api/v1/health = 200 com no-store, nosniff e HSTS', () =>
    checkHealth(app),
  );
  await app.check('(r5) API rota inexistente = 404 JSON com no-store', () => checkApiNotFound(app));
  await app.check('(r6) google/start = 302 para o authorize do audry-dev', () =>
    checkGoogleStart(app, targets),
  );
  return app.failures;
}

async function checkSiteHome(context) {
  const response = await fetch(`${context.baseUrl}/`);
  assertSmoke(response.status === 200, `site / = ${response.status}, esperado 200`);
  assertAppCsp(response.headers.get('content-security-policy'));
  assertNoindex(response.headers.get('x-robots-tag'));
}

async function checkSiteRobots(context) {
  const response = await fetch(`${context.baseUrl}/robots.txt`);
  assertSmoke(response.status === 200, `robots.txt = ${response.status}, esperado 200`);
  assertRobotsDisallowAll(await response.text());
}

async function checkSiteHelpArticle(context) {
  const response = await fetch(`${context.baseUrl}/ajuda/01-primeiros-passos`);
  assertSmoke(response.status === 200, `/ajuda = ${response.status}, esperado 200`);
}

async function runSiteChecks(targets) {
  const site = createSmokeContext(targets.siteOrigin);
  await site.check('(s1) site GET / = 200 com CSP e X-Robots-Tag noindex', () =>
    checkSiteHome(site),
  );
  await site.check('(s2) site /robots.txt com Disallow: /', () => checkSiteRobots(site));
  await site.check('(s3) site /ajuda/01-primeiros-passos = 200', () => checkSiteHelpArticle(site));
  return site.failures;
}

async function main() {
  const targets = parseRemoteTargets(process.argv.slice(2), () =>
    readFileSync(API_CONFIG_PATH, 'utf8'),
  );
  const failures = [...(await runAppChecks(targets)), ...(await runSiteChecks(targets))];
  if (failures.length > 0) {
    console.log(`\n${failures.length} checagem(ns) FALHOU:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('\nSmoke remoto OK.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.log(`FALHOU  smoke remoto: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
