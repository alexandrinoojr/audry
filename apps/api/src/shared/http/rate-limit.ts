import type { Context, MiddlewareHandler } from 'hono';
import { RateLimitedError } from '../errors';
import type { RateLimitDecision } from '../rate-limit/rate-limit-store';
import type { AppEnv } from './app-env';

/**
 * Uma regra do limitador: `name` vira o prefixo da chave e aparece só na mensagem interna;
 * `keyOf` monta a chave a partir da requisição e, se a regra precisar, do valor já validado
 * (`subject`, ex.: o e-mail do corpo). O corpo cru nunca é relido aqui.
 */
export type RateLimitRule<Subject> = {
  readonly name: string;
  readonly limit: number;
  readonly windowSeconds: number;
  readonly keyOf: (c: Context<AppEnv>, subject: Subject) => Promise<string> | string;
};

type RuleOutcome<Subject> = {
  readonly rule: RateLimitRule<Subject>;
  readonly decision: RateLimitDecision;
};

async function hitRule<Subject>(
  c: Context<AppEnv>,
  rule: RateLimitRule<Subject>,
  subject: Subject,
): Promise<RuleOutcome<Subject>> {
  const key = await rule.keyOf(c, subject);
  const decision = await c.var.services.rateLimitStore.hit(key, rule.limit, rule.windowSeconds);
  return { rule, decision };
}

/**
 * Aplica todas as regras (cada uma conta o pedido no seu contador) e, se alguma negar, lança
 * 429 RATE_LIMITED com `Retry-After` da primeira negada. Falha do contador sobe como erro (500,
 * fail closed): sem contador, a rota não roda.
 * Exemplo: await enforceRateLimits(c, EMAIL_CODE_RULES, { email });
 */
export async function enforceRateLimits<Subject>(
  c: Context<AppEnv>,
  rules: readonly RateLimitRule<Subject>[],
  subject: Subject,
): Promise<void> {
  const results = await Promise.all(rules.map((rule) => hitRule(c, rule, subject)));
  const denied = results.find((result) => !result.decision.allowed);
  if (denied === undefined) return;
  const { rule, decision } = denied;
  throw new RateLimitedError(
    decision.retryAfterSeconds,
    `rate limit ${rule.name} exceeded; expected at most ${rule.limit} per ${rule.windowSeconds}s`,
  );
}

/**
 * Middleware para regras que só dependem da requisição (ex.: IP). Regras que precisam do corpo
 * validado usam `enforceRateLimits` no handler, depois do `parseJsonBody`.
 * Exemplo: routes.post('/refresh', requireOrigin, requireWebClient, limitBy(REFRESH_RULES), handler)
 */
export function limitBy(rules: readonly RateLimitRule<undefined>[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    await enforceRateLimits(c, rules, undefined);
    await next();
  };
}
