/** Identidade extraída de um access token cuja assinatura, emissor, público e validade conferem. */
export type VerifiedAccessToken = {
  readonly userId: string;
  readonly sessionId: string;
  readonly email: string;
};

/** `expired`: assinatura boa, mas passou do `exp` (o cliente renova). `invalid`: todo o resto. */
export type TokenVerificationFailureKind = 'expired' | 'invalid';

/**
 * Falha de verificação do access token. A mensagem é interna e nunca traz o token.
 * Exemplo: throw new TokenVerificationError('invalid', 'session_id claim missing; expected UUID')
 */
export class TokenVerificationError extends Error {
  readonly kind: TokenVerificationFailureKind;

  constructor(kind: TokenVerificationFailureKind, internalMessage: string) {
    super(internalMessage);
    this.name = 'TokenVerificationError';
    this.kind = kind;
  }
}

/**
 * Verifica o JWT de acesso do Supabase Auth. Implementação real: `createJwksTokenVerifier`
 * (ES256 fixo, JWKS); testes: `FakeTokenVerifier`.
 * Exemplo: const { userId, sessionId } = await verifier.verify(accessToken);
 */
export interface TokenVerifier {
  verify(accessToken: string): Promise<VerifiedAccessToken>;
}
