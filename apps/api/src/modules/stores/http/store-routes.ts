import { StoreSummarySchema } from '@audry/contracts/store';
import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { NotFoundError } from '../../../shared/errors';
import type { AppEnv } from '../../../shared/http/app-env';
import { requireSession } from '../../../shared/http/require-session';

const StoreIdSchema = z.uuid();

/**
 * `GET /api/v1/stores/:storeId`: resumo da loja do usuário da sessão. Id fora do formato, loja
 * inexistente e loja de outro dono respondem o MESMO 404 NOT_FOUND (anti-IDOR, CONTA-12): quem
 * tenta adivinhar ids não descobre se a loja existe.
 * Exemplo: app.route('/api/v1', createStoreRoutes())
 */
export function createStoreRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.get('/stores/:storeId', requireSession, (c) => handleReadStore(c));
  return routes;
}

async function handleReadStore(c: Context<AppEnv>): Promise<Response> {
  const storeId = c.req.param('storeId') ?? '';
  if (!StoreIdSchema.safeParse(storeId).success) throw storeNotFound(storeId);
  const store = await c.var.services.storeReader.readSummary(c.var.session.userId, storeId);
  if (store === null) throw storeNotFound(storeId);
  return c.json(StoreSummarySchema.parse(store), 200);
}

function storeNotFound(storeId: string): NotFoundError {
  return new NotFoundError(
    `store "${storeId}" not visible to this session; expected a member store UUID`,
  );
}
