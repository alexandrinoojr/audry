/**
 * Relógio injetável: o código que depende da hora recebe um `Clock` em vez de chamar `Date.now()`,
 * para o teste controlar o tempo com `FakeClock`.
 * Exemplo: const nowMs = clock.nowMs();
 */
export interface Clock {
  nowMs(): number;
}

/** Relógio real do runtime. Exemplo: createInMemoryStore(systemClock) */
export const systemClock: Clock = {
  nowMs: () => Date.now(),
};
