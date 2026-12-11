// Fluxo `web-login` do smoke (plan 01-09): no navegador real (Chromium headless por CDP), o dono
// digita o e-mail em /entrar, lê o código no Mailpit, digita o código e fica com a sessão só em
// cookie HttpOnly: nada em document.cookie, nada em localStorage/sessionStorage.
// Uso: pnpm db:start && pnpm smoke:local --flow web-login
import { launchBrowser } from '../../lib/cdp-browser.mjs';
import { waitForEmailCode } from '../../lib/mailpit.mjs';
import { assertSmoke } from '../smoke-context.mjs';
import { smokeEmail, smokeIp } from './auth.mjs';

export const needsSupabase = true;

// O navegador usa a origem do APP_ORIGIN do wrangler.jsonc (o Worker confere o Origin exato).
const APP_URL = 'http://localhost:8787';
const ACCESS_COOKIE = '__Host-audry-at';
const SIGN_IN_TIMEOUT_MS = 20_000;

async function openCodeField(page) {
  const isOpen = await page.evaluate('document.querySelector(\'input[name="code"]\') !== null');
  if (!isOpen) await page.click('text=Digite o código do e-mail');
  await page.waitForSelector('input[name="code"]');
}

/**
 * Entra pela tela /entrar com o código do e-mail, como o dono faria. Reaproveitado pelo fluxo
 * `skeleton` (plan 01-11). `context.appUrl` troca a origem (padrão http://localhost:8787).
 * @example await signInWithEmailCode(page, smokeEmail('web'), context);
 */
export async function signInWithEmailCode(page, email, context = {}) {
  const appUrl = context.appUrl ?? APP_URL;
  await page.navigate(`${appUrl}/entrar`);
  await page.typeInto('input[name="email"]', email);
  const since = new Date();
  await page.click('text=Receber link por e-mail');
  await page.waitForSelector('text=Olhe seu e-mail');
  const code = await waitForEmailCode(email, { since });
  await openCodeField(page);
  await page.typeInto('input[name="code"]', code);
  await page.click('text=Entrar com o código');
  await page.waitFor("location.pathname !== '/entrar'", SIGN_IN_TIMEOUT_MS, 'saída de /entrar');
}

async function checkSessionCookie(page) {
  const cookies = await page.getCookies();
  const access = cookies.find((cookie) => cookie.name === ACCESS_COOKIE);
  assertSmoke(access !== undefined, `sem cookie ${ACCESS_COOKIE} no navegador`);
  assertSmoke(access.httpOnly === true, `${ACCESS_COOKIE} sem HttpOnly`);
  assertSmoke(access.secure === true, `${ACCESS_COOKIE} sem Secure`);
}

async function checkStorageEmpty(page) {
  const sizes = await page.evaluate('[localStorage.length, sessionStorage.length]');
  assertSmoke(sizes[0] === 0 && sizes[1] === 0, `storage com itens: ${JSON.stringify(sizes)}`);
}

async function checkMeFromPage(page) {
  const status = await page.evaluate(
    "fetch('/api/v1/me', { credentials: 'same-origin' }).then((response) => response.status)",
  );
  assertSmoke(status === 200, `GET /api/v1/me pela página = ${status}, esperado 200`);
}

async function runChecks(context, page, email) {
  await context.check('(web-login) entrar pelo código do e-mail na tela /entrar', () =>
    signInWithEmailCode(page, email),
  );
  await context.check('(web-login) URL saiu de /entrar', async () => {
    const path = await page.evaluate('location.pathname');
    assertSmoke(path !== '/entrar', `ainda em ${path}`);
  });
  await context.check('(web-login) cookie HttpOnly', () => checkSessionCookie(page));
  await context.check('(web-login) document.cookie sem token', async () => {
    const visible = await page.evaluate('document.cookie');
    assertSmoke(!visible.includes('audry'), 'document.cookie mostra cookie da Audry');
  });
  await context.check('(web-login) storage vazio', () => checkStorageEmpty(page));
  await context.check('(web-login) me pela página', () => checkMeFromPage(page));
}

/** Roda o fluxo com um navegador novo e um e-mail e IP fictícios novos (limites do GoTrue e do DO). */
export async function run(context) {
  let browser = null;
  try {
    browser = await launchBrowser();
    const page = await browser.openPage('about:blank');
    await page.setExtraHttpHeaders({ 'cf-connecting-ip': smokeIp() });
    await runChecks(context, page, smokeEmail('web'));
  } catch (error) {
    await context.check('(web-login) navegador headless', () => Promise.reject(error));
  } finally {
    await browser?.close();
  }
}
