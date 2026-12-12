// Fluxo `plan` do smoke (plan 01-12): no navegador real, o dono entra com o código do e-mail,
// cria a loja no passo 1 e, no passo 2, escolhe "Plano Entrega". A comissão vem preenchida com a
// referência da API (23) e, depois de "Continuar para as promoções", o resumo da loja traz o plano
// gravado no Postgres local, valendo desde hoje em São Paulo (data do cadastro, decisão 5).
// Uso: pnpm db:start && pnpm smoke:local --flow plan
import { launchBrowser } from '../../lib/cdp-browser.mjs';
import { assertSmoke } from '../smoke-context.mjs';
import { smokeEmail, smokeIp } from './auth.mjs';
import { fillStoreStep, waitForPath } from './skeleton.mjs';
import { signInWithEmailCode } from './web-login.mjs';

export const needsSupabase = true;

const STEP_TIMEOUT_MS = 20_000;
const COMMISSION_INPUT = 'input[name="commission"]';

/** Hoje em São Paulo, AAAA-MM-DD (mesma regra da API). */
function todayInSaoPaulo() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function fetchJsonExpression(path) {
  return `fetch(${JSON.stringify(path)}, { credentials: 'same-origin' }).then((r) => r.json())`;
}

/** Escolhe "Plano Entrega" e espera a comissão de referência (23) no campo (também usado pelo fluxo `onboarding`). */
export async function chooseDeliveryPlan(page) {
  await page.click('text=Plano Entrega');
  const expression = `document.querySelector(${JSON.stringify(COMMISSION_INPUT)})?.value === '23'`;
  await page.waitFor(expression, STEP_TIMEOUT_MS, 'comissão de referência 23');
}

async function continueToPromotions(page) {
  await page.click('text=Continuar para as promoções');
  await page.waitFor("location.pathname !== '/cadastro/2'", STEP_TIMEOUT_MS, 'saída do passo 2');
}

// O plano gravado, lido de volta pela própria página (cookies e RLS do dono).
async function readSavedPlan(page) {
  const me = await page.evaluate(fetchJsonExpression('/api/v1/me'));
  assertSmoke(typeof me?.store?.id === 'string', `loja no /me = ${JSON.stringify(me?.store)}`);
  const store = await page.evaluate(fetchJsonExpression(`/api/v1/stores/${me.store.id}`));
  return store?.ifoodPlan ?? null;
}

async function runChecks(context, page) {
  await context.check('(plan) entrar pelo código do e-mail', () =>
    signInWithEmailCode(page, smokeEmail('plan'), context),
  );
  await context.check('(plan) passo 1 leva ao passo 2', async () => {
    await waitForPath(page, '/cadastro/1', '/cadastro/1');
    await fillStoreStep(page);
    await waitForPath(page, '/cadastro/2', '/cadastro/2');
  });
  await context.check('(plan) comissão de referência 23', () => chooseDeliveryPlan(page));
  await continueToPromotions(page);
  const plan = await readSavedPlan(page);
  await context.check('(plan) plano gravado', async () => {
    assertSmoke(plan?.planType === 'delivery', `ifoodPlan = ${JSON.stringify(plan)}`);
    assertSmoke(plan.commissionRate === '0.2300', `commissionRate = ${plan.commissionRate}`);
  });
  await context.check('(plan) vale desde hoje', async () => {
    const today = todayInSaoPaulo();
    assertSmoke(
      plan?.validFromDate === today,
      `validFromDate = ${plan?.validFromDate}, hoje = ${today}`,
    );
  });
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
    await context.check('(plan) navegador headless', () => Promise.reject(error));
  } finally {
    await browser?.close();
  }
}
