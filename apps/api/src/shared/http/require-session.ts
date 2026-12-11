import type { MiddlewareHandler } from 'hono';
import {
  TokenVerificationError,
  type TokenVerifier,
  type VerifiedAccessToken,
} from '../../modules/auth/application/token-verifier';
import { clearSessionCookies, readAccessCookie } from '../../modules/auth/domain/session-cookies';
import { UnauthorizedError } from '../errors';
import type { AppEnv } from './app-env';

/**
 * Exige sessão válida a cada requisição (skill seguranca §2.1): JWT do cookie `__Host-audry-at`
 * verificado por JWKS e sessão ainda ativa no banco (`private.is_session_active`, decisão 4).
 * Sem cookie ou token inválido → 401 UNAUTHENTICATED; expirado → 401 SESSION_EXPIRED (o cliente
 * renova); sessão encerrada no servidor → apaga os cookies e 401 UNAUTHENTICATED.
 * Exemplo: routes.get('/me', requireSession, (c) => c.json({ userId: c.var.session.userId }))
 */
export const requireSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  const accessToken = readAccessCookie(c);
  if (accessToken === undefined) {
    throw new UnauthorizedError('UNAUTHENTICATED', 'no __Host-audry-at cookie; expected a session');
  }
  const { tokenVerifier, sessionStatus } = c.var.services;
  const identity = await verifyOrReject(tokenVerifier, accessToken);
  if (!(await sessionStatus.isActive(identity.sessionId))) {
    clearSessionCookies(c);
    const message = `session ${identity.sessionId} is no longer active; expected a live session`;
    throw new UnauthorizedError('UNAUTHENTICATED', message);
  }
  c.set('session', { ...identity, accessToken });
  await next();
};

async function verifyOrReject(
  verifier: TokenVerifier,
  accessToken: string,
): Promise<VerifiedAccessToken> {
  try {
    return await verifier.verify(accessToken);
  } catch (error) {
    if (!(error instanceof TokenVerificationError)) throw error;
    const code = error.kind === 'expired' ? 'SESSION_EXPIRED' : 'UNAUTHENTICATED';
    throw new UnauthorizedError(code, error.message);
  }
}
