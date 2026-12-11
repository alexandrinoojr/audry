import type { MiddlewareHandler } from 'hono';
import { ForbiddenError } from '../errors';
import type { AppEnv } from './app-env';

export const WEB_CLIENT_HEADER = 'x-audry-client';
const WEB_CLIENT_VALUE = 'web';

/**
 * Rotas antes do login: exige `X-Audry-Client: web`. Header próprio força preflight num pedido
 * vindo de outro site, e a API não responde CORS, então o navegador nunca envia o POST.
 * Sem o header → 403 CLIENT_HEADER_MISSING.
 * Exemplo: routes.post('/email-code', requireOrigin, requireWebClient, requireJson, ...)
 */
export const requireWebClient: MiddlewareHandler<AppEnv> = async (c, next) => {
  const value = c.req.header(WEB_CLIENT_HEADER);
  if (value !== WEB_CLIENT_VALUE) {
    throw new ForbiddenError(
      `${WEB_CLIENT_HEADER} "${value ?? '(missing)'}" refused; expected "${WEB_CLIENT_VALUE}"`,
      'CLIENT_HEADER_MISSING',
    );
  }
  await next();
};
