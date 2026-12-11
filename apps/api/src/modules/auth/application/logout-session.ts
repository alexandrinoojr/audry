import type { Logger } from '../../../shared/logger';
import { describeAuthFailure } from './auth-failure';
import { type AuthGateway, AuthGatewayError } from './auth-gateway';

export type LogoutSessionDeps = {
  readonly authGateway: Pick<AuthGateway, 'logout'>;
  readonly logger: Logger;
  readonly traceId: string;
};

/**
 * Encerra a sessão no servidor (GoTrue `/logout?scope=local`), o que tira a linha de
 * `auth.sessions` e faz o access antigo cair na hora em requireSession (CONTA-05). Nunca lança:
 * a rota apaga os cookies em qualquer resultado. Sessão que já não existia não é falha.
 * Exemplo: await logoutSession(session.accessToken, { authGateway, logger, traceId });
 */
export async function logoutSession(accessToken: string, deps: LogoutSessionDeps): Promise<void> {
  try {
    await deps.authGateway.logout(accessToken);
  } catch (error) {
    if (error instanceof AuthGatewayError && error.kind === 'session_not_found') return;
    deps.logger.warn('logout_upstream_failed', {
      traceId: deps.traceId,
      code: describeAuthFailure(error),
    });
  }
}
