import { StoreProfileInputSchema } from '@audry/contracts/onboarding';
import { type Context, Hono } from 'hono';
import type { AppEnv } from '../../../shared/http/app-env';
import { parseJsonBody } from '../../../shared/http/parse-json-body';
import { protectedMutation } from '../../../shared/http/protected-mutation';
import { updateStoreProfile } from '../application/update-store-profile';
import { readStoreIdParam } from './store-id-param';

/**
 * `PATCH /api/v1/stores/:storeId/settings` (Minha loja, "Dados da loja", e passo 1 com a loja já
 * criada): `protectedMutation` (Origin, JSON, sessão, CSRF), corpo inteiro pelo mesmo
 * `StoreProfileInputSchema` do passo 1 (422 com `fields`), 204. Id fora do formato, loja
 * inexistente e loja de outro dono → o mesmo 404 (CONTA-12).
 * Exemplo: app.route('/api/v1', createStoreSettingsRoutes())
 */
export function createStoreSettingsRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.patch('/stores/:storeId/settings', ...protectedMutation, (c) =>
    handleUpdateStoreProfile(c),
  );
  return routes;
}

async function handleUpdateStoreProfile(c: Context<AppEnv>): Promise<Response> {
  const storeId = readStoreIdParam(c);
  const input = await parseJsonBody(c, StoreProfileInputSchema);
  await updateStoreProfile(c.var.services.storeProfileUpdater, {
    userId: c.var.session.userId,
    storeId,
    input,
  });
  return c.body(null, 204);
}
