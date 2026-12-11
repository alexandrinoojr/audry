/**
 * Fake nomeado de `window.matchMedia` (o jsdom não implementa). Responde `matches: true` só para
 * as consultas ligadas. Exemplo: new FakeMatchMedia().enable('(display-mode: standalone)').install(window)
 */
export class FakeMatchMedia {
  private readonly matchingQueries = new Set<string>();

  enable(query: string): this {
    this.matchingQueries.add(query);
    return this;
  }

  install(target: Window): this {
    Object.defineProperty(target, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => this.buildList(query),
    });
    return this;
  }

  private buildList(query: string): MediaQueryList {
    const list: MediaQueryList = {
      matches: this.matchingQueries.has(query),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    };
    return list;
  }
}
