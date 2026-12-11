/** Par de tokens de uma sessão do Supabase Auth. Só trafega entre o Worker e os cookies HttpOnly. */
export type AuthSessionTokens = {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresInSeconds: number;
};

/**
 * Motivos de falha do provedor de identidade, já traduzidos para o vocabulário do projeto.
 * `refresh_reused`: refresh token apresentado de novo fora da janela de reuso (a família caiu).
 */
export type AuthGatewayErrorKind =
  | 'invalid_code'
  | 'invalid_link'
  | 'refresh_reused'
  | 'session_not_found'
  | 'rate_limited'
  | 'upstream_unavailable';

/**
 * Erro do AuthGateway. `upstreamCode` é o `error_code` do GoTrue (ou o status HTTP), útil só para
 * log; nunca traz token, e-mail nem corpo da resposta.
 * Exemplo: throw new AuthGatewayError('invalid_code', 'otp_expired', 'verify by email failed with 403')
 */
export class AuthGatewayError extends Error {
  readonly kind: AuthGatewayErrorKind;
  readonly upstreamCode: string;

  constructor(kind: AuthGatewayErrorKind, upstreamCode: string, internalMessage: string) {
    super(internalMessage);
    this.name = 'AuthGatewayError';
    this.kind = kind;
    this.upstreamCode = upstreamCode;
  }
}

/**
 * Interface própria sobre o Supabase Auth (GoTrue REST). O resto da API depende só dela; a
 * implementação real é `createGotrueRestGateway` e os testes usam `FakeAuthGateway`.
 * Exemplo: const tokens = await gateway.verifyEmailCode('dono@exemplo.com', '123456');
 */
export interface AuthGateway {
  /** Envia o e-mail com link e código de 6 dígitos (cria a conta se não existir). */
  sendEmailCode(email: string): Promise<void>;
  verifyEmailCode(email: string, code: string): Promise<AuthSessionTokens>;
  verifyTokenHash(tokenHash: string): Promise<AuthSessionTokens>;
  exchangePkceCode(authCode: string, codeVerifier: string): Promise<AuthSessionTokens>;
  /** Gira o refresh token: o apresentado deixa de valer e vem um par novo. */
  refresh(refreshToken: string): Promise<AuthSessionTokens>;
  /** Encerra só a sessão deste aparelho (scope=local). */
  logout(accessToken: string): Promise<void>;
}
