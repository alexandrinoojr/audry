import type { RateLimitRule } from '../../../shared/http/rate-limit';
import { emailKey, ipKey } from '../../../shared/rate-limit/rate-limit-keys';

type RateLimitBudget = { readonly limit: number; readonly windowSeconds: number };

/** Valor já validado pelo schema da rota, de onde sai a chave por e-mail. */
export type EmailSubject = { readonly email: string };

/**
 * Orçamentos dos limites de `/api/v1/auth`, num lugar só.
 * - Envio do e-mail (link + código): 5 por hora por e-mail e 5 por hora por IP (decisão 10 do dono).
 * - Tentativas de código: 5 a cada 10 min por e-mail (CONTA-02).
 * - SUPOSIÇÕES (a RESEARCH não fixa; revisar com uso real): tentativas de código por IP (skill
 *   seguranca §2.4.4 pede IP e conta), confirmação do link por IP e refresh por IP. O refresh
 *   de 30 em 10 min cobre várias abas e o refresh single-flight do app com folga.
 */
export const AUTH_RATE_LIMITS = {
  emailCodePerEmail: { limit: 5, windowSeconds: 3600 },
  emailCodePerIp: { limit: 5, windowSeconds: 3600 },
  codeAttemptsPerEmail: { limit: 5, windowSeconds: 600 },
  codeAttemptsPerIp: { limit: 30, windowSeconds: 600 },
  magicLinkConfirmPerIp: { limit: 10, windowSeconds: 600 },
  refreshPerIp: { limit: 30, windowSeconds: 600 },
} as const satisfies Record<string, RateLimitBudget>;

function emailRule(name: string, budget: RateLimitBudget): RateLimitRule<EmailSubject> {
  return {
    name,
    ...budget,
    keyOf: (c, subject) => emailKey(name, subject.email, c.var.config.RATE_LIMIT_PEPPER),
  };
}

// `subject` não é usado: a regra por IP serve a qualquer rota (com ou sem corpo validado).
function ipRule(name: string, budget: RateLimitBudget): RateLimitRule<unknown> {
  return { name, ...budget, keyOf: (c) => ipKey(name, c) };
}

/** `POST /email-code`: por e-mail (HMAC) e por IP. */
export const EMAIL_CODE_RULES: readonly RateLimitRule<EmailSubject>[] = [
  emailRule('ml:email', AUTH_RATE_LIMITS.emailCodePerEmail),
  ipRule('ml:ip', AUTH_RATE_LIMITS.emailCodePerIp),
];

/** `POST /email-code/verify`: tentativas por e-mail (HMAC) e por IP. */
export const CODE_ATTEMPT_RULES: readonly RateLimitRule<EmailSubject>[] = [
  emailRule('otp:email', AUTH_RATE_LIMITS.codeAttemptsPerEmail),
  ipRule('otp:ip', AUTH_RATE_LIMITS.codeAttemptsPerIp),
];

/** `POST /magic-link/confirm`: por IP (o `token_hash` não identifica ninguém antes do GoTrue). */
export const MAGIC_LINK_CONFIRM_RULES: readonly RateLimitRule<undefined>[] = [
  ipRule('mlc:ip', AUTH_RATE_LIMITS.magicLinkConfirmPerIp),
];

/** `POST /refresh`: por IP. */
export const REFRESH_RULES: readonly RateLimitRule<undefined>[] = [
  ipRule('refresh:ip', AUTH_RATE_LIMITS.refreshPerIp),
];
