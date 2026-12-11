import type { RateLimitDecision } from './rate-limit-store';

/** Decisão mais os carimbos (ms) que continuam na janela, já com o pedido atual se permitido. */
export type SlidingWindowOutcome = {
  readonly decision: RateLimitDecision;
  readonly remainingHits: readonly number[];
};

function assertPositiveInteger(name: string, value: number): void {
  if (Number.isInteger(value) && value > 0) return;
  throw new RangeError(`${name} = ${value}; expected a positive integer`);
}

// Com a janela cheia, a próxima vaga abre quando o pedido de posição (total - limite) sai dela.
function secondsUntilSlot(
  inWindow: readonly number[],
  nowMs: number,
  limit: number,
  windowMs: number,
): number {
  const blocking = inWindow[inWindow.length - limit] ?? nowMs;
  return Math.max(1, Math.ceil((blocking + windowMs - nowMs) / 1000));
}

/**
 * Janela deslizante pura: descarta os carimbos fora de `windowSeconds`, permite se sobrar vaga
 * (e acrescenta `nowMs`) e, se não sobrar, diz quantos segundos esperar. Não muda a entrada.
 * Exemplo: decideSlidingWindow([1_000, 2_000], 3_000, 2, 60).decision → { allowed: false, retryAfterSeconds: 58 }
 */
export function decideSlidingWindow(
  hitTimestamps: readonly number[],
  nowMs: number,
  limit: number,
  windowSeconds: number,
): SlidingWindowOutcome {
  assertPositiveInteger('limit', limit);
  assertPositiveInteger('windowSeconds', windowSeconds);
  const windowMs = windowSeconds * 1000;
  const inWindow = hitTimestamps.filter((ts) => ts > nowMs - windowMs).sort((a, b) => a - b);
  if (inWindow.length < limit) {
    return {
      decision: { allowed: true, retryAfterSeconds: 0 },
      remainingHits: [...inWindow, nowMs],
    };
  }
  const retryAfterSeconds = secondsUntilSlot(inWindow, nowMs, limit, windowMs);
  return { decision: { allowed: false, retryAfterSeconds }, remainingHits: inWindow };
}
