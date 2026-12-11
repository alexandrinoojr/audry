import { type Context, Hono } from 'hono';
import type { Clock } from '../../../shared/clock';
import type { AppEnv } from '../../../shared/http/app-env';
import type { Logger } from '../../../shared/logger';
import { completeGoogleLogin, type OAuthCallbackQuery } from '../application/complete-google-login';
import { startGoogleLogin } from '../application/start-google-login';
import {
  clearFlowCookie,
  type FlowCookieScope,
  readFlowCookie,
  writeFlowCookie,
} from '../domain/flow-cookie';
import { writeSessionCookies } from '../domain/session-cookies';

export type OAuthRoutesDeps = {
  readonly logger: Logger;
  readonly clock: Clock;
};

const LOGIN_PAGE_PATH = '/entrar';

/**
 * Login com Google por PKCE, feito no Worker (Pattern 1 da RESEARCH). São GETs de navegação:
 * não usam o CSRF de header; o verifier preso ao cookie `__Host-audry-flow` do navegador que
 * começou o fluxo é a proteção contra login CSRF (T-01-25).
 * Exemplo: app.route('/api/v1/auth', createOAuthRoutes({ logger, clock }))
 */
export function createOAuthRoutes(deps: OAuthRoutesDeps): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.get('/google/start', (c) => handleGoogleStart(c, deps));
  routes.get('/callback', (c) => handleOAuthCallback(c, deps));
  return routes;
}

function flowScope(c: Context<AppEnv>, deps: OAuthRoutesDeps): FlowCookieScope {
  return { signingKey: c.var.config.COOKIE_SIGNING_KEY, nowMs: deps.clock.nowMs() };
}

// O redirect_to sai do APP_ORIGIN da config; o Host da requisição nunca é usado.
async function handleGoogleStart(c: Context<AppEnv>, deps: OAuthRoutesDeps): Promise<Response> {
  const { config } = c.var;
  const urlConfig = { supabaseUrl: config.SUPABASE_URL, appOrigin: config.APP_ORIGIN };
  const { authorizeUrl, flow } = await startGoogleLogin(c.req.query('next'), urlConfig);
  await writeFlowCookie(c, flow, flowScope(c, deps));
  return c.redirect(authorizeUrl, 302);
}

function readCallbackQuery(c: Context<AppEnv>): OAuthCallbackQuery {
  return { code: c.req.query('code'), error: c.req.query('error') };
}

// O cookie de fluxo é apagado em qualquer resultado. Falha → /entrar?erro=CODIGO, sem detalhe.
async function handleOAuthCallback(c: Context<AppEnv>, deps: OAuthRoutesDeps): Promise<Response> {
  const flow = await readFlowCookie(c, flowScope(c, deps));
  clearFlowCookie(c);
  const outcome = await completeGoogleLogin(readCallbackQuery(c), flow, c.var.services.authGateway);
  if (outcome.status === 'failed') {
    deps.logger.warn('oauth_callback_failed', { traceId: c.var.traceId, code: outcome.logCode });
    return c.redirect(`${LOGIN_PAGE_PATH}?erro=${outcome.reason}`, 302);
  }
  writeSessionCookies(c, outcome.tokens);
  return c.redirect(outcome.next, 302);
}
