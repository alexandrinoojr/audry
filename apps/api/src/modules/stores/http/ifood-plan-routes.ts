import { IfoodPlanInputSchema, IfoodPlanViewSchema } from '@audry/contracts/ifood-plan';
import { type Context, Hono } from 'hono';
import type { Clock } from '../../../shared/clock';
import type { AppEnv } from '../../../shared/http/app-env';
import { parseJsonBody } from '../../../shared/http/parse-json-body';
import { protectedMutation } from '../../../shared/http/protected-mutation';
import { todayInSaoPaulo } from '../../../shared/time/sao-paulo-date';
import { saveIfoodPlan } from '../application/save-ifood-plan';
import { readStoreIdParam } from './store-id-param';

/**
 * `PUT /api/v1/stores/:storeId/ifood-plan` (passo 2 e Minha loja): `protectedMutation` (Origin,
 * JSON, sessão, CSRF), corpo pelo `IfoodPlanInputSchema` (422 com `fields`), 200 com o plano
 * vigente hoje. Id fora do formato, loja inexistente e alheia → o mesmo 404 (CONTA-12).
 * Exemplo: app.route('/api/v1', createIfoodPlanRoutes({ clock }))
 */
export function createIfoodPlanRoutes(deps: { readonly clock: Clock }): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.put('/stores/:storeId/ifood-plan', ...protectedMutation, (c) =>
    handleSaveIfoodPlan(c, deps.clock),
  );
  return routes;
}

async function handleSaveIfoodPlan(c: Context<AppEnv>, clock: Clock): Promise<Response> {
  const storeId = readStoreIdParam(c);
  const input = await parseJsonBody(c, IfoodPlanInputSchema);
  const plan = await saveIfoodPlan(c.var.services.ifoodPlanStore, {
    userId: c.var.session.userId,
    storeId,
    input,
    today: todayInSaoPaulo(clock),
  });
  return c.json(IfoodPlanViewSchema.parse(plan), 200);
}
