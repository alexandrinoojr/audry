import { CampaignViewSchema } from '@audry/contracts/campaign';
import { describe, expect, it } from 'vitest';
import type { StoredCampaign } from '../src/modules/stores/application/campaign-store';
import { mutationHeaders, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

// FakeClock começa em 2026-12-11 12:00 UTC: hoje em São Paulo é 2026-12-11.
const TODAY = '2026-12-11';
const STORE_ID = '33333333-3333-4333-8333-333333333333';
const CAMPAIGN_ID = '44444444-4444-4444-8444-444444444444';

type ErrorBody = { error: { code: string } };

function apiWithCampaign(overrides: Partial<StoredCampaign> = {}): TestApi {
  const api = new TestApi();
  api.fakes.campaignStore.addStore(OWNER_IDENTITY.userId, STORE_ID);
  api.fakes.campaignStore.seed(STORE_ID, {
    id: CAMPAIGN_ID,
    campaignType: 'coupon',
    discountAmountCents: 1000,
    discountRate: null,
    startDate: null,
    endDate: null,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    ...overrides,
  });
  return api;
}

async function endCampaign(api: TestApi): Promise<Response> {
  const headers = await mutationHeaders(api.signIn());
  const path = `/api/v1/stores/${STORE_ID}/campaigns/${CAMPAIGN_ID}/end`;
  return api.request(path, { method: 'POST', headers, body: '{}' });
}

function storedEndDate(api: TestApi): string | null | undefined {
  return api.fakes.campaignStore.campaignsOf(STORE_ID)[0]?.endDate;
}

describe('POST .../campaigns/:campaignId/end (decisão 8 do dono)', () => {
  it('sem fim: grava o fim com hoje em São Paulo e devolve a promoção', async () => {
    const api = apiWithCampaign();
    const response = await endCampaign(api);

    expect(response.status).toBe(200);
    expect(CampaignViewSchema.parse(await response.json()).endDate).toBe(TODAY);
    expect(storedEndDate(api)).toBe(TODAY);
  });

  it('com fim no futuro: antecipa o fim para hoje', async () => {
    const api = apiWithCampaign({ startDate: '2026-12-01', endDate: '2026-12-31' });
    await endCampaign(api);

    expect(storedEndDate(api)).toBe(TODAY);
  });

  it('já encerrada antes de hoje: 200 sem mudar a data', async () => {
    const api = apiWithCampaign({ endDate: '2026-12-05' });
    const response = await endCampaign(api);

    expect(response.status).toBe(200);
    expect(CampaignViewSchema.parse(await response.json()).endDate).toBe('2026-12-05');
    expect(storedEndDate(api)).toBe('2026-12-05');
  });

  it('com início no futuro: 422 CAMPAIGN_NOT_STARTED, nada muda', async () => {
    const api = apiWithCampaign({ startDate: '2026-12-20' });
    const response = await endCampaign(api);

    expect(response.status).toBe(422);
    expect(((await response.json()) as ErrorBody).error.code).toBe('CAMPAIGN_NOT_STARTED');
    expect(storedEndDate(api)).toBeNull();
  });

  it('começa hoje: encerra hoje (fim = início é aceito)', async () => {
    const api = apiWithCampaign({ startDate: TODAY });
    const response = await endCampaign(api);

    expect(response.status).toBe(200);
    expect(storedEndDate(api)).toBe(TODAY);
  });
});
