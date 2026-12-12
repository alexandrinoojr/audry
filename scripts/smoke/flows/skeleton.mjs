// Fluxo `skeleton` do smoke (plan 01-11): o Walking Skeleton no navegador real. O dono entra com o
// código do e-mail, cai no passo 1 do cadastro, informa a loja e vê o nome dela na Início, com o
// app e a API no mesmo Worker e os dados gravados no Postgres local com RLS.
// Uso: pnpm db:start && pnpm smoke:local --flow skeleton
import { launchBrowser } from '../../lib/cdp-browser.mjs';
import { assertSmoke } from '../smoke-context.mjs';
import { smokeEmail, smokeIp } from './auth.mjs';
import { signInWithEmailCode } from './web-login.mjs';

export const needsSupabase = true;

/** Origem do app no `wrangler dev` (também usada pelo fluxo `onboarding`). */
export const APP_URL = 'http://localhost:8787';
const STORE_NAME = 'Hamburgueria do Bairro';
const HOME_TITLE = 'Falta só trazer seus números';
const STEP_TIMEOUT_MS = 20_000;

/** Espera a URL da página chegar a `path` (também usado pelo fluxo `plan`). */
export function waitForPath(page, path, label) {
  return page.waitFor(`location.pathname === ${JSON.stringify(path)}`, STEP_TIMEOUT_MS, label);
}

/** Espera o texto aparecer na página. */
export function waitForText(page, text) {
  const expression = `document.body.innerText.includes(${JSON.stringify(text)})`;
  return page.waitFor(expression, STEP_TIMEOUT_MS, text);
}

/** Preenche o passo 1 como o dono faria: digita, toca nos cartões e no botão. */
export async function fillStoreStep(page) {
  await page.typeInto('input[name="name"]', STORE_NAME);
  await page.typeInto('input[name="city"]', 'Campinas');
  await page.click('text=Hamburgueria');
  await page.click('text=iFood');
  await page.click('text=Continuar para o plano');
}

// A loja existe no banco e é do dono: o /me pela página traz o nome e o próximo passo.
async function checkStoreCreated(page) {
  await page.waitFor("location.pathname !== '/cadastro/1'", STEP_TIMEOUT_MS, 'saída do passo 1');
  const me = await page.evaluate(
    "fetch('/api/v1/me', { credentials: 'same-origin' }).then((response) => response.json())",
  );
  assertSmoke(me?.store?.name === STORE_NAME, `loja no /me = ${JSON.stringify(me?.store)}`);
  assertSmoke(me.nextStep !== 'store', `nextStep ainda é ${me.nextStep}`);
}

// Desde a plan 01-13, com o cadastro em aberto a Início não é tela de passo: o dono pula o plano e
// as promoções ("Faço depois", D-03) e o passo 3 conclui o cadastro e leva à Início.
async function skipToHome(page) {
  await waitForPath(page, '/cadastro/2', '/cadastro/2');
  await page.click('text=Faço depois');
  await waitForPath(page, '/cadastro/3', '/cadastro/3');
  await page.click('text=Faço depois');
  await waitForPath(page, '/', 'Início em /');
}

async function checkHomeShowsStore(page) {
  await skipToHome(page);
  await page.navigate(`${APP_URL}/`);
  await waitForPath(page, '/', 'Início em /');
  await waitForText(page, STORE_NAME);
  await waitForText(page, HOME_TITLE);
}

async function runChecks(context, page) {
  await context.check('(skeleton) entrar pelo código do e-mail', () =>
    signInWithEmailCode(page, smokeEmail('skeleton'), context),
  );
  await context.check('(skeleton) chegou em /cadastro/1', () =>
    waitForPath(page, '/cadastro/1', '/cadastro/1'),
  );
  await context.check('(skeleton) loja criada', async () => {
    await fillStoreStep(page);
    await checkStoreCreated(page);
  });
  await context.check('(skeleton) Início mostra o nome da loja', () => checkHomeShowsStore(page));
}

/** Roda o fluxo com um navegador novo e um e-mail e IP fictícios novos (limites do GoTrue e do DO). */
export async function run(context) {
  let browser = null;
  try {
    browser = await launchBrowser();
    const page = await browser.openPage('about:blank');
    await page.setExtraHttpHeaders({ 'cf-connecting-ip': smokeIp() });
    await runChecks(context, page);
  } catch (error) {
    await context.check('(skeleton) navegador headless', () => Promise.reject(error));
  } finally {
    await browser?.close();
  }
}
