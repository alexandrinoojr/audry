import { describe, expect, it } from 'vitest';
import { mutationHeaders, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

// PATCH /api/v1/stores/:storeId/settings: edição do perfil da loja depois do cadastro (decisão do
// dono em 2026-12-12), com o mesmo StoreProfileInputSchema do passo 1.
const OWN_STORE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_STORE_ID = '77777777-7777-4777-8777-777777777777';
const OTHER_OWNER_ID = '66666666-6666-4666-8666-666666666666';

type ErrorBody = { error: { code: string; fields?: Record<string, string> } };

const EDITED_PROFILE = {
  name: 'Açaí da Praça',
  city: 'Campinas',
  menuType: 'acai',
  channels: { ifood: true, whatsapp: true, counter: false },
} as const;

function apiWithStores(): TestApi {
  const api = new TestApi();
  api.fakes.storeProfileUpdater.addStore(OWNER_IDENTITY.userId, OWN_STORE_ID);
  api.fakes.storeProfileUpdater.addStore(OTHER_OWNER_ID, OTHER_STORE_ID);
  return api;
}

async function patchSettings(api: TestApi, storeId: string, body: unknown): Promise<Response> {
  const headers = await mutationHeaders(api.signIn());
  const path = `/api/v1/stores/${storeId}/settings`;
  return api.request(path, { method: 'PATCH', headers, body: JSON.stringify(body) });
}

describe('PATCH /api/v1/stores/:storeId/settings', () => {
  it('grava nome, cidade, cardápio e canais da própria loja → 204', async () => {
    const api = apiWithStores();
    const response = await patchSettings(api, OWN_STORE_ID, EDITED_PROFILE);

    expect(response.status).toBe(204);
    expect(api.fakes.storeProfileUpdater.profileOf(OWN_STORE_ID)).toEqual(EDITED_PROFILE);
  });

  it('apara espaços do nome e da cidade, como no passo 1', async () => {
    const api = apiWithStores();
    await patchSettings(api, OWN_STORE_ID, { ...EDITED_PROFILE, name: '  Açaí da Praça  ' });

    expect(api.fakes.storeProfileUpdater.profileOf(OWN_STORE_ID)?.name).toBe('Açaí da Praça');
  });

  it('loja de outro dono, inexistente e id malformado → o mesmo 404, nada gravado', async () => {
    const api = apiWithStores();
    const ids = [OTHER_STORE_ID, '88888888-8888-4888-8888-888888888888', 'nao-e-uuid'];
    const responses = await Promise.all(ids.map((id) => patchSettings(api, id, EDITED_PROFILE)));
    const codes = await Promise.all(
      responses.map(async (res) => ((await res.json()) as ErrorBody).error.code),
    );

    expect(responses.map((res) => res.status)).toEqual([404, 404, 404]);
    expect(codes).toEqual(['NOT_FOUND', 'NOT_FOUND', 'NOT_FOUND']);
    expect(api.fakes.storeProfileUpdater.profileOf(OTHER_STORE_ID)).toBeNull();
  });

  it('nenhum canal marcado → 422 apontando channels, nada gravado', async () => {
    const api = apiWithStores();
    const channels = { ifood: false, whatsapp: false, counter: false };
    const response = await patchSettings(api, OWN_STORE_ID, { ...EDITED_PROFILE, channels });
    const body = (await response.json()) as ErrorBody;

    expect(response.status).toBe(422);
    expect(Object.keys(body.error.fields ?? {})).toContain('channels');
    expect(api.fakes.storeProfileUpdater.profileOf(OWN_STORE_ID)).toBeNull();
  });

  it('campo a mais (storeId no corpo) → 422 (strictObject), nada gravado', async () => {
    const api = apiWithStores();
    const response = await patchSettings(api, OWN_STORE_ID, {
      ...EDITED_PROFILE,
      storeId: OTHER_STORE_ID,
    });

    expect(response.status).toBe(422);
    expect(api.fakes.storeProfileUpdater.profileOf(OWN_STORE_ID)).toBeNull();
  });

  it('sem X-CSRF-Token → 403 e nada gravado', async () => {
    const api = apiWithStores();
    const { 'x-csrf-token': _csrf, ...headers } = await mutationHeaders(api.signIn());
    const path = `/api/v1/stores/${OWN_STORE_ID}/settings`;
    const body = JSON.stringify(EDITED_PROFILE);
    const response = await api.request(path, { method: 'PATCH', headers, body });

    expect(response.status).toBe(403);
    expect(api.fakes.storeProfileUpdater.profileOf(OWN_STORE_ID)).toBeNull();
  });

  it('sem sessão → 401 e nada gravado', async () => {
    const api = apiWithStores();
    const { cookie: _cookie, ...headers } = await mutationHeaders('');
    const path = `/api/v1/stores/${OWN_STORE_ID}/settings`;
    const body = JSON.stringify(EDITED_PROFILE);
    const response = await api.request(path, { method: 'PATCH', headers, body });

    expect(response.status).toBe(401);
    expect(api.fakes.storeProfileUpdater.profileOf(OWN_STORE_ID)).toBeNull();
  });
});
