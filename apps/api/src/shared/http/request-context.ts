import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from './app-env';

/**
 * Define `c.var.traceId`: o `cf-ray` da Cloudflare quando existir (casa com os logs da borda),
 * senão um UUID novo. Exemplo: app.use('/api/*', assignTraceId)
 */
export const assignTraceId: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.set('traceId', c.req.header('cf-ray') ?? crypto.randomUUID());
  await next();
};
