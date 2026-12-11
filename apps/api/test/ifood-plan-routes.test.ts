import { IfoodPlanViewSchema } from '@audry/contracts/ifood-plan';
import { describe, expect, it } from 'vitest';
import { mutationHeaders, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

// FakeClock começa em 2026-12-11 12:00 UTC: hoje em São Paulo é 2026-12-11.
const TODAY = '2026-12-11';
const STORE_CREATED = '2026-12-01';
const OWN_STORE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_STORE_ID = '77777777-7777-4777-8777-777777777777';
const OTHER_OWNER_ID = '66666666-6666-4666-8666-666666666666';

type ErrorBody = { error: { code: string; fields?: Record<string, string> } };

function apiWithStores(): TestApi {
  const api = new TestApi();
  api.fakes.ifoodPlanStore.addStore(OWNER_IDENTITY.userId, OWN_STORE_ID, STORE_CREATED);
  api.fakes.ifoodPlanStore.addStore(OTHER_OWNER_ID, OTHER_STORE_ID, STORE_CREATED);
  return api;
}

async function putPlan(api: TestApi, storeId: string, body: unknown): Promise<Response> {
  const headers = await mutationHeaders(api.signIn());
  const init = { method: 'PUT', headers, body: JSON.stringify(body) };
  return api.request(`/api/v1/stores/${storeId}/ifood-plan`, init);
}

const DELIVERY = { planType: 'delivery', commissionRate: '0.2300' } as const;
const BASIC = { planType: 'basic', commissionRate: '0.1200' } as const;

describe('PUT /api/v1/stores/:storeId/ifood-plan (CONTA-07, D-09)', () => {
  it('primeiro plano vale desde o cadastro da loja (decisão 5) e volta como vigente', async () => {
    const api = apiWithStores();
    const response = await putPlan(api, OWN_STORE_ID, { ...DELIVERY, validFromDate: TODAY });

    expect(response.status).toBe(200);
    expect(IfoodPlanViewSchema.parse(await response.json())).toEqual({
      ...DELIVERY,
      validFromDate: STORE_CREATED,
    });
  });

  it('trocar de Básico para Entrega hoje grava linha nova e mantém a antiga', async () => {
    const api = apiWithStores();
    await putPlan(api, OWN_STORE_ID, BASIC);
    const response = await putPlan(api, OWN_STORE_ID, { ...DELIVERY, validFromDate: TODAY });

    expect(await response.json()).toEqual({ ...DELIVERY, validFromDate: TODAY });
    expect(api.fakes.ifoodPlanStore.plansOf(OWN_STORE_ID)).toEqual([
      { ...BASIC, validFromDate: STORE_CREATED },
      { ...DELIVERY, validFromDate: TODAY },
    ]);
  });

  it('salvar duas vezes no mesmo dia atualiza a linha do dia', async () => {
    const api = apiWithStores();
    await putPlan(api, OWN_STORE_ID, BASIC);
    await putPlan(api, OWN_STORE_ID, BASIC);
    await putPlan(api, OWN_STORE_ID, { ...DELIVERY, commissionRate: '0.2750' });

    expect(api.fakes.ifoodPlanStore.plansOf(OWN_STORE_ID)).toEqual([
      { ...BASIC, validFromDate: STORE_CREATED },
      { ...DELIVERY, commissionRate: '0.2750', validFromDate: TODAY },
    ]);
  });

  it.each([
    ['no futuro', '2026-12-12'],
    ['antes do cadastro', '2026-11-30'],
  ])('validFromDate %s → 422 com fields.validFromDate', async (_label, validFromDate) => {
    const api = apiWithStores();
    await putPlan(api, OWN_STORE_ID, BASIC);
    const response = await putPlan(api, OWN_STORE_ID, { ...DELIVERY, validFromDate });
    const body = (await response.json()) as ErrorBody;

    expect(response.status).toBe(422);
    expect(Object.keys(body.error.fields ?? {})).toEqual(['validFromDate']);
    expect(api.fakes.ifoodPlanStore.plansOf(OWN_STORE_ID)).toHaveLength(1);
  });

  it.each(['1.5', '-0.1', '0.12345', '23'])(
    'commissionRate %s → 422 com fields.commissionRate e nada gravado',
    async (commissionRate) => {
      const api = apiWithStores();
      const response = await putPlan(api, OWN_STORE_ID, { ...DELIVERY, commissionRate });
      const body = (await response.json()) as ErrorBody;

      expect(response.status).toBe(422);
      expect(Object.keys(body.error.fields ?? {})).toEqual(['commissionRate']);
      expect(api.fakes.ifoodPlanStore.plansOf(OWN_STORE_ID)).toEqual([]);
    },
  );

  it('campo extra no corpo (storeId) → 422 (strictObject)', async () => {
    const api = apiWithStores();
    const response = await putPlan(api, OWN_STORE_ID, { ...DELIVERY, storeId: OTHER_STORE_ID });

    expect(response.status).toBe(422);
  });

  it('loja de outro dono, inexistente e id malformado → o mesmo 404, sem gravar nada', async () => {
    const api = apiWithStores();
    const statuses = await Promise.all(
      [OTHER_STORE_ID, '88888888-8888-4888-8888-888888888888', 'nao-e-uuid'].map(
        async (storeId) => (await putPlan(api, storeId, DELIVERY)).status,
      ),
    );

    expect(statuses).toEqual([404, 404, 404]);
    expect(api.fakes.ifoodPlanStore.plansOf(OTHER_STORE_ID)).toEqual([]);
  });

  it('sem X-CSRF-Token → 403 e nada gravado', async () => {
    const api = apiWithStores();
    const { 'x-csrf-token': _csrf, ...headers } = await mutationHeaders(api.signIn());
    const init = { method: 'PUT', headers, body: JSON.stringify(DELIVERY) };
    const response = await api.request(`/api/v1/stores/${OWN_STORE_ID}/ifood-plan`, init);

    expect(response.status).toBe(403);
    expect(api.fakes.ifoodPlanStore.plansOf(OWN_STORE_ID)).toEqual([]);
  });
});
