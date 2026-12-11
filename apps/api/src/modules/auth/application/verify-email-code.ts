import type { EmailCodeVerify } from '@audry/contracts/auth';
import { normalizeEmail } from '../domain/normalize-email';
import { toSignInError } from './auth-failure';
import type { AuthGateway, AuthSessionTokens } from './auth-gateway';

/**
 * Confirma o código de 6 dígitos e devolve o par de tokens (a rota grava nos cookies).
 * Código errado ou vencido → 400 CODE_INVALID, sem dizer qual dos dois.
 * Exemplo: const tokens = await verifyEmailCode({ email, code }, services.authGateway);
 */
export async function verifyEmailCode(
  input: EmailCodeVerify,
  authGateway: AuthGateway,
): Promise<AuthSessionTokens> {
  try {
    return await authGateway.verifyEmailCode(normalizeEmail(input.email), input.code);
  } catch (error) {
    throw toSignInError(error, 'CODE_INVALID');
  }
}
