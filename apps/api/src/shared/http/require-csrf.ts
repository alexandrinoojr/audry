import type { MiddlewareHandler } from 'hono';
import { ForbiddenError } from '../errors';
import { verifyCsrfToken } from '../security/csrf-token';
import type { AppEnv } from './app-env';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
export const CSRF_HEADER = 'x-csrf-token';

/**
 * Fora de GET/HEAD/OPTIONS, exige `X-CSRF-Token` válido para o session_id da sessão (HMAC
 * verificado em tempo constante). Ausente, malformado ou de outra sessão → 403 CSRF_INVALID.
 * Roda depois de requireSession (precisa de `c.var.session`).
 * Exemplo: routes.post('/x', requireOrigin, requireJson, requireSession, requireCsrf, handler)
 */
export const requireCsrf: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (SAFE_METHODS.has(c.req.method)) return next();
  const token = c.req.header(CSRF_HEADER) ?? '';
  const { sessionId } = c.var.session;
  if (!(await verifyCsrfToken(sessionId, token, c.var.config.CSRF_SIGNING_KEY))) {
    const state = token === '' ? 'missing' : 'invalid';
    throw new ForbiddenError(
      `${CSRF_HEADER} ${state} for session ${sessionId}; expected HMAC of this session`,
      'CSRF_INVALID',
    );
  }
  await next();
};
