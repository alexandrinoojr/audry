import { exportJWK, generateKeyPair, type JWTPayload, SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  TokenVerificationError,
  type TokenVerifier,
} from '../src/modules/auth/application/token-verifier';
import { createJwksTokenVerifier } from '../src/modules/auth/infra/jwks-token-verifier';
import { FakeFetch } from './fakes/fake-fetch';
import { OWNER_IDENTITY } from './fakes/test-deps';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const JWKS_URL = `${SUPABASE_URL}/auth/v1/.well-known/jwks.json`;
const KEY_ID = 'test-key-1';

type SigningKey = Awaited<ReturnType<typeof generateKeyPair>>['privateKey'];

let trustedKey: SigningKey;
let untrustedKey: SigningKey;
let publishedJwk: Record<string, unknown>;

beforeAll(async () => {
  const trusted = await generateKeyPair('ES256', { extractable: true });
  trustedKey = trusted.privateKey;
  untrustedKey = (await generateKeyPair('ES256')).privateKey;
  publishedJwk = { ...(await exportJWK(trusted.publicKey)), kid: KEY_ID, alg: 'ES256', use: 'sig' };
});

function validClaims(): JWTPayload {
  return {
    sub: OWNER_IDENTITY.userId,
    session_id: OWNER_IDENTITY.sessionId,
    email: OWNER_IDENTITY.email,
    role: 'authenticated',
  };
}

async function signEs256(claims: JWTPayload, key = trustedKey, overrides: SignOverrides = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'ES256', kid: KEY_ID })
    .setIssuer(overrides.issuer ?? `${SUPABASE_URL}/auth/v1`)
    .setAudience(overrides.audience ?? 'authenticated')
    .setIssuedAt()
    .setExpirationTime(overrides.expiresAt ?? '15m')
    .sign(key);
}

type SignOverrides = { issuer?: string; audience?: string; expiresAt?: number | string };

function buildVerifier(): TokenVerifier {
  const fakeFetch = new FakeFetch();
  fakeFetch.replyJson(JWKS_URL, 200, { keys: [publishedJwk] });
  return createJwksTokenVerifier({ supabaseUrl: SUPABASE_URL, fetchImpl: fakeFetch.fetch });
}

async function rejectionKind(token: string): Promise<string> {
  const error: unknown = await buildVerifier()
    .verify(token)
    .then(
      () => null,
      (failure: unknown) => failure,
    );
  return error instanceof TokenVerificationError ? error.kind : 'not-rejected';
}

describe('createJwksTokenVerifier (T-01-16)', () => {
  it('aceita ES256 assinado pela chave do JWKS e devolve a identidade', async () => {
    const identity = await buildVerifier().verify(await signEs256(validClaims()));

    expect(identity).toEqual(OWNER_IDENTITY);
  });

  it('recusa alg HS256 mesmo com o kid publicado', async () => {
    const secret = new TextEncoder().encode('segredo-de-teste-hs256-com-32-bytes!!');
    const token = await new SignJWT(validClaims())
      .setProtectedHeader({ alg: 'HS256', kid: KEY_ID })
      .setIssuer(`${SUPABASE_URL}/auth/v1`)
      .setAudience('authenticated')
      .setExpirationTime('15m')
      .sign(secret);

    expect(await rejectionKind(token)).toBe('invalid');
  });

  it('recusa assinatura de outra chave com o mesmo kid', async () => {
    expect(await rejectionKind(await signEs256(validClaims(), untrustedKey))).toBe('invalid');
  });

  it('recusa issuer errado', async () => {
    const token = await signEs256(validClaims(), trustedKey, {
      issuer: 'https://evil.example/auth/v1',
    });

    expect(await rejectionKind(token)).toBe('invalid');
  });

  it('recusa audience errada', async () => {
    const token = await signEs256(validClaims(), trustedKey, { audience: 'anon' });

    expect(await rejectionKind(token)).toBe('invalid');
  });

  it('recusa token sem session_id', async () => {
    const { session_id: _removed, ...claims } = validClaims();

    expect(await rejectionKind(await signEs256(claims))).toBe('invalid');
  });

  it('recusa sub fora do formato UUID', async () => {
    expect(await rejectionKind(await signEs256({ ...validClaims(), sub: 'admin' }))).toBe(
      'invalid',
    );
  });

  it('token vencido vira expired', async () => {
    const pastSeconds = Math.floor(Date.now() / 1000) - 60;
    const token = await signEs256(validClaims(), trustedKey, { expiresAt: pastSeconds });

    expect(await rejectionKind(token)).toBe('expired');
  });

  it('lixo no lugar do token vira invalid', async () => {
    expect(await rejectionKind('nao.e.jwt')).toBe('invalid');
  });
});
