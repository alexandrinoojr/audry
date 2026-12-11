import { vi } from 'vitest';

/** Uma chamada a `window.open`: endereço, alvo e recursos (ex.: 'noopener,noreferrer'). */
export interface RecordedWindowOpen {
  readonly url: string;
  readonly target: string;
  readonly features: string;
}

/**
 * Fake nomeado de `window.open` (abrir aba é I/O do navegador): grava as chamadas e não abre nada.
 * Exemplo: const opener = FakeWindowOpener.install(); ...; opener.calls[0]?.features; opener.restore()
 */
export class FakeWindowOpener {
  readonly calls: RecordedWindowOpen[] = [];
  private readonly spy = vi.spyOn(window, 'open').mockImplementation((url, target, features) => {
    this.calls.push({ url: String(url ?? ''), target: target ?? '', features: features ?? '' });
    return null;
  });

  static install(): FakeWindowOpener {
    return new FakeWindowOpener();
  }

  restore(): void {
    this.spy.mockRestore();
  }
}
