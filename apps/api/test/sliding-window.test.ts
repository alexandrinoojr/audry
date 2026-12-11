import { describe, expect, it } from 'vitest';
import { decideSlidingWindow } from '../src/shared/rate-limit/sliding-window';
import { FakeClock } from './fakes/fake-clock';
import { InMemoryRateLimitStore } from './fakes/in-memory-rate-limit-store';

describe('decideSlidingWindow (janela deslizante pura)', () => {
  it('permite até o limite exato e acrescenta o pedido atual', () => {
    const outcome = decideSlidingWindow([1_000, 2_000], 3_000, 3, 60);

    expect(outcome.decision).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(outcome.remainingHits).toEqual([1_000, 2_000, 3_000]);
  });

  it('nega o pedido além do limite e diz quanto falta para o mais antigo sair', () => {
    const outcome = decideSlidingWindow([1_000, 2_000], 3_000, 2, 60);

    expect(outcome.decision).toEqual({ allowed: false, retryAfterSeconds: 58 });
    expect(outcome.remainingHits).toEqual([1_000, 2_000]);
  });

  it('descarta carimbos fora da janela (o do limite exato já saiu)', () => {
    const outcome = decideSlidingWindow([0, 59_999, 60_000], 120_000, 2, 60);

    expect(outcome.decision.allowed).toBe(true);
    expect(outcome.remainingHits).toEqual([120_000]);
  });

  it('nunca pede espera menor que 1 s e não muda a lista recebida', () => {
    const hits = [60_500, 1_000];
    const outcome = decideSlidingWindow(hits, 60_999, 2, 60);

    expect(outcome.decision).toEqual({ allowed: false, retryAfterSeconds: 1 });
    expect(hits).toEqual([60_500, 1_000]);
  });

  it('recusa limite ou janela que não sejam inteiros positivos, citando o valor', () => {
    expect(() => decideSlidingWindow([], 0, 0, 60)).toThrow(
      'limit = 0; expected a positive integer',
    );
    expect(() => decideSlidingWindow([], 0, 5, 1.5)).toThrow('windowSeconds = 1.5');
  });
});

describe('InMemoryRateLimitStore com FakeClock', () => {
  it('o 6º pedido na mesma hora é negado com Retry-After certo e a vaga volta quando a janela passa', async () => {
    const clock = new FakeClock();
    const store = new InMemoryRateLimitStore(clock);
    for (let index = 0; index < 5; index += 1) {
      expect((await store.hit('k', 5, 3600)).allowed).toBe(true);
      clock.advanceSeconds(60);
    }

    expect(await store.hit('k', 5, 3600)).toEqual({ allowed: false, retryAfterSeconds: 3300 });
    clock.advanceSeconds(3300);
    expect((await store.hit('k', 5, 3600)).allowed).toBe(true);
  });

  it('pedido negado não conta: a espera não cresce com insistência', async () => {
    const clock = new FakeClock();
    const store = new InMemoryRateLimitStore(clock);
    await store.hit('k', 1, 600);
    clock.advanceSeconds(100);
    await store.hit('k', 1, 600);
    clock.advanceSeconds(100);

    expect(await store.hit('k', 1, 600)).toEqual({ allowed: false, retryAfterSeconds: 400 });
  });

  it('chaves diferentes têm contadores separados', async () => {
    const store = new InMemoryRateLimitStore();
    await store.hit('a', 1, 60);

    expect((await store.hit('b', 1, 60)).allowed).toBe(true);
    expect((await store.hit('a', 1, 60)).allowed).toBe(false);
  });
});
