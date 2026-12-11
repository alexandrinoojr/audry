import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { FakeMatchMedia } from './fakes/fake-match-media';

// Testes independentes (F.I.R.S.T.): DOM limpo e matchMedia sem modo instalado a cada teste.
beforeEach(() => {
  new FakeMatchMedia().install(window);
});

afterEach(() => {
  cleanup();
});
