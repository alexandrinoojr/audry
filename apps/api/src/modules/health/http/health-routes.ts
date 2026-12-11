import { Hono } from 'hono';
import type { AppEnv } from '../../../shared/http/app-env';

/**
 * Rotas de saúde. Respondem só `{ status: 'ok' }`: sem versão nem detalhe de infraestrutura.
 * Exemplo: app.route('/api/v1', createHealthRoutes())
 */
export function createHealthRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.get('/health', (c) => c.json({ status: 'ok' as const }, 200));
  return routes;
}
