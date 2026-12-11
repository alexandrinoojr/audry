import { OnboardingCreatedSchema } from '@audry/contracts/onboarding';
import { describe, expect, it } from 'vitest';
import { createCsrfToken } from '../src/shared/security/csrf-token';
import { buildValidTestEnv } from './fakes/fake-env';
import { APP_TEST_ORIGIN, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

const ONBOARDING_PATH = '/api/v1/onboarding';

type ErrorBody = { error: { code: string; fields?: Record<string, string> } };

function validStoreBody(): Record<string, unknown> {
  return {
    name: 'Hamburgueria do Bairro',
    city: 'Campinas',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: false, counter: false },
  };
}

async function mutationHeaders(cookie: string): Promise<Record<string, string>> {
  const csrfKey = buildValidTestEnv().CSRF_SIGNING_KEY ?? '';
  return {
    origin: APP_TEST_ORIGIN,
    'content-type': 'application/json',
    'x-csrf-token': await createCsrfToken(OWNER_IDENTITY.sessionId, csrfKey),
    cookie,
  };
}

async function postOnboarding(api: TestApi, body: unknown): Promise<Response> {
  const headers = await mutationHeaders(api.signIn());
  return api.request(ONBOARDING_PATH, { method: 'POST', headers, body: JSON.stringify(body) });
}

describe('POST /api/v1/onboarding (CONTA-06, D-05)', () => {
  it('cria a loja e responde 201 com id e nome', async () => {
    const api = new TestApi();
    const response = await postOnboarding(api, validStoreBody());
    const body = OnboardingCreatedSchema.parse(await response.json());

    expect(response.status).toBe(201);
    expect(body.store.name).toBe('Hamburgueria do Bairro');
    expect(api.fakes.storeCreator.calls).toHaveLength(1);
  });

  it('e-mail e nome do perfil vêm do JWT verificado, e o texto chega sem espaços nas pontas', async () => {
    const api = new TestApi();
    await postOnboarding(api, { ...validStoreBody(), name: '  Loja  ', city: ' Campinas ' });
    const call = api.fakes.storeCreator.calls[0];

    expect(call?.userId).toBe(OWNER_IDENTITY.userId);
    expect(call?.profile).toEqual({ email: OWNER_IDENTITY.email, fullName: null });
    expect(call?.input.name).toBe('Loja');
    expect(call?.input.city).toBe('Campinas');
  });

  it('canais todos falsos → 422 com fields.channels (D-02)', async () => {
    const api = new TestApi();
    const noChannel = { ifood: false, whatsapp: false, counter: false };
    const response = await postOnboarding(api, { ...validStoreBody(), channels: noChannel });
    const body = (await response.json()) as ErrorBody;

    expect(response.status).toBe(422);
    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(Object.keys(body.error.fields ?? {})).toEqual(['channels']);
    expect(api.fakes.storeCreator.calls).toHaveLength(0);
  });

  it('e-mail no corpo é recusado pelo strictObject (T-01-38)', async () => {
    const api = new TestApi();
    const response = await postOnboarding(api, { ...validStoreBody(), email: 'outro@exemplo.com' });

    expect(response.status).toBe(422);
    expect(api.fakes.storeCreator.calls).toHaveLength(0);
  });

  it('segunda loja da mesma conta → 409 STORE_ALREADY_EXISTS', async () => {
    const api = new TestApi();
    await postOnboarding(api, validStoreBody());
    const response = await postOnboarding(api, validStoreBody());

    expect(response.status).toBe(409);
    expect(((await response.json()) as ErrorBody).error.code).toBe('STORE_ALREADY_EXISTS');
  });

  it('sem CSRF responde 403 e não cria nada (T-01-39)', async () => {
    const api = new TestApi();
    const headers = await mutationHeaders(api.signIn());
    delete headers['x-csrf-token'];
    const init = { method: 'POST', headers, body: JSON.stringify(validStoreBody()) };
    const response = await api.request(ONBOARDING_PATH, init);

    expect(response.status).toBe(403);
    expect(api.fakes.storeCreator.calls).toHaveLength(0);
  });

  it('sem sessão responde 401', async () => {
    const api = new TestApi();
    const headers = { origin: APP_TEST_ORIGIN, 'content-type': 'application/json' };
    const init = { method: 'POST', headers, body: JSON.stringify(validStoreBody()) };

    expect((await api.request(ONBOARDING_PATH, init)).status).toBe(401);
  });
});
