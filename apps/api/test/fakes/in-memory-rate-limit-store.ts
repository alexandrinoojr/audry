import type { Clock } from '../../src/shared/clock';
import type {
  RateLimitDecision,
  RateLimitStore,
} from '../../src/shared/rate-limit/rate-limit-store';
import { decideSlidingWindow } from '../../src/shared/rate-limit/sliding-window';
import { FakeClock } from './fake-clock';

/**
 * RateLimitStore em memória com a mesma janela deslizante do Durable Object `AuthThrottle`.
 * `keys()` expõe as chaves guardadas para o teste provar que nenhum e-mail entra em claro.
 * Exemplo: const store = new InMemoryRateLimitStore(new FakeClock()); await store.hit('k', 5, 3600);
 */
export class InMemoryRateLimitStore implements RateLimitStore {
  readonly clock: Clock;
  private readonly hitsByKey = new Map<string, readonly number[]>();

  constructor(clock: Clock = new FakeClock()) {
    this.clock = clock;
  }

  async hit(key: string, limit: number, windowSeconds: number): Promise<RateLimitDecision> {
    const previous = this.hitsByKey.get(key) ?? [];
    const outcome = decideSlidingWindow(previous, this.clock.nowMs(), limit, windowSeconds);
    this.hitsByKey.set(key, outcome.remainingHits);
    return outcome.decision;
  }

  keys(): string[] {
    return [...this.hitsByKey.keys()];
  }
}
