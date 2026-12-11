import { IfoodReferencePlansSchema } from '@audry/contracts/ifood-plan';
import { Hono } from 'hono';
import type { AppEnv } from '../../../shared/http/app-env';
import { requireSession } from '../../../shared/http/require-session';
import { IFOOD_REFERENCE_PLANS } from '../domain/ifood-reference-plans';

/**
 * `GET /api/v1/reference/ifood-plans` (sessão): comissão de referência de cada plano do iFood,
 * para o app pré-preencher o passo 2 (D-06). Os números moram só aqui, no back-end.
 * Exemplo: app.route('/api/v1', createReferenceRoutes())
 */
export function createReferenceRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.get('/reference/ifood-plans', requireSession, (c) =>
    c.json(IfoodReferencePlansSchema.parse({ plans: IFOOD_REFERENCE_PLANS }), 200),
  );
  return routes;
}
