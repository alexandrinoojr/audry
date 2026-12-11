import type { ApiErrorBody } from '@audry/contracts/api-error';
import type { Context, ErrorHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { AppError, RateLimitedError, ValidationError } from '../errors';
import type { Logger } from '../logger';
import type { AppEnv } from './app-env';

/** traceId da requisição; se o erro veio antes do middleware de contexto, gera um novo. */
export function readTraceId(c: Context<AppEnv>): string {
  return c.get('traceId') ?? crypto.randomUUID();
}

/**
 * Corpo do envelope de erro. Exemplo: buildErrorBody('NOT_FOUND', traceId)
 * O `fields` só entra quando existe (exactOptionalPropertyTypes).
 */
export function buildErrorBody(
  code: string,
  traceId: string,
  fields?: Readonly<Record<string, string>>,
): ApiErrorBody {
  return {
    error: fields === undefined ? { code, traceId } : { code, traceId, fields: { ...fields } },
  };
}

function respondWithAppError(err: AppError, c: Context<AppEnv>): Response {
  const fields = err instanceof ValidationError ? err.fields : undefined;
  if (err instanceof RateLimitedError) c.header('Retry-After', String(err.retryAfterSeconds));
  const body = buildErrorBody(err.code, readTraceId(c), fields);
  return c.json(body, err.status as ContentfulStatusCode);
}

/**
 * `app.onError`: AppError vira o envelope com o status certo; qualquer outro erro vira 500
 * INTERNAL_ERROR sem stack nem mensagem no corpo, e é logado só com código e traceId.
 * Exemplo: app.onError(createErrorHandler(logger))
 */
export function createErrorHandler(logger: Logger): ErrorHandler<AppEnv> {
  return function handleAppError(err, c) {
    if (err instanceof AppError) return respondWithAppError(err, c);
    const traceId = readTraceId(c);
    logger.error('unhandled_error', {
      traceId,
      route: c.req.path,
      status: 500,
      code: 'INTERNAL_ERROR',
    });
    return c.json(buildErrorBody('INTERNAL_ERROR', traceId), 500);
  };
}
