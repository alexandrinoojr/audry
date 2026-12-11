import type { Context } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../../../shared/http/app-env';
import { campaignNotFound, storeNotFound } from '../application/store-not-found';

const RouteIdSchema = z.uuid();

/**
 * Lê `:storeId` da rota. Fora do formato UUID → o mesmo 404 da loja alheia, antes de qualquer I/O.
 * Exemplo: const storeId = readStoreIdParam(c);
 */
export function readStoreIdParam(c: Context<AppEnv>): string {
  const storeId = c.req.param('storeId') ?? '';
  if (!RouteIdSchema.safeParse(storeId).success) throw storeNotFound(storeId);
  return storeId;
}

/**
 * Lê `:campaignId` da rota (depois do `:storeId`). Fora do formato UUID → o mesmo 404 da promoção
 * de outra loja, antes de qualquer I/O.
 * Exemplo: const campaignId = readCampaignIdParam(c, storeId);
 */
export function readCampaignIdParam(c: Context<AppEnv>, storeId: string): string {
  const campaignId = c.req.param('campaignId') ?? '';
  if (!RouteIdSchema.safeParse(campaignId).success) throw campaignNotFound(storeId, campaignId);
  return campaignId;
}
