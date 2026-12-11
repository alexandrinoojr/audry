import { type Context, Hono } from 'hono';
import type { AppEnv } from '../../../shared/http/app-env';
import { protectedMutation } from '../../../shared/http/protected-mutation';
import { completeOnboarding } from '../application/complete-onboarding';
import { readStoreIdParam } from './store-id-param';

/**
 * `POST /api/v1/stores/:storeId/onboarding/complete` (passo 3: "Concluir cadastro", "Não ativei
 * nenhuma promoção" e "Faço depois"): `protectedMutation`, sem corpo útil (o app manda `{}`),
 * 204. Depois disso o `nextStep` do `/me` vira `home`. Loja alheia, inexistente ou id fora do
 * formato → o mesmo 404 (CONTA-12).
 * Exemplo: app.route('/api/v1', createOnboardingCompletionRoutes())
 */
export function createOnboardingCompletionRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.post('/stores/:storeId/onboarding/complete', ...protectedMutation, (c) =>
    handleCompleteOnboarding(c),
  );
  return routes;
}

async function handleCompleteOnboarding(c: Context<AppEnv>): Promise<Response> {
  const storeId = readStoreIdParam(c);
  await completeOnboarding(c.var.services.onboardingCompleter, {
    userId: c.var.session.userId,
    storeId,
  });
  return c.body(null, 204);
}
