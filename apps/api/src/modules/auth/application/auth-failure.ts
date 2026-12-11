import { BadRequestError, RateLimitedError, ServiceUnavailableError } from '../../../shared/errors';
import { AuthGatewayError } from './auth-gateway';

// O GoTrue não informa a espera; 60 s é o max_frequency do e-mail no config.toml.
const UPSTREAM_RETRY_AFTER_SECONDS = 60;

/**
 * Traduz a falha do AuthGateway num login (código ou link) para o erro HTTP do projeto.
 * Credencial recusada → 400 com `rejectedCode` (CODE_INVALID, LINK_INVALID...); limite do
 * Supabase → 429; Supabase fora do ar → 503 AUTH_UNAVAILABLE. Erro desconhecido sobe como está.
 * Exemplo: catch (error) { throw toSignInError(error, 'CODE_INVALID'); }
 */
export function toSignInError(error: unknown, rejectedCode: string): unknown {
  if (!(error instanceof AuthGatewayError)) return error;
  const detail = `${error.message} [${error.kind}]`;
  if (error.kind === 'rate_limited')
    return new RateLimitedError(UPSTREAM_RETRY_AFTER_SECONDS, detail);
  if (error.kind === 'upstream_unavailable')
    return new ServiceUnavailableError('AUTH_UNAVAILABLE', detail);
  return new BadRequestError(rejectedCode, detail);
}

/**
 * Rótulo curto da falha para o campo `code` do log: motivo e error_code do GoTrue, nunca a
 * mensagem. Exemplo: describeAuthFailure(error) === 'rate_limited:over_email_send_rate_limit'
 */
export function describeAuthFailure(error: unknown): string {
  return error instanceof AuthGatewayError ? `${error.kind}:${error.upstreamCode}` : 'unexpected';
}
