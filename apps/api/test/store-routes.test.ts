import { type StoreSummary, StoreSummarySchema } from '@audry/contracts/store';
import { describe, expect, it } from 'vitest';
import { OWNER_IDENTITY, TestApi } from './fakes/test-deps';

const OWN_STORE: StoreSummary = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Hamburgueria do Bairro',
  city: 'Campinas',
  menuType: 'burger',
  channels: { ifood: true, whatsapp: true, counter: false },
  onboardingCompletedAt: null,
  ifoodPlan: null,
  campaignCount: 1,
};
const OTHER_OWNER_ID = '66666666-6666-4666-8666-666666666666';
const OTHER_STORE: StoreSummary = { ...OWN_STORE, id: '77777777-7777-4777-8777-777777777777' };

function apiWithStores(): TestApi {
  const api = new TestApi();
  api.fakes.storeReader.addStore(OWNER_IDENTITY.userId, OWN_STORE);
  api.fakes.storeReader.addStore(OTHER_OWNER_ID, OTHER_STORE);
  return api;
}

async function getStore(api: TestApi, storeId: string): Promise<Response> {
  return api.request(`/api/v1/stores/${storeId}`, { headers: { cookie: api.signIn() } });
}

// Corpo sem o traceId, que muda a cada requisição: o resto tem de ser idêntico.
async function errorWithoutTrace(response: Response): Promise<unknown> {
  const body = (await response.json()) as { error: { traceId?: string } };
  const { traceId: _trace, ...error } = body.error;
  return { status: response.status, error };
}

describe('GET /api/v1/stores/:storeId (CONTA-12, T-01-37)', () => {
  it('loja própria → 200 com o resumo no contrato', async () => {
    const response = await getStore(apiWithStores(), OWN_STORE.id);

    expect(response.status).toBe(200);
    expect(StoreSummarySchema.parse(await response.json())).toEqual(OWN_STORE);
  });

  it('loja de outro dono → 404 NOT_FOUND', async () => {
    const response = await getStore(apiWithStores(), OTHER_STORE.id);

    expect(await errorWithoutTrace(response)).toEqual({
      status: 404,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('outro dono, inexistente e id fora do formato respondem exatamente igual', async () => {
    const api = apiWithStores();
    const otherOwner = await errorWithoutTrace(await getStore(api, OTHER_STORE.id));
    const missing = await errorWithoutTrace(
      await getStore(api, '88888888-8888-4888-8888-888888888888'),
    );
    const malformed = await errorWithoutTrace(await getStore(api, 'nao-e-uuid'));

    expect(missing).toEqual(otherOwner);
    expect(malformed).toEqual(otherOwner);
  });

  it('id fora do formato nem chega ao leitor', async () => {
    const api = apiWithStores();
    await getStore(api, '1 OR 1=1');

    expect(api.fakes.storeReader.reads).toEqual([]);
  });

  it('a leitura usa o userId da sessão, nunca algo da requisição', async () => {
    const api = apiWithStores();
    await getStore(api, OWN_STORE.id);

    expect(api.fakes.storeReader.reads).toEqual([
      { userId: OWNER_IDENTITY.userId, storeId: OWN_STORE.id },
    ]);
  });

  it('sem sessão → 401', async () => {
    const response = await new TestApi().request(`/api/v1/stores/${OWN_STORE.id}`);

    expect(response.status).toBe(401);
  });
});
