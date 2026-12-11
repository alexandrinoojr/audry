import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  onboardingRedirectTarget,
  onboardingStepPath,
} from '../src/features/session/onboarding-step-path';
import { messages } from '../src/lib/messages';
import { apiErrorBody, FakeApiFetch, meBody, TEST_STORE } from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

function fakeWith(nextStep: 'store' | 'plan' | 'home'): FakeApiFetch {
  const store = nextStep === 'store' ? null : TEST_STORE;
  return new FakeApiFetch()
    .on('GET /me', { status: 200, body: meBody('csrf', { store, nextStep }) })
    .on(`GET /stores/${TEST_STORE.id}`, { status: 500 });
}

describe('OnboardingRedirect (UI-SPEC, Rotas e guardas)', () => {
  it('nextStep store em / → /cadastro/1', async () => {
    const { router } = renderApp('/', fakeWith('store'));

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro/1'));
    expect(await screen.findByRole('heading', { name: messages.storeStep.title })).toBeDefined();
  });

  it('nextStep home em /cadastro/1 → /', async () => {
    const { router } = renderApp('/cadastro/1', fakeWith('home'));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByRole('heading', { name: messages.home.title })).toBeDefined();
  });

  it('cadastro em aberto com loja (plan) em /cadastro/1 → Início até o passo 2 existir', async () => {
    const { router } = renderApp('/cadastro/1', fakeWith('plan'));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('sem sessão → /entrar?next= com o caminho pedido', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('UNAUTHENTICATED') })
      .on('POST /auth/refresh', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });
    const { router } = renderApp('/cadastro/1', fake);

    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'));
    expect(router.state.location.search).toBe('?next=%2Fcadastro%2F1');
  });
});

describe('onboardingRedirectTarget', () => {
  it.each([
    ['/', 'store', '/cadastro/1'],
    ['/cadastro/1', 'store', null],
    ['/minha-loja', 'store', '/cadastro/1'],
    ['/cadastro/1', 'home', '/'],
    ['/', 'home', null],
    ['/minha-loja', 'home', null],
    ['/cadastro/1', 'plan', onboardingStepPath('plan')],
  ] as const)('%s com %s → %s', (pathname, step, target) => {
    expect(onboardingRedirectTarget(pathname, step)).toBe(target);
  });
});
