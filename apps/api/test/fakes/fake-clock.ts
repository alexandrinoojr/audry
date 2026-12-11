import type { Clock } from '../../src/shared/clock';

/**
 * Relógio falso: começa num instante fixo e só anda quando o teste manda.
 * Exemplo: const clock = new FakeClock(); clock.advanceSeconds(3600);
 */
export class FakeClock implements Clock {
  private currentMs: number;

  constructor(startMs = Date.UTC(2026, 11, 11, 12, 0, 0)) {
    this.currentMs = startMs;
  }

  nowMs(): number {
    return this.currentMs;
  }

  advanceSeconds(seconds: number): void {
    this.currentMs += seconds * 1000;
  }
}
