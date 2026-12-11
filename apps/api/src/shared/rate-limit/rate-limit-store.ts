/** Resultado de um pedido ao limitador: permitido, ou negado com a espera em segundos. */
export type RateLimitDecision = {
  readonly allowed: boolean;
  /** 0 quando permitido; senão, segundos até abrir uma vaga (vai no header `Retry-After`). */
  readonly retryAfterSeconds: number;
};

/**
 * Contador de janela deslizante por chave, compartilhado entre isolates. Produção usa o Durable
 * Object `AuthThrottle` (`createDurableObjectRateLimitStore`); os testes, `InMemoryRateLimitStore`.
 * `hit` conta o pedido só quando ele é permitido.
 * Exemplo: const decision = await store.hit('ml:ip:203.0.113.7', 5, 3600);
 */
export interface RateLimitStore {
  hit(key: string, limit: number, windowSeconds: number): Promise<RateLimitDecision>;
}
