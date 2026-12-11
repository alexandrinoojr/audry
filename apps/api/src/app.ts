import type { MiddlewareHandler } from 'hono';
import { Hono } from 'hono';
import { createHealthRoutes } from './modules/health/http/health-routes';
import type { ConfigLoader } from './shared/config';
import type { AppEnv } from './shared/http/app-env';
import { assignTraceId } from './shared/http/request-context';
import { applyApiSecurityHeaders } from './shared/http/security-headers';

/** Dependências do app, injetadas por parâmetro (nada global). */
export type AppDeps = {
  readonly configLoader: ConfigLoader;
};

/** Falha fechada (FUND-04): sem config válida, nenhuma rota roda, nem a /health. */
function requireValidConfig(deps: AppDeps): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const result = deps.configLoader.load(c.env);
    if (!result.ok) {
      return c.json({ error: { code: 'CONFIG_INVALID', traceId: c.var.traceId } }, 500);
    }
    c.set('config', result.config);
    await next();
  };
}

/**
 * Monta a API: headers → traceId → config → rotas /api/v1.
 * Exemplo: createApp({ configLoader: createConfigLoader() }).request('/api/v1/health', {}, env)
 */
export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('/api/*', applyApiSecurityHeaders, assignTraceId, requireValidConfig(deps));
  app.route('/api/v1', createHealthRoutes());
  app.notFound((c) => c.json({ error: { code: 'NOT_FOUND', traceId: c.var.traceId } }, 404));
  return app;
}
