import { z } from 'zod';

/** Limite do RFC 5321 para um endereço inteiro; o resto do formato fica com `z.email()`. */
const EmailSchema = z.email().max(320);

/**
 * Pedido do link e do código por e-mail (antes do login).
 * Exemplo: EmailCodeRequestSchema.parse({ email: 'dono@exemplo.com' })
 */
export const EmailCodeRequestSchema = z.strictObject({ email: EmailSchema });

/**
 * Confirmação do código de 6 dígitos que chegou no e-mail.
 * Exemplo: EmailCodeVerifySchema.parse({ email: 'dono@exemplo.com', code: '123456' })
 */
export const EmailCodeVerifySchema = z.strictObject({
  email: EmailSchema,
  code: z.string().regex(/^\d{6}$/),
});

/**
 * Confirmação do link mágico pelo `token_hash` (tela /entrar/confirmar, por botão, nunca por GET).
 * Só caracteres de URL seguros: o valor vai no corpo para o GoTrue e nunca é refletido.
 * Exemplo: MagicLinkConfirmSchema.parse({ tokenHash: tokenHashFromLink })
 */
export const MagicLinkConfirmSchema = z.strictObject({
  tokenHash: z
    .string()
    .min(16)
    .max(512)
    .regex(/^[A-Za-z0-9_-]+$/),
});

/** Mensagem única do pedido de código: igual exista ou não a conta (sem enumeração). */
export const EMAIL_CODE_SENT_MESSAGE = 'Se o e-mail estiver certo, enviamos o link e o código.';

/** Corpo do `202` de `POST /api/v1/auth/email-code`. */
export const EmailCodeAcceptedSchema = z.strictObject({
  message: z.literal(EMAIL_CODE_SENT_MESSAGE),
});

/** Códigos de erro estáveis do fluxo de autenticação (campo `error.code` do envelope). */
export const AUTH_ERROR_CODES = [
  'UNAUTHENTICATED',
  'SESSION_EXPIRED',
  'CSRF_INVALID',
  'ORIGIN_NOT_ALLOWED',
  'CLIENT_HEADER_MISSING',
  'CODE_INVALID',
  'LINK_INVALID',
  'RATE_LIMITED',
  'OAUTH_FAILED',
  'OAUTH_CANCELLED',
  // Supabase Auth fora do ar ou lento demais (503); o front mostra "tente de novo em instantes".
  'AUTH_UNAVAILABLE',
] as const;

/**
 * Códigos do `?erro=` em `/entrar` quando o login por navegação (retorno do Google, link) falha.
 * A web traduz cada um numa mensagem; nenhum detalhe técnico vai na URL.
 * Exemplo: `/entrar?erro=oauth_cancelled`
 */
export const LOGIN_URL_ERRORS = [
  'oauth_cancelled',
  'oauth_failed',
  'flow_expired',
  'link_invalid',
] as const;

export type LoginUrlError = (typeof LOGIN_URL_ERRORS)[number];
export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];
export type EmailCodeRequest = z.infer<typeof EmailCodeRequestSchema>;
export type EmailCodeVerify = z.infer<typeof EmailCodeVerifySchema>;
export type MagicLinkConfirm = z.infer<typeof MagicLinkConfirmSchema>;
