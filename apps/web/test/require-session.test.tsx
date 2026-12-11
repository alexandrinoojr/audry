import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { messages } from '../src/lib/messages';
import { apiErrorBody, FakeApiFetch, meBody, TEST_STORE } from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

describe('RequireSession', () => {
  it('sem sessão vai para /entrar com o caminho atual no next', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('UNAUTHENTICATED') })
      .on('POST /auth/refresh', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });
    const { router, lostReasons } = renderApp('/', fake);

    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'));
    expect(router.state.location.search).toBe('?next=%2F');
    expect(lostReasons).toEqual([]);
  });

  it('com sessão mostra a área logada e guarda o CSRF do /me', async () => {
    const session = { store: TEST_STORE, nextStep: 'home' } as const;
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 200, body: meBody('csrf-da-sessao', session) })
      .on('POST /auth/logout', { status: 204 });
    const { apiClient } = renderApp('/', fake);

    expect(await screen.findByRole('heading', { name: messages.home.title })).toBeDefined();
    await apiClient.request('/auth/logout', { method: 'POST', body: {} });
    expect(fake.calls.at(-1)?.headers.get('x-csrf-token')).toBe('csrf-da-sessao');
  });

  it('falha de rede mostra o erro com "Tentar de novo"', async () => {
    const fake = new FakeApiFetch().on('GET /me', { status: 500 });
    renderApp('/', fake);

    expect((await screen.findByRole('alert')).textContent).toBe(messages.global.offline);
    expect(screen.getByRole('button', { name: messages.global.retry })).toBeDefined();
  });
});
