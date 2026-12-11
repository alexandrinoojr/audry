import {
  EMAIL_CODE_SENT_MESSAGE,
  EmailCodeRequestSchema,
  EmailCodeVerifySchema,
  MagicLinkConfirmSchema,
} from '@audry/contracts/auth';
import { type Context, Hono } from 'hono';
import { UnauthorizedError } from '../../../shared/errors';
import type { AppEnv } from '../../../shared/http/app-env';
import { parseJsonBody } from '../../../shared/http/parse-json-body';
import { protectedMutation } from '../../../shared/http/protected-mutation';
import { enforceRateLimits, limitBy } from '../../../shared/http/rate-limit';
import { requireJson } from '../../../shared/http/require-json';
import { requireOrigin } from '../../../shared/http/require-origin';
import { requireWebClient } from '../../../shared/http/require-web-client';
import type { Logger } from '../../../shared/logger';
import { confirmMagicLink } from '../application/confirm-magic-link';
import { logoutSession } from '../application/logout-session';
import { refreshSession } from '../application/refresh-session';
import { requestEmailCode } from '../application/request-email-code';
import { verifyEmailCode } from '../application/verify-email-code';
import {
  clearSessionCookies,
  readRefreshCookie,
  writeSessionCookies,
} from '../domain/session-cookies';
import {
  CODE_ATTEMPT_RULES,
  EMAIL_CODE_RULES,
  MAGIC_LINK_CONFIRM_RULES,
  REFRESH_RULES,
} from './auth-rate-limits';

export type AuthRoutesDeps = {
  readonly logger: Logger;
};

/**
 * Rotas `/api/v1/auth`. Antes do login: Origin exato + `X-Audry-Client: web` + JSON (Pattern 4);
 * o refresh tem corpo vazio, então não exige JSON. Logout é mutação com sessão (protectedMutation).
 * Limites (AUTH_RATE_LIMITS) no Durable Object: por IP no middleware `limitBy`; por e-mail no
 * handler, depois de validar o corpo (a chave usa o e-mail já validado, nunca o corpo cru).
 * Exemplo: app.route('/api/v1/auth', createAuthRoutes({ logger }))
 */
export function createAuthRoutes(deps: AuthRoutesDeps): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.post('/email-code', requireOrigin, requireWebClient, requireJson, (c) =>
    handleEmailCodeRequest(c, deps),
  );
  routes.post('/email-code/verify', requireOrigin, requireWebClient, requireJson, (c) =>
    handleEmailCodeVerify(c),
  );
  routes.post(
    '/magic-link/confirm',
    requireOrigin,
    requireWebClient,
    requireJson,
    limitBy(MAGIC_LINK_CONFIRM_RULES),
    handleMagicLinkConfirm,
  );
  routes.post('/refresh', requireOrigin, requireWebClient, limitBy(REFRESH_RULES), (c) =>
    handleRefresh(c, deps),
  );
  routes.post('/logout', ...protectedMutation, (c) => handleLogout(c, deps));
  return routes;
}

// Sempre 202 e a mesma mensagem: o envio roda depois da resposta (tempo uniforme, sem enumeração).
// O 429 do limite também não revela conta: o contador é do texto digitado, exista a conta ou não.
async function handleEmailCodeRequest(c: Context<AppEnv>, deps: AuthRoutesDeps): Promise<Response> {
  const { email } = await parseJsonBody(c, EmailCodeRequestSchema);
  await enforceRateLimits(c, EMAIL_CODE_RULES, { email });
  requestEmailCode(email, {
    authGateway: c.var.services.authGateway,
    logger: deps.logger,
    traceId: c.var.traceId,
    runAfterResponse: (task) => c.executionCtx.waitUntil(task),
  });
  return c.json({ message: EMAIL_CODE_SENT_MESSAGE }, 202);
}

// Sucesso: tokens só nos cookies HttpOnly e 204 sem corpo.
async function handleEmailCodeVerify(c: Context<AppEnv>): Promise<Response> {
  const input = await parseJsonBody(c, EmailCodeVerifySchema);
  await enforceRateLimits(c, CODE_ATTEMPT_RULES, { email: input.email });
  writeSessionCookies(c, await verifyEmailCode(input, c.var.services.authGateway));
  return c.body(null, 204);
}

// Link mágico só por POST do token_hash (toque no botão de /entrar/confirmar), nunca por GET.
async function handleMagicLinkConfirm(c: Context<AppEnv>): Promise<Response> {
  const { tokenHash } = await parseJsonBody(c, MagicLinkConfirmSchema);
  writeSessionCookies(c, await confirmMagicLink(tokenHash, c.var.services.authGateway));
  return c.body(null, 204);
}

// O cookie de refresh só viaja para esta rota (Path restrito). Sessão caída → apaga os dois
// cookies e 401 SESSION_EXPIRED; o cliente então volta para /entrar.
async function handleRefresh(c: Context<AppEnv>, deps: AuthRoutesDeps): Promise<Response> {
  const refreshToken = readRefreshCookie(c);
  if (refreshToken === undefined) {
    throw new UnauthorizedError('UNAUTHENTICATED', 'no __Secure-audry-rt cookie; expected one');
  }
  const { authGateway } = c.var.services;
  const outcome = await refreshSession(refreshToken, { authGateway, ...logContext(c, deps) });
  if (outcome.status === 'ended') {
    clearSessionCookies(c);
    throw new UnauthorizedError('SESSION_EXPIRED', `refresh refused (${outcome.reason})`);
  }
  writeSessionCookies(c, outcome.tokens);
  return c.body(null, 204);
}

// Cookies apagados em qualquer resultado do GoTrue (skill seguranca §2.4.6).
async function handleLogout(c: Context<AppEnv>, deps: AuthRoutesDeps): Promise<Response> {
  const { authGateway } = c.var.services;
  await logoutSession(c.var.session.accessToken, { authGateway, ...logContext(c, deps) });
  clearSessionCookies(c);
  return c.body(null, 204);
}

function logContext(c: Context<AppEnv>, deps: AuthRoutesDeps): { logger: Logger; traceId: string } {
  return { logger: deps.logger, traceId: c.var.traceId };
}
