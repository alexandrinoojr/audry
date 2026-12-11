import type { MiddlewareHandler } from 'hono';
import { ForbiddenError } from '../errors';
import type { AppEnv } from './app-env';

/**
 * Exige `Origin` presente e IGUAL a um item de `ALLOWED_ORIGINS` (comparação exata, sem prefixo
 * nem curinga). Ausente ou diferente → 403 ORIGIN_NOT_ALLOWED (fail closed, Pattern 4).
 * Exemplo: routes.post('/email-code', requireOrigin, ...)
 */
export const requireOrigin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const origin = c.req.header('origin');
  if (origin === undefined || !c.var.config.allowedOrigins.includes(origin)) {
    throw new ForbiddenError(
      `origin "${origin ?? '(missing)'}" not in ALLOWED_ORIGINS; expected an exact allowlisted origin`,
      'ORIGIN_NOT_ALLOWED',
    );
  }
  await next();
};
