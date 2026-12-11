// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import siteScript from '../public/site.js?raw';

// site.js (UI-SPEC A, SITE-02): até 2 KB, marca data-play quando o bloco entra na tela e conta
// o número até data-value; com movimento reduzido não toca em nada. Os navegadores reais
// ficam de fora: IntersectionObserver, matchMedia e requestAnimationFrame são fakes nomeados.

const MAX_SCRIPT_BYTES = 2048;
const FRAME_MS = 16;

/** Guarda os blocos observados e deixa o teste dizer quando eles entram na tela. */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly observed: Element[] = [];

  constructor(private readonly callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.push(target);
  }

  unobserve(target: Element): void {
    this.observed.splice(this.observed.indexOf(target), 1);
  }

  enterViewport(target: Element): void {
    const entry = { isIntersecting: true, target } as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

/** Relógio de quadros: roda os callbacks pendentes avançando 16 ms por quadro. */
class FakeFrameClock {
  private pending: FrameRequestCallback[] = [];
  private now = 0;

  request = (callback: FrameRequestCallback): number => {
    this.pending.push(callback);
    return this.pending.length;
  };

  runFor(totalMs: number): void {
    for (let elapsed = 0; elapsed <= totalMs && this.pending.length > 0; elapsed += FRAME_MS) {
      const callbacks = this.pending;
      this.pending = [];
      this.now += FRAME_MS;
      for (const callback of callbacks) callback(this.now);
    }
  }
}

function fakeMotionPreference(reduce: boolean): (query: string) => MediaQueryList {
  return (query) =>
    ({ matches: reduce && query.includes('reduce'), media: query }) as MediaQueryList;
}

const BLOCK_HTML =
  '<div data-animate id="achados"><p data-value="1558">R$ 1.558</p></div>' +
  '<div data-animate data-play id="hero"><p data-value="1558">R$ 1.558</p></div>';

function runSiteScript(): void {
  new Function(siteScript)();
}

function visibleText(id: string): string {
  return (document.querySelector(`#${id} [data-value]`)?.textContent ?? '').replaceAll(' ', ' ');
}

describe('public/site.js', () => {
  let clock: FakeFrameClock;
  let initialHtml: string;

  beforeEach(() => {
    FakeIntersectionObserver.instances = [];
    clock = new FakeFrameClock();
    document.body.innerHTML = BLOCK_HTML;
    initialHtml = document.body.innerHTML;
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    vi.stubGlobal('requestAnimationFrame', clock.request);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tem até 2 KB e nunca insere HTML', () => {
    expect(new TextEncoder().encode(siteScript).byteLength).toBeLessThanOrEqual(MAX_SCRIPT_BYTES);
    expect(siteScript).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  });

  it('marca data-play quando o bloco entra na tela e conta até R$ 1.558', () => {
    vi.stubGlobal('matchMedia', fakeMotionPreference(false));
    runSiteScript();
    const block = document.getElementById('achados') as Element;
    expect(block.hasAttribute('data-play')).toBe(false);
    FakeIntersectionObserver.instances[0]?.enterViewport(block);
    expect(block.hasAttribute('data-play')).toBe(true);
    clock.runFor(32);
    expect(visibleText('achados')).not.toBe('R$ 1.558');
    clock.runFor(1500);
    expect(visibleText('achados')).toBe('R$ 1.558');
  });

  it('o bloco que já vem com data-play (hero) conta ao carregar, sem observar', () => {
    vi.stubGlobal('matchMedia', fakeMotionPreference(false));
    runSiteScript();
    expect(FakeIntersectionObserver.instances[0]?.observed.map((el) => el.id)).toEqual(['achados']);
    clock.runFor(1500);
    expect(visibleText('hero')).toBe('R$ 1.558');
  });

  it('com movimento reduzido não observa, não marca e não mexe no número', () => {
    vi.stubGlobal('matchMedia', fakeMotionPreference(true));
    runSiteScript();
    clock.runFor(1500);
    expect(FakeIntersectionObserver.instances).toHaveLength(0);
    expect(document.getElementById('achados')?.hasAttribute('data-play')).toBe(false);
    expect(document.body.innerHTML).toBe(initialHtml);
  });

  it('sem IntersectionObserver o estado final do HTML fica como está', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    vi.stubGlobal('matchMedia', fakeMotionPreference(false));
    runSiteScript();
    clock.runFor(1500);
    expect(document.body.innerHTML).toBe(initialHtml);
  });
});
