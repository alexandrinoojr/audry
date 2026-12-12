import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { onboardingRedirectTarget } from '../src/features/session/onboarding-step-path';
import { messages } from '../src/lib/messages';
import {
  apiErrorBody,
  FakeApiFetch,
  meBody,
  REFERENCE_PLANS_BODY,
  TEST_STORE,
} from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

function fakeWith(nextStep: 'store' | 'plan' | 'promotions' | 'home'): FakeApiFetch {
  const store = nextStep === 'store' ? null : TEST_STORE;
  return new FakeApiFetch()
    .on('GET /me', { status: 200, body: meBody('csrf', { store, nextStep }) })
    .on(`GET /stores/${TEST_STORE.id}`, { status: 500 })
    .on('GET /reference/ifood-plans', { status: 200, body: REFERENCE_PLANS_BODY });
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

  it('plano já gravado (promotions) em /cadastro/2 fica: dá para rever o plano', async () => {
    const { router } = renderApp('/cadastro/2', fakeWith('promotions'));

    expect(await screen.findByRole('heading', { name: messages.planStep.title })).toBeDefined();
    expect(router.state.location.pathname).toBe('/cadastro/2');
  });

  it('cadastro em aberto com loja: /cadastro/1 fica ("Voltar ao passo anterior")', async () => {
    const { router } = renderApp('/cadastro/1', fakeWith('plan'));

    expect(await screen.findByRole('heading', { name: messages.storeStep.title })).toBeDefined();
    expect(router.state.location.pathname).toBe('/cadastro/1');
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
    ['/cadastro/2', 'store', '/cadastro/1'],
    ['/cadastro/2', 'home', '/'],
    ['/cadastro/1', 'plan', null],
    ['/cadastro/2', 'plan', null],
    ['/minha-loja', 'plan', '/cadastro/2'],
    ['/cadastro/2', 'promotions', null],
    ['/cadastro/3', 'plan', null],
    ['/cadastro/3', 'promotions', null],
    ['/minha-loja', 'promotions', '/cadastro/3'],
    // Plan 01-13: com o cadastro em aberto, a Início deixa de ser tela de passo.
    ['/', 'promotions', '/cadastro/3'],
    ['/', 'plan', '/cadastro/2'],
    ['/cadastro/3', 'store', '/cadastro/1'],
    ['/cadastro/3', 'home', '/'],
  ] as const)('%s com %s → %s', (pathname, step, target) => {
    expect(onboardingRedirectTarget(pathname, step)).toBe(target);
  });
});
