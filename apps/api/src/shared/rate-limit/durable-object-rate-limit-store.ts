import type { AuthThrottle } from './auth-throttle';
import type { RateLimitDecision, RateLimitStore } from './rate-limit-store';

/**
 * RateLimitStore sobre o Durable Object `AuthThrottle`: cada chave vira um objeto próprio
 * (`idFromName`), e o `hit` é uma chamada RPC ao objeto.
 * Exemplo: const store = createDurableObjectRateLimitStore(env.AUTH_THROTTLE);
 */
export function createDurableObjectRateLimitStore(
  namespace: DurableObjectNamespace<AuthThrottle>,
): RateLimitStore {
  return {
    async hit(key: string, limit: number, windowSeconds: number): Promise<RateLimitDecision> {
      const stub = namespace.get(namespace.idFromName(key));
      const decision = await stub.hit(limit, windowSeconds);
      // Copia campo a campo: o valor do RPC é um proxy, e o resto da API trabalha com objeto simples.
      return { allowed: decision.allowed, retryAfterSeconds: decision.retryAfterSeconds };
    },
  };
}
