import type { Logger } from '../../../shared/logger';
import { describeAuthFailure, toSignInError } from './auth-failure';
import { type AuthGateway, AuthGatewayError, type AuthSessionTokens } from './auth-gateway';

/** Evento de segurança registrado quando a renovação derruba a sessão. */
export type SessionEndReason = 'refresh_token_reuse' | 'session_not_found';

/** `rotated`: par novo para os cookies. `ended`: a sessão caiu; a rota apaga os cookies e dá 401. */
export type RefreshOutcome =
  | { readonly status: 'rotated'; readonly tokens: AuthSessionTokens }
  | { readonly status: 'ended'; readonly reason: SessionEndReason };

export type RefreshSessionDeps = {
  readonly authGateway: Pick<AuthGateway, 'refresh'>;
  readonly logger: Logger;
  readonly traceId: string;
};

/**
 * Gira o refresh token (o GoTrue invalida o apresentado e emite um par novo). Reuso fora da
 * janela de 10 s revoga a família no GoTrue: aqui vira `ended` + evento `refresh_token_reuse`
 * no log, sem o token (T-01-20). Limite ou Supabase fora do ar sobem como 429/503.
 * Exemplo: const outcome = await refreshSession(refreshToken, { authGateway, logger, traceId });
 */
export async function refreshSession(
  refreshToken: string,
  deps: RefreshSessionDeps,
): Promise<RefreshOutcome> {
  try {
    return { status: 'rotated', tokens: await deps.authGateway.refresh(refreshToken) };
  } catch (error) {
    const reason = readSessionEndReason(error);
    if (reason === null) throw toSignInError(error, 'SESSION_EXPIRED');
    deps.logger.warn(reason, { traceId: deps.traceId, code: describeAuthFailure(error) });
    return { status: 'ended', reason };
  }
}

function readSessionEndReason(error: unknown): SessionEndReason | null {
  if (!(error instanceof AuthGatewayError)) return null;
  if (error.kind === 'refresh_reused') return 'refresh_token_reuse';
  if (error.kind === 'rate_limited' || error.kind === 'upstream_unavailable') return null;
  return 'session_not_found';
}
