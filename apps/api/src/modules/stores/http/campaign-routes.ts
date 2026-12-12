import {
  CampaignInputSchema,
  CampaignListSchema,
  CampaignViewSchema,
} from '@audry/contracts/campaign';
import { type Context, Hono } from 'hono';
import type { Clock } from '../../../shared/clock';
import type { AppEnv } from '../../../shared/http/app-env';
import { parseJsonBody } from '../../../shared/http/parse-json-body';
import { protectedMutation } from '../../../shared/http/protected-mutation';
import { requireSession } from '../../../shared/http/require-session';
import { todayInSaoPaulo } from '../../../shared/time/sao-paulo-date';
import { type CampaignItemRequest, endCampaignToday } from '../application/end-campaign';
import { listStoreCampaigns } from '../application/list-campaigns';
import { removeCampaign } from '../application/remove-campaign';
import {
  createCampaign,
  type SaveCampaignRequest,
  updateCampaign,
} from '../application/save-campaign';
import { readCampaignIdParam, readStoreIdParam } from './store-id-param';

const CAMPAIGN_PATH = '/stores/:storeId/campaigns/:campaignId';

/**
 * Promoções da loja (passo 3 e Minha loja, CONTA-08): `GET /stores/:storeId/campaigns` (sessão),
 * `POST /stores/:storeId/campaigns` (201), `PATCH .../:campaignId` (200), `POST .../:campaignId/end`
 * (200, fim = hoje) e `DELETE .../:campaignId` (204), as mutações atrás do `protectedMutation`. Ids fora do formato, inexistentes, de outra loja ou
 * de loja alheia → o mesmo 404 (cadeia loja → promoção, CONTA-12).
 * Exemplo: app.route('/api/v1', createCampaignRoutes({ clock }))
 */
export function createCampaignRoutes(deps: { readonly clock: Clock }): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.get('/stores/:storeId/campaigns', requireSession, (c) => handleListCampaigns(c));
  routes.post('/stores/:storeId/campaigns', ...protectedMutation, (c) =>
    handleCreateCampaign(c, deps.clock),
  );
  routes.patch(CAMPAIGN_PATH, ...protectedMutation, (c) => handleUpdateCampaign(c, deps.clock));
  routes.post(`${CAMPAIGN_PATH}/end`, ...protectedMutation, (c) =>
    handleEndCampaign(c, deps.clock),
  );
  routes.delete(CAMPAIGN_PATH, ...protectedMutation, (c) => handleRemoveCampaign(c));
  return routes;
}

async function handleListCampaigns(c: Context<AppEnv>): Promise<Response> {
  const storeId = readStoreIdParam(c);
  const campaigns = await listStoreCampaigns(c.var.services.campaignStore, {
    userId: c.var.session.userId,
    storeId,
  });
  return c.json(CampaignListSchema.parse({ campaigns }), 200);
}

async function handleCreateCampaign(c: Context<AppEnv>, clock: Clock): Promise<Response> {
  const storeId = readStoreIdParam(c);
  const request = await saveRequest(c, clock, storeId, crypto.randomUUID());
  const campaign = await createCampaign(c.var.services.campaignStore, request);
  return c.json(CampaignViewSchema.parse(campaign), 201);
}

async function handleUpdateCampaign(c: Context<AppEnv>, clock: Clock): Promise<Response> {
  const storeId = readStoreIdParam(c);
  const campaignId = readCampaignIdParam(c, storeId);
  const request = await saveRequest(c, clock, storeId, campaignId);
  const campaign = await updateCampaign(c.var.services.campaignStore, request);
  return c.json(CampaignViewSchema.parse(campaign), 200);
}

async function saveRequest(
  c: Context<AppEnv>,
  clock: Clock,
  storeId: string,
  campaignId: string,
): Promise<SaveCampaignRequest> {
  const input = await parseJsonBody(c, CampaignInputSchema);
  const today = todayInSaoPaulo(clock);
  return { userId: c.var.session.userId, storeId, campaignId, input, today };
}

async function handleEndCampaign(c: Context<AppEnv>, clock: Clock): Promise<Response> {
  const request = { ...readItemRequest(c), today: todayInSaoPaulo(clock) };
  const campaign = await endCampaignToday(c.var.services.campaignStore, request);
  return c.json(CampaignViewSchema.parse(campaign), 200);
}

async function handleRemoveCampaign(c: Context<AppEnv>): Promise<Response> {
  await removeCampaign(c.var.services.campaignStore, readItemRequest(c));
  return c.body(null, 204);
}

function readItemRequest(c: Context<AppEnv>): CampaignItemRequest {
  const storeId = readStoreIdParam(c);
  const campaignId = readCampaignIdParam(c, storeId);
  return { userId: c.var.session.userId, storeId, campaignId };
}
