import {
  type AuthGateway,
  AuthGatewayError,
  type AuthGatewayErrorKind,
  type AuthSessionTokens,
} from '../../src/modules/auth/application/auth-gateway';

export type FakeAuthGatewayMethod = keyof AuthGateway;

export type RecordedAuthGatewayCall = {
  readonly method: FakeAuthGatewayMethod;
  readonly args: readonly string[];
};

/**
 * AuthGateway falso: guarda cada chamada e devolve um par de tokens numerado (at-1/rt-1, at-2/rt-2...).
 * `failNext(método, motivo)` faz a próxima chamada daquele método lançar AuthGatewayError.
 * Exemplo: const gateway = new FakeAuthGateway(); gateway.failNext('refresh', 'refresh_reused');
 */
export class FakeAuthGateway implements AuthGateway {
  readonly calls: RecordedAuthGatewayCall[] = [];
  readonly issuedTokens: AuthSessionTokens[] = [];
  private readonly pendingFailures = new Map<FakeAuthGatewayMethod, AuthGatewayErrorKind>();

  failNext(method: FakeAuthGatewayMethod, kind: AuthGatewayErrorKind): void {
    this.pendingFailures.set(method, kind);
  }

  callsTo(method: FakeAuthGatewayMethod): RecordedAuthGatewayCall[] {
    return this.calls.filter((call) => call.method === method);
  }

  async sendEmailCode(email: string): Promise<void> {
    this.record('sendEmailCode', [email]);
  }

  async verifyEmailCode(email: string, code: string): Promise<AuthSessionTokens> {
    this.record('verifyEmailCode', [email, code]);
    return this.issueTokens();
  }

  async verifyTokenHash(tokenHash: string): Promise<AuthSessionTokens> {
    this.record('verifyTokenHash', [tokenHash]);
    return this.issueTokens();
  }

  async exchangePkceCode(authCode: string, codeVerifier: string): Promise<AuthSessionTokens> {
    this.record('exchangePkceCode', [authCode, codeVerifier]);
    return this.issueTokens();
  }

  async refresh(refreshToken: string): Promise<AuthSessionTokens> {
    this.record('refresh', [refreshToken]);
    return this.issueTokens();
  }

  async logout(accessToken: string): Promise<void> {
    this.record('logout', [accessToken]);
  }

  private record(method: FakeAuthGatewayMethod, args: readonly string[]): void {
    this.calls.push({ method, args });
    const kind = this.pendingFailures.get(method);
    if (kind === undefined) return;
    this.pendingFailures.delete(method);
    throw new AuthGatewayError(kind, `fake_${kind}`, `fake ${method} failure (${kind})`);
  }

  private issueTokens(): AuthSessionTokens {
    const serial = this.issuedTokens.length + 1;
    const tokens = {
      accessToken: `at-${serial}`,
      refreshToken: `rt-${serial}`,
      expiresInSeconds: 900,
    };
    this.issuedTokens.push(tokens);
    return tokens;
  }
}
