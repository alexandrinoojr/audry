import {
  TokenVerificationError,
  type TokenVerificationFailureKind,
  type TokenVerifier,
  type VerifiedAccessToken,
} from '../../src/modules/auth/application/token-verifier';

/**
 * TokenVerifier falso: cada access token conhecido aponta para uma identidade ou para uma falha.
 * Token desconhecido é `invalid`.
 * Exemplo: verifier.accept('at-1', OWNER_IDENTITY); verifier.reject('at-old', 'expired');
 */
export class FakeTokenVerifier implements TokenVerifier {
  private readonly accepted = new Map<string, VerifiedAccessToken>();
  private readonly rejected = new Map<string, TokenVerificationFailureKind>();

  accept(accessToken: string, identity: VerifiedAccessToken): void {
    this.accepted.set(accessToken, identity);
  }

  reject(accessToken: string, kind: TokenVerificationFailureKind): void {
    this.rejected.set(accessToken, kind);
  }

  async verify(accessToken: string): Promise<VerifiedAccessToken> {
    const identity = this.accepted.get(accessToken);
    if (identity !== undefined) return identity;
    const kind = this.rejected.get(accessToken) ?? 'invalid';
    throw new TokenVerificationError(kind, `fake verifier refused token (${kind})`);
  }
}
