import type { LoginUrlError } from '@audry/contracts/auth';
import type { OAuthFlow } from '../domain/flow-cookie';
import { describeAuthFailure } from './auth-failure';
import type { AuthGateway, AuthSessionTokens } from './auth-gateway';

/** Só os parâmetros que o Worker usa do retorno; o resto (error_description...) é ignorado. */
export type OAuthCallbackQuery = {
  readonly code: string | undefined;
  readonly error: string | undefined;
};

/**
 * Resultado do retorno. `logCode` é um rótulo fixo para o log (nunca o texto vindo da URL, nunca
 * o código de autorização); `reason` vai para `/entrar?erro=`.
 */
type GoogleLoginFailure = {
  readonly status: 'failed';
  readonly reason: LoginUrlError;
  readonly logCode: string;
};

export type GoogleLoginOutcome =
  | { readonly status: 'signed_in'; readonly tokens: AuthSessionTokens; readonly next: string }
  | GoogleLoginFailure;

type ValidCallback = { readonly status: 'valid'; readonly code: string; readonly flow: OAuthFlow };

const MAX_AUTH_CODE_LENGTH = 512;

function failed(reason: LoginUrlError, logCode: string): GoogleLoginFailure {
  return { status: 'failed', reason, logCode };
}

// Ordem: erro do provedor, depois o cookie do navegador, depois o código. Sem cookie válido o
// gateway nem é chamado (o verifier preso ao navegador é a defesa contra login CSRF, T-01-25).
function validateCallback(
  query: OAuthCallbackQuery,
  flow: OAuthFlow | null,
): ValidCallback | GoogleLoginFailure {
  if (query.error === 'access_denied') return failed('oauth_cancelled', 'provider_cancelled');
  if (query.error !== undefined) return failed('oauth_failed', 'provider_error');
  if (flow === null) return failed('flow_expired', 'flow_cookie_invalid');
  const code = query.code ?? '';
  if (code.length === 0 || code.length > MAX_AUTH_CODE_LENGTH) {
    return failed('oauth_failed', 'auth_code_invalid');
  }
  return { status: 'valid', code, flow };
}

/**
 * Termina o login com Google: troca o código pelo par de tokens usando o verifier do cookie.
 * Qualquer falha vira um `reason` de `LOGIN_URL_ERRORS` (o navegador está numa navegação, não
 * numa chamada de API, então a rota redireciona em vez de responder JSON).
 * Exemplo: const outcome = await completeGoogleLogin(query, flow, services.authGateway);
 */
export async function completeGoogleLogin(
  query: OAuthCallbackQuery,
  flow: OAuthFlow | null,
  authGateway: AuthGateway,
): Promise<GoogleLoginOutcome> {
  const callback = validateCallback(query, flow);
  if (callback.status === 'failed') return callback;
  try {
    const tokens = await authGateway.exchangePkceCode(callback.code, callback.flow.verifier);
    return { status: 'signed_in', tokens, next: callback.flow.next };
  } catch (error) {
    return failed('oauth_failed', describeAuthFailure(error));
  }
}
