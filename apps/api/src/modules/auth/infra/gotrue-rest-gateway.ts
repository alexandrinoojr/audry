import { z } from 'zod';
import type { FetchLike } from '../../../shared/http/fetch-like';
import {
  type AuthGateway,
  AuthGatewayError,
  type AuthGatewayErrorKind,
  type AuthSessionTokens,
} from '../application/auth-gateway';

/** Configuração do cliente REST. `publishableKey` é a `sb_publishable_…` (não é segredo de admin). */
export type GotrueRestGatewayOptions = {
  readonly supabaseUrl: string;
  readonly publishableKey: string;
  readonly fetchImpl: FetchLike;
  readonly timeoutMs?: number;
};

/** Uma chamada ao GoTrue: rota, corpo e o motivo de falha para resposta 4xx sem código especial. */
type GotrueCall = {
  readonly operation: string;
  readonly path: string;
  readonly body?: Readonly<Record<string, unknown>>;
  readonly bearer?: string;
  readonly clientErrorKind: AuthGatewayErrorKind;
};

type GotrueCaller = (call: GotrueCall) => Promise<Response>;

const DEFAULT_TIMEOUT_MS = 8_000;

// Respostas de terceiros são validadas antes do uso (skill backend). `z.object` e não strict:
// o GoTrue manda campos a mais (`user`, `expires_at`...) que o Worker ignora.
const GotrueSessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().int().positive(),
});

const GotrueErrorSchema = z.object({ error_code: z.string().min(1).max(100) });

// error_code do GoTrue com significado próprio em qualquer rota (lidos no stack local, CLI 3.6).
const RATE_LIMIT_CODES = new Set(['over_request_rate_limit', 'over_email_send_rate_limit']);
const REFRESH_REUSED_CODE = 'refresh_token_already_used';

/**
 * AuthGateway sobre a API REST do GoTrue (rotas lidas no auth-js 2.120, Pattern 1 da RESEARCH).
 * Nada de token, e-mail ou corpo vai para log ou mensagem de erro.
 * Exemplo: createGotrueRestGateway({ supabaseUrl, publishableKey, fetchImpl: workerFetch })
 */
export function createGotrueRestGateway(options: GotrueRestGatewayOptions): AuthGateway {
  const call = createGotrueCaller(options);
  const session = (spec: GotrueCall) => call(spec).then((res) => parseSession(res, spec.operation));
  return {
    sendEmailCode: async (email) => {
      await call(otpCall(email));
    },
    logout: async (accessToken) => {
      await call(logoutCall(accessToken));
    },
    verifyEmailCode: (email, code) => session(verifyEmailCodeCall(email, code)),
    verifyTokenHash: (tokenHash) => session(verifyTokenHashCall(tokenHash)),
    exchangePkceCode: (authCode, verifier) => session(exchangePkceCall(authCode, verifier)),
    refresh: (refreshToken) => session(refreshCall(refreshToken)),
  };
}

function otpCall(email: string): GotrueCall {
  const body = { email, create_user: true };
  return { operation: 'otp', path: '/otp', body, clientErrorKind: 'upstream_unavailable' };
}

// scope=local: `global` (padrão do auth-js) derrubaria a sessão de todos os aparelhos do dono.
function logoutCall(accessToken: string): GotrueCall {
  const path = '/logout?scope=local';
  return { operation: 'logout', path, bearer: accessToken, clientErrorKind: 'session_not_found' };
}

function verifyEmailCodeCall(email: string, code: string): GotrueCall {
  const body = { email, token: code, type: 'email' };
  return { operation: 'verify_email_code', path: '/verify', body, clientErrorKind: 'invalid_code' };
}

function verifyTokenHashCall(tokenHash: string): GotrueCall {
  const body = { token_hash: tokenHash, type: 'email' };
  return { operation: 'verify_token_hash', path: '/verify', body, clientErrorKind: 'invalid_link' };
}

function exchangePkceCall(authCode: string, codeVerifier: string): GotrueCall {
  const body = { auth_code: authCode, code_verifier: codeVerifier };
  const path = '/token?grant_type=pkce';
  return { operation: 'exchange_pkce', path, body, clientErrorKind: 'invalid_link' };
}

function refreshCall(refreshToken: string): GotrueCall {
  const body = { refresh_token: refreshToken };
  const path = '/token?grant_type=refresh_token';
  return { operation: 'refresh', path, body, clientErrorKind: 'session_not_found' };
}

function createGotrueCaller(options: GotrueRestGatewayOptions): GotrueCaller {
  const baseUrl = `${options.supabaseUrl}/auth/v1`;
  return async (call) => {
    const response = await sendGotrueRequest(options, `${baseUrl}${call.path}`, call);
    if (response.ok) return response;
    throw await toGatewayError(response, call);
  };
}

async function sendGotrueRequest(
  options: GotrueRestGatewayOptions,
  url: string,
  call: GotrueCall,
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  try {
    return await options.fetchImpl(url, {
      method: 'POST',
      headers: buildGotrueHeaders(options.publishableKey, call.bearer),
      body: call.body === undefined ? null : JSON.stringify(call.body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'unknown';
    const message = `${call.operation}: GoTrue request failed (${reason}); expected a response within ${timeoutMs} ms`;
    throw new AuthGatewayError('upstream_unavailable', 'network', message);
  }
}

function buildGotrueHeaders(publishableKey: string, bearer: string | undefined): Headers {
  const headers = new Headers({ apikey: publishableKey, 'content-type': 'application/json' });
  if (bearer !== undefined) headers.set('authorization', `Bearer ${bearer}`);
  return headers;
}

async function toGatewayError(response: Response, call: GotrueCall): Promise<AuthGatewayError> {
  const upstreamCode = await readGotrueErrorCode(response);
  const kind = classifyGotrueFailure(response.status, upstreamCode, call.clientErrorKind);
  const message = `${call.operation}: GoTrue answered ${response.status} (${upstreamCode}); expected 2xx`;
  return new AuthGatewayError(kind, upstreamCode, message);
}

async function readGotrueErrorCode(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  const parsed = GotrueErrorSchema.safeParse(body);
  return parsed.success ? parsed.data.error_code : `http_${response.status}`;
}

/**
 * Traduz status + error_code do GoTrue para o motivo do projeto. 4xx sem código especial vira o
 * motivo da operação (ex.: `invalid_code` no /verify). Exemplo: classifyGotrueFailure(403, 'otp_expired', 'invalid_code')
 */
export function classifyGotrueFailure(
  status: number,
  upstreamCode: string,
  clientErrorKind: AuthGatewayErrorKind,
): AuthGatewayErrorKind {
  if (status === 429 || RATE_LIMIT_CODES.has(upstreamCode)) return 'rate_limited';
  if (upstreamCode === REFRESH_REUSED_CODE) return 'refresh_reused';
  if (status >= 500) return 'upstream_unavailable';
  return clientErrorKind;
}

async function parseSession(response: Response, operation: string): Promise<AuthSessionTokens> {
  const body: unknown = await response.json().catch(() => null);
  const parsed = GotrueSessionSchema.safeParse(body);
  if (!parsed.success) {
    const message = `${operation}: GoTrue session body malformed; expected access_token, refresh_token and expires_in`;
    throw new AuthGatewayError('upstream_unavailable', 'malformed_session', message);
  }
  const { access_token, refresh_token, expires_in } = parsed.data;
  return { accessToken: access_token, refreshToken: refresh_token, expiresInSeconds: expires_in };
}
