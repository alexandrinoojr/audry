import type { MiddlewareHandler } from 'hono';
import { Hono } from 'hono';
import { createAuthRoutes } from './modules/auth/http/auth-routes';
import { createOAuthRoutes } from './modules/auth/http/oauth-routes';
import { createHealthRoutes } from './modules/health/http/health-routes';
import { createMeRoutes } from './modules/me/http/me-routes';
import { createOnboardingRoutes } from './modules/onboarding/http/onboarding-routes';
import { createCampaignRoutes } from './modules/stores/http/campaign-routes';
import { createIfoodPlanRoutes } from './modules/stores/http/ifood-plan-routes';
import { createOnboardingCompletionRoutes } from './modules/stores/http/onboarding-completion-routes';
import { createReferenceRoutes } from './modules/stores/http/reference-routes';
import { createStoreRoutes } from './modules/stores/http/store-routes';
import { createStoreSettingsRoutes } from './modules/stores/http/store-settings-routes';
import type { Clock } from './shared/clock';
import type { ConfigLoader } from './shared/config';
import type { AppEnv } from './shared/http/app-env';
import { buildErrorBody, createErrorHandler, readTraceId } from './shared/http/error-handler';
import { assignTraceId } from './shared/http/request-context';
import type { RequestServicesFactory } from './shared/http/request-services';
import { applyApiSecurityHeaders } from './shared/http/security-headers';
import type { Logger } from './shared/logger';

/** Dependências do app, injetadas por parâmetro (nada global). */
export type AppDeps = {
  readonly configLoader: ConfigLoader;
  readonly logger: Logger;
  /** Hora atual (cookie de fluxo do OAuth, "hoje" do plano e das promoções). Testes: FakeClock. */
  readonly clock: Clock;
  /** Monta os serviços de cada requisição (gateway, verificador, banco). Testes: buildTestDeps. */
  readonly createRequestServices: RequestServicesFactory;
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
 * Disponibiliza `c.var.services` e, depois da resposta, fecha o que a requisição abriu (conexão
 * do banco) no `waitUntil`. Os serviços são preguiçosos: /health não abre conexão.
 */
function provideRequestServices(deps: AppDeps): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const services = deps.createRequestServices({ env: c.env, config: c.var.config });
    c.set('services', services);
    try {
      await next();
    } finally {
      const closing = services.release();
      if (closing !== null) c.executionCtx.waitUntil(closing);
    }
  };
}

/**
 * Monta a API: headers → traceId → config → serviços → rotas /api/v1, com erro e 404 no mesmo
 * envelope. Exemplo: createApp(buildTestDeps()).request('/api/v1/health', {}, env)
 */
export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('/api/*', applyApiSecurityHeaders, assignTraceId, requireValidConfig(deps));
  app.use('/api/*', provideRequestServices(deps));
  app.route('/api/v1', createHealthRoutes());
  app.route('/api/v1/auth', createAuthRoutes({ logger: deps.logger }));
  app.route('/api/v1/auth', createOAuthRoutes({ logger: deps.logger, clock: deps.clock }));
  app.route('/api/v1', createMeRoutes());
  app.route('/api/v1', createOnboardingRoutes());
  app.route('/api/v1', createStoreRoutes());
  app.route('/api/v1', createIfoodPlanRoutes({ clock: deps.clock }));
  app.route('/api/v1', createReferenceRoutes());
  app.route('/api/v1', createCampaignRoutes({ clock: deps.clock }));
  app.route('/api/v1', createOnboardingCompletionRoutes());
  app.route('/api/v1', createStoreSettingsRoutes());
  deps.extraRoutes?.(app);
  app.notFound((c) => c.json(buildErrorBody('NOT_FOUND', readTraceId(c)), 404));
  app.onError(createErrorHandler(deps.logger));
  return app;
}
