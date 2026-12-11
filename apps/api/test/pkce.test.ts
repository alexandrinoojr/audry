import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildAuthorizeUrl, createPkcePair } from '../src/modules/auth/domain/pkce';

function s256(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

describe('createPkcePair', () => {
  it('gera verifier base64url de 43 a 128 caracteres e challenge = base64url(SHA-256(verifier))', async () => {
    const { verifier, challenge } = await createPkcePair();

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(challenge).toBe(s256(verifier));
  });

  it('cada par é novo (CSPRNG)', async () => {
    const first = await createPkcePair();
    const second = await createPkcePair();

    expect(first.verifier).not.toBe(second.verifier);
  });
});

describe('buildAuthorizeUrl', () => {
  it('aponta para o /authorize do Supabase com Google, S256 e redirect_to do appOrigin', () => {
    const url = new URL(
      buildAuthorizeUrl(
        { supabaseUrl: 'http://127.0.0.1:54321', appOrigin: 'https://app.exemplo.com' },
        'challenge-abc',
      ),
    );

    expect(`${url.origin}${url.pathname}`).toBe('http://127.0.0.1:54321/auth/v1/authorize');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      provider: 'google',
      redirect_to: 'https://app.exemplo.com/api/v1/auth/callback',
      code_challenge: 'challenge-abc',
      code_challenge_method: 's256',
    });
  });
});
