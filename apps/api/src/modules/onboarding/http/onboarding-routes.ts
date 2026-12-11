import { OnboardingCreatedSchema, StoreProfileInputSchema } from '@audry/contracts/onboarding';
import { type Context, Hono } from 'hono';
import type { AppEnv } from '../../../shared/http/app-env';
import { parseJsonBody } from '../../../shared/http/parse-json-body';
import { protectedMutation } from '../../../shared/http/protected-mutation';
import { createStoreForSession } from '../application/create-store';

/**
 * `POST /api/v1/onboarding` (passo 1 do cadastro): Origin + JSON + sessão + CSRF
 * (`protectedMutation`), corpo pelo `StoreProfileInputSchema` (422 VALIDATION_FAILED com
 * `fields`), 201 `{ store: { id, name } }`; segunda loja → 409 STORE_ALREADY_EXISTS.
 * Exemplo: app.route('/api/v1', createOnboardingRoutes())
 */
export function createOnboardingRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.post('/onboarding', ...protectedMutation, (c) => handleCreateStore(c));
  return routes;
}

async function handleCreateStore(c: Context<AppEnv>): Promise<Response> {
  const input = await parseJsonBody(c, StoreProfileInputSchema);
  const store = await createStoreForSession(c.var.services.storeCreator, c.var.session, input);
  return c.json(OnboardingCreatedSchema.parse({ store }), 201);
}
