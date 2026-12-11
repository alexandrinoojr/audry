import type { Logger } from '../../../shared/logger';
import { normalizeEmail } from '../domain/normalize-email';
import { describeAuthFailure } from './auth-failure';
import type { AuthGateway } from './auth-gateway';

export type RequestEmailCodeDeps = {
  readonly authGateway: AuthGateway;
  readonly logger: Logger;
  readonly traceId: string;
  /** Agenda trabalho depois da resposta (no Worker, `executionCtx.waitUntil`). */
  readonly runAfterResponse: (task: Promise<void>) => void;
};

/**
 * Pede ao Supabase o e-mail com link e código, FORA do caminho da resposta: a rota responde 202
 * com a mesma mensagem e no mesmo tempo exista ou não a conta (sem enumeração, T-01-21). Falha
 * do envio só vira log com `event` e `code`, nunca com o e-mail.
 * Exemplo: requestEmailCode(body.email, { authGateway, logger, traceId, runAfterResponse });
 */
export function requestEmailCode(rawEmail: string, deps: RequestEmailCodeDeps): void {
  deps.runAfterResponse(sendEmailCodeQuietly(normalizeEmail(rawEmail), deps));
}

async function sendEmailCodeQuietly(email: string, deps: RequestEmailCodeDeps): Promise<void> {
  try {
    await deps.authGateway.sendEmailCode(email);
  } catch (error) {
    deps.logger.warn('email_code_send_failed', {
      traceId: deps.traceId,
      code: describeAuthFailure(error),
    });
  }
}
