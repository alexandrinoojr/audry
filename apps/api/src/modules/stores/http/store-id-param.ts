import type { Context } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../../../shared/http/app-env';
import { storeNotFound } from '../application/store-not-found';

const StoreIdSchema = z.uuid();

/**
 * Lê `:storeId` da rota. Fora do formato UUID → o mesmo 404 da loja alheia, antes de qualquer I/O.
 * Exemplo: const storeId = readStoreIdParam(c);
 */
export function readStoreIdParam(c: Context<AppEnv>): string {
  const storeId = c.req.param('storeId') ?? '';
  if (!StoreIdSchema.safeParse(storeId).success) throw storeNotFound(storeId);
  return storeId;
}
