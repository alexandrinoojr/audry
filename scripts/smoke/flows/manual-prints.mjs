// Fluxo `manual-prints` do smoke (plan 01-16, D-20): tira os prints dos artigos 1 a 3 do manual
// no app real, no stack local, só com a loja e o e-mail fictícios. Percorre o cadastro como o dono
// e grava docs/manual/img/ARQUIVO (390 x 844) na ordem de MANUAL_PRINTS. A tela do código é
// capturada antes de digitar: nenhum código aparece na imagem.
// Uso: pnpm db:start && pnpm smoke:local --flow manual-prints
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../../lib/cdp-browser.mjs';
import { waitForEmailCode } from '../../lib/mailpit.mjs';
import {
  FICTITIOUS_EMAIL,
  FICTITIOUS_STORE,
  MANUAL_PRINTS,
  PRINT_VIEWPORT,
  runEmail,
} from '../manual-print-list.mjs';
import { smokeIp } from './auth.mjs';
import { chooseDeliveryPlan } from './plan.mjs';
import { APP_URL, waitForPath, waitForText } from './skeleton.mjs';

export const needsSupabase = true;

const IMAGE_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'docs',
  'manual',
  'img',
);
const PRINT_WAIT_MS = 10_000;
// Tempo para a transição do modal e o foco do título assentarem antes do print.
const SETTLE_MS = 400;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function typeSignInEmail(page) {
  await page.navigate(`${APP_URL}/entrar`);
  await page.typeInto('input[name="email"]', FICTITIOUS_EMAIL);
}

// Formulário novo (recarrega /entrar) com o e-mail da execução; abre o campo do código vazio.
async function requestCode(page, state) {
  await page.navigate(`${APP_URL}/entrar`);
  await page.typeInto('input[name="email"]', state.email);
  state.codeSentAt = new Date();
  await page.click('text=Receber link por e-mail');
  await page.waitForSelector('text=Olhe seu e-mail');
  await page.click('text=Digite o código do e-mail');
  await page.waitForSelector('input[name="code"]');
}

async function signInAndFillStore(page, state) {
  const code = await waitForEmailCode(state.email, { since: state.codeSentAt });
  await page.typeInto('input[name="code"]', code);
  await page.click('text=Entrar com o código');
  await waitForPath(page, '/cadastro/1', '/cadastro/1');
  await page.typeInto('input[name="name"]', FICTITIOUS_STORE.name);
  await page.typeInto('input[name="city"]', FICTITIOUS_STORE.city);
  await page.click(`text=${FICTITIOUS_STORE.menuType}`);
  await page.click(`text=${FICTITIOUS_STORE.salesChannel}`);
}

async function choosePlan(page) {
  await page.click('text=Continuar para o plano');
  await waitForPath(page, '/cadastro/2', '/cadastro/2');
  await chooseDeliveryPlan(page);
}

async function fillCoupon(page) {
  await page.click('text=Continuar para as promoções');
  await waitForPath(page, '/cadastro/3', '/cadastro/3');
  await page.click('text=Adicionar promoção');
  await page.click('text=Cupom');
  await page.typeInto('input[name="discountValue"]', '10');
}

async function saveTwoPromotions(page) {
  await page.click('text=Salvar promoção');
  await waitForText(page, 'Cupom de R$ 10,00');
  await page.click('text=Adicionar outra promoção');
  await page.click('text=Entrega grátis');
  await page.click('text=Salvar promoção');
  await page.waitFor(
    "[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Remover promoção').length === 2",
    PRINT_WAIT_MS,
    'duas promoções na lista',
  );
}

async function askRemoveCoupon(page) {
  await page.click('text=Remover promoção');
}

// Mantém as duas promoções ("Manter promoção") e conclui o cadastro.
async function keepAndComplete(page) {
  await page.click('text=Manter promoção');
  await page.click('text=Concluir cadastro');
}

async function openPlanSection(page) {
  await page.navigate(`${APP_URL}/minha-loja#plano`);
}

/** Ação que leva a página até cada tela, pelo nome do arquivo do print. */
export const PRINT_ACTIONS = Object.freeze({
  '01-entrar.png': typeSignInEmail,
  '01-codigo.png': requestCode,
  '01-passo-1-loja.png': signInAndFillStore,
  '02-passo-2-plano.png': choosePlan,
  '03-passo-3-promocao.png': fillCoupon,
  '03-lista-promocoes.png': saveTwoPromotions,
  '03-remover-promocao.png': askRemoveCoupon,
  '01-inicio.png': keepAndComplete,
  '02-minha-loja-plano.png': openPlanSection,
});

// Leva o seletor ao topo (ou a página ao topo) e tira o foco, para não sair anel nem cursor.
function framingExpression(scrollTo) {
  const scroll =
    scrollTo === null
      ? 'window.scrollTo(0, 0);'
      : `document.querySelector(${JSON.stringify(scrollTo)}).scrollIntoView({ block: 'start' }); window.scrollBy(0, -16);`;
  return `(() => { document.activeElement?.blur(); ${scroll} return true; })()`;
}

async function capture(page, print) {
  const routeCheck = `location.pathname === ${JSON.stringify(print.route)}`;
  await page.waitFor(routeCheck, PRINT_WAIT_MS, `${print.file}: rota ${print.route}`);
  const textCheck = `document.body.innerText.includes(${JSON.stringify(print.waitForText)})`;
  await page.waitFor(textCheck, PRINT_WAIT_MS, `${print.file}: ${print.waitForText}`);
  await page.evaluate(framingExpression(print.scrollTo));
  await sleep(SETTLE_MS);
  await page.screenshot(join(IMAGE_DIR, print.file), PRINT_VIEWPORT.width, PRINT_VIEWPORT.height);
}

async function runPrints(context, page) {
  const state = { email: runEmail(Date.now()), codeSentAt: new Date() };
  for (const print of MANUAL_PRINTS) {
    await context.check(`(manual-prints) ${print.file}`, async () => {
      await PRINT_ACTIONS[print.file](page, state);
      await capture(page, print);
    });
  }
}

/** Roda o roteiro com um navegador novo, já no tamanho do celular, e um IP fictício novo. */
export async function run(context) {
  let browser = null;
  try {
    browser = await launchBrowser();
    const page = await browser.openPage('about:blank');
    await page.setViewport(PRINT_VIEWPORT.width, PRINT_VIEWPORT.height);
    await page.setExtraHttpHeaders({ 'cf-connecting-ip': smokeIp() });
    await runPrints(context, page);
  } catch (error) {
    await context.check('(manual-prints) navegador headless', () => Promise.reject(error));
  } finally {
    await browser?.close();
  }
}
