import type { MiddlewareHandler } from 'hono';
import { Hono } from 'hono';
import { createHealthRoutes } from './modules/health/http/health-routes';
import type { ConfigLoader } from './shared/config';
import type { AppEnv } from './shared/http/app-env';
import { buildErrorBody, createErrorHandler, readTraceId } from './shared/http/error-handler';
import { assignTraceId } from './shared/http/request-context';
import { applyApiSecurityHeaders } from './shared/http/security-headers';
import type { Logger } from './shared/logger';

/** Dependências do app, injetadas por parâmetro (nada global). */
export type AppDeps = {
  readonly configLoader: ConfigLoader;
  readonly logger: Logger;
  /** Só para testes: registra rotas extras (ex.: uma que lança erro). O app real não usa. */
  readonly extraRoutes?: (app: Hono<AppEnv>) => void;
};

/** Falha fechada (FUND-04): sem config válida, nenhuma rota roda, nem a /health. */
function requireValidConfig(deps: AppDeps): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const result = deps.configLoader.load(c.env);
    if (!result.ok) {
      const traceId = readTraceId(c);
      deps.logger.error('config_invalid', { traceId, invalidKeys: result.invalidKeys });
      return c.json(buildErrorBody('CONFIG_INVALID', traceId), 500);
    }
    c.set('config', result.config);
    await next();
  };
}

/**
 * Monta a API: headers → traceId → config → rotas /api/v1, com erro e 404 no mesmo envelope.
 * Exemplo: createApp({ configLoader: createConfigLoader(), logger }).request('/api/v1/health', {}, env)
 */
export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('/api/*', applyApiSecurityHeaders, assignTraceId, requireValidConfig(deps));
  app.route('/api/v1', createHealthRoutes());
  deps.extraRoutes?.(app);
  app.notFound((c) => c.json(buildErrorBody('NOT_FOUND', readTraceId(c)), 404));
  app.onError(createErrorHandler(deps.logger));
  return app;
}
