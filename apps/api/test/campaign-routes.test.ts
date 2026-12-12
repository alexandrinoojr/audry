import { CampaignListSchema, CampaignViewSchema } from '@audry/contracts/campaign';
import { describe, expect, it } from 'vitest';
import type { StoredCampaign } from '../src/modules/stores/application/campaign-store';
import { MAX_OPEN_CAMPAIGNS_PER_STORE } from '../src/modules/stores/domain/campaign-limits';
import { mutationHeaders, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

// FakeClock começa em 2026-12-11 12:00 UTC: hoje em São Paulo é 2026-12-11.
const OWN_STORE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_STORE_ID = '77777777-7777-4777-8777-777777777777';
const OTHER_OWNER_ID = '66666666-6666-4666-8666-666666666666';
const OWN_CAMPAIGN_ID = '44444444-4444-4444-8444-444444444444';
const OTHER_CAMPAIGN_ID = '55555555-5555-4555-8555-555555555555';
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

type ErrorBody = { error: { code: string; fields?: Record<string, string> } };

const COUPON_INPUT = {
  campaignType: 'coupon',
  discount: { kind: 'amount', amountCents: 1000 },
  weekdays: ALL_DAYS,
} as const;

function storedCampaign(id: string, overrides: Partial<StoredCampaign> = {}): StoredCampaign {
  return {
    id,
    campaignType: 'free_delivery',
    discountAmountCents: null,
    discountRate: null,
    startDate: null,
    endDate: null,
    weekdays: [1, 2, 3, 4, 5],
    ...overrides,
  };
}

function apiWithCampaigns(): TestApi {
  const api = new TestApi();
  api.fakes.campaignStore.addStore(OWNER_IDENTITY.userId, OWN_STORE_ID);
  api.fakes.campaignStore.addStore(OTHER_OWNER_ID, OTHER_STORE_ID);
  api.fakes.campaignStore.seed(OWN_STORE_ID, storedCampaign(OWN_CAMPAIGN_ID));
  api.fakes.campaignStore.seed(OTHER_STORE_ID, storedCampaign(OTHER_CAMPAIGN_ID));
  return api;
}

async function send(api: TestApi, method: string, path: string, body: unknown = {}) {
  const headers = await mutationHeaders(api.signIn());
  return api.request(`/api/v1${path}`, { method, headers, body: JSON.stringify(body) });
}

function campaignPath(storeId: string, campaignId: string): string {
  return `/stores/${storeId}/campaigns/${campaignId}`;
}

describe('GET /api/v1/stores/:storeId/campaigns', () => {
  it('lista as promoções da loja com os dias', async () => {
    const api = apiWithCampaigns();
    const response = await api.request(`/api/v1/stores/${OWN_STORE_ID}/campaigns`, {
      headers: { cookie: api.signIn() },
    });
    const { campaigns } = CampaignListSchema.parse(await response.json());

    expect(response.status).toBe(200);
    expect(campaigns.map((campaign) => campaign.id)).toEqual([OWN_CAMPAIGN_ID]);
    expect(campaigns[0]?.weekdays).toEqual([1, 2, 3, 4, 5]);
  });

  it('loja de outro dono, inexistente e id malformado → o mesmo 404, nunca lista vazia', async () => {
    const api = apiWithCampaigns();
    const cookie = api.signIn();
    const bodies = await Promise.all(
      [OTHER_STORE_ID, '88888888-8888-4888-8888-888888888888', 'nao-e-uuid'].map(async (id) => {
        const response = await api.request(`/api/v1/stores/${id}/campaigns`, {
          headers: { cookie },
        });
        return { status: response.status, code: ((await response.json()) as ErrorBody).error.code };
      }),
    );

    expect(bodies).toEqual(Array(3).fill({ status: 404, code: 'NOT_FOUND' }));
  });

  it('sem sessão → 401', async () => {
    const api = apiWithCampaigns();
    const response = await api.request(`/api/v1/stores/${OWN_STORE_ID}/campaigns`);

    expect(response.status).toBe(401);
  });
});

describe('POST /api/v1/stores/:storeId/campaigns (CONTA-08)', () => {
  it('cupom de R$ 10 em todos os dias → 201 com a promoção gravada', async () => {
    const api = apiWithCampaigns();
    const response = await send(api, 'POST', `/stores/${OWN_STORE_ID}/campaigns`, COUPON_INPUT);
    const view = CampaignViewSchema.parse(await response.json());

    expect(response.status).toBe(201);
    expect(view).toMatchObject({ ...COUPON_INPUT, startDate: null, endDate: null });
    expect(api.fakes.campaignStore.campaignsOf(OWN_STORE_ID)).toHaveLength(2);
  });

  it.each([
    ['entrega grátis com valor', { campaignType: 'free_delivery' }, 'discount'],
    ['% no cardápio com R$', { campaignType: 'menu_percentage' }, 'discount'],
    ['fim antes do início', { startDate: '2026-12-10', endDate: '2026-12-01' }, 'endDate'],
    ['sem dias', { weekdays: [] }, 'weekdays'],
    ['campo extra (storeId)', { storeId: OTHER_STORE_ID }, '(body)'],
  ])('%s → 422 apontando o campo, nada gravado', async (_label, change, field) => {
    const api = apiWithCampaigns();
    const response = await send(api, 'POST', `/stores/${OWN_STORE_ID}/campaigns`, {
      ...COUPON_INPUT,
      ...change,
    });
    const body = (await response.json()) as ErrorBody;

    expect(response.status).toBe(422);
    expect(Object.keys(body.error.fields ?? {})).toEqual([field]);
    expect(api.fakes.campaignStore.campaignsOf(OWN_STORE_ID)).toHaveLength(1);
  });

  it(`a ${MAX_OPEN_CAMPAIGNS_PER_STORE + 1}ª promoção aberta → 422 CAMPAIGN_LIMIT_REACHED`, async () => {
    const api = apiWithCampaigns();
    for (let index = 1; index < MAX_OPEN_CAMPAIGNS_PER_STORE; index += 1) {
      api.fakes.campaignStore.seed(OWN_STORE_ID, storedCampaign(crypto.randomUUID()));
    }
    const response = await send(api, 'POST', `/stores/${OWN_STORE_ID}/campaigns`, COUPON_INPUT);

    expect(response.status).toBe(422);
    expect(((await response.json()) as ErrorBody).error.code).toBe('CAMPAIGN_LIMIT_REACHED');
  });

  it('promoções encerradas antes de hoje não contam no teto', async () => {
    const api = apiWithCampaigns();
    for (let index = 0; index < MAX_OPEN_CAMPAIGNS_PER_STORE; index += 1) {
      const ended = storedCampaign(crypto.randomUUID(), { endDate: '2026-12-10' });
      api.fakes.campaignStore.seed(OWN_STORE_ID, ended);
    }
    const response = await send(api, 'POST', `/stores/${OWN_STORE_ID}/campaigns`, COUPON_INPUT);

    expect(response.status).toBe(201);
  });

  it('promoção já encerrada não conta no teto ao ser criada', async () => {
    const api = apiWithCampaigns();
    for (let index = 1; index < MAX_OPEN_CAMPAIGNS_PER_STORE; index += 1) {
      api.fakes.campaignStore.seed(OWN_STORE_ID, storedCampaign(crypto.randomUUID()));
    }
    const ended = { ...COUPON_INPUT, startDate: '2026-11-01', endDate: '2026-11-30' };
    const response = await send(api, 'POST', `/stores/${OWN_STORE_ID}/campaigns`, ended);

    expect(response.status).toBe(201);
  });

  it('loja de outro dono → 404 e nada gravado', async () => {
    const api = apiWithCampaigns();
    const response = await send(api, 'POST', `/stores/${OTHER_STORE_ID}/campaigns`, COUPON_INPUT);

    expect(response.status).toBe(404);
    expect(api.fakes.campaignStore.campaignsOf(OTHER_STORE_ID)).toHaveLength(1);
  });

  it('sem X-CSRF-Token → 403 e nada gravado', async () => {
    const api = apiWithCampaigns();
    const { 'x-csrf-token': _csrf, ...headers } = await mutationHeaders(api.signIn());
    const init = { method: 'POST', headers, body: JSON.stringify(COUPON_INPUT) };
    const response = await api.request(`/api/v1/stores/${OWN_STORE_ID}/campaigns`, init);

    expect(response.status).toBe(403);
    expect(api.fakes.campaignStore.campaignsOf(OWN_STORE_ID)).toHaveLength(1);
  });
});

describe('PATCH /api/v1/stores/:storeId/campaigns/:campaignId', () => {
  it('troca tipo, valor e dias da promoção', async () => {
    const api = apiWithCampaigns();
    const path = campaignPath(OWN_STORE_ID, OWN_CAMPAIGN_ID);
    const response = await send(api, 'PATCH', path, { ...COUPON_INPUT, weekdays: [6, 0] });

    expect(response.status).toBe(200);
    expect(api.fakes.campaignStore.campaignsOf(OWN_STORE_ID)).toEqual([
      storedCampaign(OWN_CAMPAIGN_ID, {
        campaignType: 'coupon',
        discountAmountCents: 1000,
        weekdays: [0, 6],
      }),
    ]);
  });
});

describe('cadeia loja → promoção (CONTA-12, T-01-44)', () => {
  const crossStoreCases = [
    ['PATCH', 'promoção de outra loja pela minha loja', OWN_STORE_ID, OTHER_CAMPAIGN_ID],
    ['PATCH', 'promoção alheia pela loja alheia', OTHER_STORE_ID, OTHER_CAMPAIGN_ID],
    ['PATCH', 'campaignId que não é UUID', OWN_STORE_ID, 'nao-e-uuid'],
    ['POST', 'encerrar promoção de outra loja', OWN_STORE_ID, OTHER_CAMPAIGN_ID],
    ['POST', 'encerrar com campaignId que não é UUID', OWN_STORE_ID, 'nao-e-uuid'],
    ['DELETE', 'remover promoção de outra loja', OWN_STORE_ID, OTHER_CAMPAIGN_ID],
    ['DELETE', 'remover promoção alheia pela loja alheia', OTHER_STORE_ID, OTHER_CAMPAIGN_ID],
    ['DELETE', 'remover com campaignId que não é UUID', OWN_STORE_ID, 'nao-e-uuid'],
  ] as const;

  it.each(crossStoreCases)('%s: %s → 404 sem mudar nada', async (method, _label, store, id) => {
    const api = apiWithCampaigns();
    const suffix = method === 'POST' ? '/end' : '';
    const response = await send(api, method, `${campaignPath(store, id)}${suffix}`, COUPON_INPUT);

    expect(response.status).toBe(404);
    expect(api.fakes.campaignStore.campaignsOf(OTHER_STORE_ID)).toEqual([
      storedCampaign(OTHER_CAMPAIGN_ID),
    ]);
  });
});

describe('DELETE /api/v1/stores/:storeId/campaigns/:campaignId', () => {
  it('apaga a promoção e responde 204', async () => {
    const api = apiWithCampaigns();
    const response = await send(api, 'DELETE', campaignPath(OWN_STORE_ID, OWN_CAMPAIGN_ID));

    expect(response.status).toBe(204);
    expect(api.fakes.campaignStore.campaignsOf(OWN_STORE_ID)).toEqual([]);
  });

  it('sem X-CSRF-Token → 403 e nada apagado', async () => {
    const api = apiWithCampaigns();
    const { 'x-csrf-token': _csrf, ...headers } = await mutationHeaders(api.signIn());
    const path = `/api/v1${campaignPath(OWN_STORE_ID, OWN_CAMPAIGN_ID)}`;
    const response = await api.request(path, { method: 'DELETE', headers, body: '{}' });

    expect(response.status).toBe(403);
    expect(api.fakes.campaignStore.campaignsOf(OWN_STORE_ID)).toHaveLength(1);
  });
});
