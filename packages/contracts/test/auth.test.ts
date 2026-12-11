import { describe, expect, it } from 'vitest';
import {
  AUTH_ERROR_CODES,
  EMAIL_CODE_SENT_MESSAGE,
  EmailCodeAcceptedSchema,
  EmailCodeRequestSchema,
  EmailCodeVerifySchema,
  LOGIN_URL_ERRORS,
  MagicLinkConfirmSchema,
} from '../src/auth';
import { MeResponseSchema } from '../src/me';

const USER_ID = '11111111-1111-4111-8111-111111111111';

describe('EmailCodeRequestSchema', () => {
  it('aceita e-mail válido', () => {
    expect(EmailCodeRequestSchema.parse({ email: 'dono@exemplo.com' })).toEqual({
      email: 'dono@exemplo.com',
    });
  });

  it.each([
    { label: 'sem @', body: { email: 'dono' } },
    { label: 'longo demais', body: { email: `${'a'.repeat(320)}@exemplo.com` } },
    { label: 'campo a mais', body: { email: 'dono@exemplo.com', create_user: false } },
    { label: 'vazio', body: {} },
  ])('recusa $label', ({ body }) => {
    expect(EmailCodeRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('EmailCodeVerifySchema', () => {
  it('aceita código de 6 dígitos', () => {
    expect(EmailCodeVerifySchema.safeParse({ email: 'a@b.co', code: '012345' }).success).toBe(true);
  });

  it.each(['12345', '1234567', '12a456', ' 123456'])('recusa código "%s"', (code) => {
    expect(EmailCodeVerifySchema.safeParse({ email: 'a@b.co', code }).success).toBe(false);
  });
});

describe('MagicLinkConfirmSchema', () => {
  it('aceita token_hash de caracteres de URL seguros', () => {
    expect(MagicLinkConfirmSchema.safeParse({ tokenHash: 'a'.repeat(56) }).success).toBe(true);
  });

  it.each(['curto', 'a'.repeat(513), `${'a'.repeat(20)}<script>`])('recusa "%s"', (tokenHash) => {
    expect(MagicLinkConfirmSchema.safeParse({ tokenHash }).success).toBe(false);
  });
});

describe('códigos e mensagem', () => {
  it('AUTH_ERROR_CODES segue o formato do envelope (UPPER_SNAKE_CASE)', () => {
    for (const code of AUTH_ERROR_CODES) expect(code).toMatch(/^[A-Z][A-Z0-9_]+$/);
  });

  it('LOGIN_URL_ERRORS são snake_case minúsculo, seguros para a URL', () => {
    expect(LOGIN_URL_ERRORS).toEqual([
      'oauth_cancelled',
      'oauth_failed',
      'flow_expired',
      'link_invalid',
    ]);
    for (const code of LOGIN_URL_ERRORS) expect(encodeURIComponent(code)).toBe(code);
  });

  it('202 do pedido só aceita a mensagem única', () => {
    expect(EmailCodeAcceptedSchema.safeParse({ message: EMAIL_CODE_SENT_MESSAGE }).success).toBe(
      true,
    );
    expect(EmailCodeAcceptedSchema.safeParse({ message: 'Conta não existe' }).success).toBe(false);
  });
});

describe('MeResponseSchema', () => {
  const valid = {
    user: { id: USER_ID, email: 'dono@exemplo.com' },
    store: null,
    nextStep: 'store',
    csrfToken: 'abc',
  };

  it('aceita usuário sem loja', () => {
    expect(MeResponseSchema.safeParse(valid).success).toBe(true);
  });

  it('recusa campo a mais (nenhum token passa pelo contrato)', () => {
    expect(MeResponseSchema.safeParse({ ...valid, accessToken: 'x' }).success).toBe(false);
  });

  it('recusa loja com campo fora da allowlist', () => {
    const store = { id: USER_ID, name: 'Loja', city: 'Recife' };

    expect(MeResponseSchema.safeParse({ ...valid, store }).success).toBe(false);
  });
});
