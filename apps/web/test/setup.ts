import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { FakeMatchMedia } from './fakes/fake-match-media';

// Testes independentes (F.I.R.S.T.): DOM limpo e matchMedia sem modo instalado a cada teste.
// Arquivos com `@vitest-environment node` (ui-guard) não têm window: nada a preparar.
const hasDom = typeof window !== 'undefined';

beforeEach(() => {
  if (hasDom) new FakeMatchMedia().install(window);
});

afterEach(() => {
  if (hasDom) cleanup();
});
