// Fluxo `idor` do smoke (plan 01-14, T-01-47, CONTA-12): dois donos reais no stack local, só HTTP
// (um pote de cookies por dono, sem navegador). A cria loja, plano e uma promoção; B cria a
// própria loja e, com a sessão e o CSRF dele, chama TODAS as rotas da loja de A: cada uma tem de
// responder 404. No fim, como A, a loja, o plano e a promoção continuam iguais.
// Uso: pnpm db:start && pnpm smoke:local --flow idor
import { assertSmoke, createSmokeContext } from '../smoke-context.mjs';
import { readMe, signInWithEmailCode, smokeEmail, webHeaders } from './auth.mjs';

export const needsSupabase = true;

const STORE_A_PROFILE = {
  name: 'Hamburgueria do Smoke A',
  city: 'Campinas',
  menuType: 'burger',
  channels: { ifood: true, whatsapp: false, counter: false },
};
const STORE_B_PROFILE = { ...STORE_A_PROFILE, name: 'Açaí do Smoke B', menuType: 'acai' };
const DELIVERY_PLAN = { planType: 'delivery', commissionRate: '0.2300' };
const COUPON = {
  campaignType: 'coupon',
  discount: { kind: 'amount', amountCents: 1000 },
  weekdays: [0, 1, 2, 3, 4, 5, 6],
};

/** Mutação com a sessão do pote e o CSRF do /me; devolve a resposta sem conferir o status. */
function sendAs(owner, method, path, body = {}) {
  return owner.context.fetchWithCookies(path, {
    method,
    headers: webHeaders({ 'x-csrf-token': owner.csrfToken }),
    body: JSON.stringify(body),
  });
}

async function expectJson(response, status, label) {
  assertSmoke(response.status === status, `${label} = ${response.status}, esperado ${status}`);
  return response.json();
}

/** Entra com um e-mail novo, cria a loja pelo passo 1 da API e devolve o dono com o id da loja. */
async function signUpOwner(context, label, profile) {
  const email = smokeEmail(label);
  await signInWithEmailCode(context, email);
  const me = await readMe(context, email);
  const owner = { context, csrfToken: me.csrfToken, storeId: null };
  const created = await expectJson(
    await sendAs(owner, 'POST', '/api/v1/onboarding', profile),
    201,
    `POST /onboarding (${label})`,
  );
  return { ...owner, storeId: created.store.id };
}

/** A grava o plano Entrega e um cupom; devolve o id da promoção. */
async function seedPlanAndCoupon(ownerA) {
  const base = `/api/v1/stores/${ownerA.storeId}`;
  await expectJson(
    await sendAs(ownerA, 'PUT', `${base}/ifood-plan`, DELIVERY_PLAN),
    200,
    'PUT plano',
  );
  const campaign = await expectJson(
    await sendAs(ownerA, 'POST', `${base}/campaigns`, COUPON),
    201,
    'POST promoção',
  );
  return campaign.id;
}

/** Todas as rotas da loja de A, com o corpo válido de cada uma (o mesmo que A usaria). */
function routesOfStoreA(storeId, campaignId) {
  const base = `/api/v1/stores/${storeId}`;
  const campaign = `${base}/campaigns/${campaignId}`;
  return [
    { method: 'GET', path: base },
    { method: 'PUT', path: `${base}/ifood-plan`, body: DELIVERY_PLAN },
    { method: 'GET', path: `${base}/campaigns` },
    { method: 'POST', path: `${base}/campaigns`, body: COUPON },
    { method: 'PATCH', path: campaign, body: COUPON },
    { method: 'POST', path: `${campaign}/end`, body: {} },
    { method: 'DELETE', path: campaign, body: {} },
    { method: 'POST', path: `${base}/onboarding/complete`, body: {} },
    { method: 'PATCH', path: `${base}/settings`, body: STORE_B_PROFILE },
  ];
}

async function callAs(owner, route) {
  if (route.method === 'GET') return owner.context.fetchWithCookies(route.path);
  return sendAs(owner, route.method, route.path, route.body);
}

async function expectNotFound(ownerB, route) {
  const response = await callAs(ownerB, route);
  const body = await response.json().catch(() => null);
  assertSmoke(response.status === 404, `status ${response.status}, esperado 404`);
  assertSmoke(body?.error?.code === 'NOT_FOUND', `código ${body?.error?.code}, esperado NOT_FOUND`);
}

/** Como A: nome, plano, promoção (sem fim) e cadastro em aberto iguais ao que A gravou. */
async function checkStoreAUnchanged(ownerA, campaignId) {
  const base = `/api/v1/stores/${ownerA.storeId}`;
  const store = await expectJson(await ownerA.context.fetchWithCookies(base), 200, 'GET loja A');
  assertSmoke(store.name === STORE_A_PROFILE.name, `nome da loja A virou "${store.name}"`);
  assertSmoke(store.menuType === 'burger', `cardápio da loja A virou ${store.menuType}`);
  assertSmoke(store.ifoodPlan?.commissionRate === '0.2300', 'plano de A mudou');
  assertSmoke(store.campaignCount === 1, `loja A com ${store.campaignCount} promoções, esperado 1`);
  assertSmoke(store.onboardingCompletedAt === null, 'cadastro de A foi concluído por B');
  const list = await expectJson(
    await ownerA.context.fetchWithCookies(`${base}/campaigns`),
    200,
    'GET promoções A',
  );
  const coupon = list.campaigns.find((campaign) => campaign.id === campaignId);
  assertSmoke(coupon !== undefined, 'promoção de A sumiu');
  assertSmoke(coupon.endDate === null, `promoção de A encerrada em ${coupon.endDate}`);
}

/** Controle positivo: A edita os dados da própria loja pela mesma rota (204) e lê o nome novo. */
async function checkOwnerEditsSettings(ownerA) {
  const base = `/api/v1/stores/${ownerA.storeId}`;
  const edited = { ...STORE_A_PROFILE, name: 'Hamburgueria do Smoke A Editada' };
  const response = await sendAs(ownerA, 'PATCH', `${base}/settings`, edited);
  assertSmoke(response.status === 204, `PATCH settings de A = ${response.status}, esperado 204`);
  const store = await expectJson(await ownerA.context.fetchWithCookies(base), 200, 'GET loja A');
  assertSmoke(store.name === edited.name, `nome da loja A = "${store.name}", esperado o editado`);
}

export async function run(context) {
  const state = { ownerA: null, ownerB: null, campaignId: null };
  await context.check('(idor) dono A entra e cria loja, plano e promoção', async () => {
    state.ownerA = await signUpOwner(context, 'idor-a', STORE_A_PROFILE);
    state.campaignId = await seedPlanAndCoupon(state.ownerA);
  });
  await context.check('(idor) dono B entra e cria a própria loja', async () => {
    state.ownerB = await signUpOwner(
      createSmokeContext(context.baseUrl),
      'idor-b',
      STORE_B_PROFILE,
    );
  });
  if (state.ownerA === null || state.ownerB === null) return;
  for (const route of routesOfStoreA(state.ownerA.storeId, state.campaignId)) {
    const label = `${route.method} ${route.path.replace(state.ownerA.storeId, 'A')}`;
    await context.check(`(idor) B → ${label.replace(state.campaignId, 'PROMO_A')} = 404`, () =>
      expectNotFound(state.ownerB, route),
    );
  }
  await context.check('(idor) dados de A intactos', () =>
    checkStoreAUnchanged(state.ownerA, state.campaignId),
  );
  await context.check('(idor) A edita os dados da própria loja (204)', () =>
    checkOwnerEditsSettings(state.ownerA),
  );
}
