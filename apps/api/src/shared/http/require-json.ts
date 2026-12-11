import type { MiddlewareHandler } from 'hono';
import { UnsupportedMediaTypeError } from '../errors';
import type { AppEnv } from './app-env';

/**
 * Media type sem parâmetros e em minúsculas. Exemplo: readMediaType('Application/JSON; charset=utf-8') === 'application/json'
 */
export function readMediaType(contentType: string | undefined): string {
  return (contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
}

/**
 * Exige `Content-Type: application/json` (parâmetro de charset aceito). Formulário e text/plain,
 * que um site alheio manda sem preflight, caem com 415.
 * Exemplo: routes.post('/logout', ...protectedMutation) (requireJson já vem na composição)
 */
export const requireJson: MiddlewareHandler<AppEnv> = async (c, next) => {
  const mediaType = readMediaType(c.req.header('content-type'));
  if (mediaType !== 'application/json') {
    throw new UnsupportedMediaTypeError(
      `content-type "${mediaType}" refused; expected application/json`,
    );
  }
  await next();
};
