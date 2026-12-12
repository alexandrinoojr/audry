import { describe, expect, it } from 'vitest';
import { mutationHeaders, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

const OWN_STORE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_STORE_ID = '77777777-7777-4777-8777-777777777777';
const OTHER_OWNER_ID = '66666666-6666-4666-8666-666666666666';

function apiWithStores(): TestApi {
  const api = new TestApi();
  api.fakes.onboardingCompleter.addStore(OWNER_IDENTITY.userId, OWN_STORE_ID);
  api.fakes.onboardingCompleter.addStore(OTHER_OWNER_ID, OTHER_STORE_ID);
  return api;
}

async function complete(api: TestApi, storeId: string): Promise<Response> {
  const headers = await mutationHeaders(api.signIn());
  const path = `/api/v1/stores/${storeId}/onboarding/complete`;
  return api.request(path, { method: 'POST', headers, body: '{}' });
}

describe('POST /api/v1/stores/:storeId/onboarding/complete (D-01, D-03)', () => {
  it('conclui o cadastro da própria loja → 204', async () => {
    const api = apiWithStores();
    const response = await complete(api, OWN_STORE_ID);

    expect(response.status).toBe(204);
    expect(api.fakes.onboardingCompleter.isCompleted(OWN_STORE_ID)).toBe(true);
  });

  it('concluir de novo também é 204 (idempotente)', async () => {
    const api = apiWithStores();
    await complete(api, OWN_STORE_ID);

    expect((await complete(api, OWN_STORE_ID)).status).toBe(204);
  });

  it('loja de outro dono, inexistente e id malformado → o mesmo 404, nada concluído', async () => {
    const api = apiWithStores();
    const ids = [OTHER_STORE_ID, '88888888-8888-4888-8888-888888888888', 'nao-e-uuid'];
    const statuses = await Promise.all(ids.map(async (id) => (await complete(api, id)).status));

    expect(statuses).toEqual([404, 404, 404]);
    expect(api.fakes.onboardingCompleter.isCompleted(OTHER_STORE_ID)).toBe(false);
  });

  it('sem X-CSRF-Token → 403 e nada concluído', async () => {
    const api = apiWithStores();
    const { 'x-csrf-token': _csrf, ...headers } = await mutationHeaders(api.signIn());
    const path = `/api/v1/stores/${OWN_STORE_ID}/onboarding/complete`;
    const response = await api.request(path, { method: 'POST', headers, body: '{}' });

    expect(response.status).toBe(403);
    expect(api.fakes.onboardingCompleter.isCompleted(OWN_STORE_ID)).toBe(false);
  });
});
