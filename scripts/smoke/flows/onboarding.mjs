// Fluxo `onboarding` do smoke (plan 01-13): os 3 passos do cadastro no navegador real. O dono entra
// com o código do e-mail, cria a loja, escolhe "Plano Entrega", cadastra um cupom de R$ 10 em
// todos os dias e toca em "Concluir cadastro". A Início mostra o plano e "1 promoção cadastrada",
// e a guarda devolve /cadastro/1 para / (cadastro concluído).
// Uso: pnpm db:start && pnpm smoke:local --flow onboarding
import { launchBrowser } from '../../lib/cdp-browser.mjs';
import { smokeEmail, smokeIp } from './auth.mjs';
import { chooseDeliveryPlan } from './plan.mjs';
import { APP_URL, fillStoreStep, waitForPath, waitForText } from './skeleton.mjs';
import { signInWithEmailCode } from './web-login.mjs';

export const needsSupabase = true;

async function reachPromotionsStep(page) {
  await waitForPath(page, '/cadastro/1', '/cadastro/1');
  await fillStoreStep(page);
  await waitForPath(page, '/cadastro/2', '/cadastro/2');
  await chooseDeliveryPlan(page);
  await page.click('text=Continuar para as promoções');
  await waitForPath(page, '/cadastro/3', '/cadastro/3');
}

// Cupom: o valor já vem em R$ (padrão do UI-SPEC) e os 7 dias já vêm marcados.
async function saveCoupon(page) {
  await page.click('text=Adicionar promoção');
  await page.click('text=Cupom');
  await page.typeInto('input[name="discountValue"]', '10');
  await page.click('text=Salvar promoção');
  await waitForText(page, 'Cupom de R$ 10,00');
  await waitForText(page, 'Todos os dias · Sem data definida');
}

async function completeOnboarding(page) {
  await page.click('text=Concluir cadastro');
  await waitForPath(page, '/', 'Início em /');
}

async function checkHome(page) {
  await waitForText(page, 'Plano Entrega · comissão 23%');
  await waitForText(page, '1 promoção cadastrada');
}

async function checkGuard(page) {
  await page.navigate(`${APP_URL}/cadastro/1`);
  await waitForPath(page, '/', 'guarda leva /cadastro/1 para /');
}

async function runChecks(context, page) {
  await context.check('(onboarding) entrar pelo código do e-mail', () =>
    signInWithEmailCode(page, smokeEmail('onboarding'), context),
  );
  await context.check('(onboarding) passos 1 e 2 levam ao passo 3', () =>
    reachPromotionsStep(page),
  );
  await context.check('(onboarding) cupom salvo', () => saveCoupon(page));
  await context.check('(onboarding) cadastro concluído', () => completeOnboarding(page));
  await context.check('(onboarding) Início com 1 promoção', () => checkHome(page));
  await context.check('(onboarding) guarda volta para /', () => checkGuard(page));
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
    await context.check('(onboarding) navegador headless', () => Promise.reject(error));
  } finally {
    await browser?.close();
  }
}
