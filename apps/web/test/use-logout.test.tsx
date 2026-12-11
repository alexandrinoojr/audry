import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../src/app/app-services';
import { Alert } from '../src/components/ui/Alert';
import { Button } from '../src/components/ui/Button';
import { useLogout } from '../src/features/auth/hooks/use-logout';
import { createApiClient } from '../src/lib/api-client';
import { messages } from '../src/lib/messages';
import { apiErrorBody, FakeApiFetch } from './fakes/fake-api-fetch';

// Tela mínima com o botão "Sair da conta" ligado ao hook, como o cabeçalho do cadastro fará.
function SignOutProbe() {
  const logout = useLogout();
  return (
    <>
      {logout.errorMessage === null ? null : <Alert tone="error">{logout.errorMessage}</Alert>}
      <Button
        type="button"
        isLoading={logout.isLoading}
        loadingLabel={messages.account.signingOut}
        onClick={logout.signOut}
      >
        {messages.account.signOut}
      </Button>
    </>
  );
}

function renderSignOut(fake: FakeApiFetch) {
  const apiClient = createApiClient({ fetchImpl: fake.fetch, onSessionLost: () => undefined });
  apiClient.setCsrfToken('csrf-da-sessao');
  const queryClient = new QueryClient();
  queryClient.setQueryData(['me'], { user: { email: 'dono@exemplo.com' } });
  const router = createMemoryRouter(
    [
      { path: '/', element: <SignOutProbe /> },
      { path: '/entrar', element: <p>login</p> },
    ],
    { initialEntries: ['/'] },
  );
  render(
    <AppProviders apiClient={apiClient} queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { apiClient, queryClient, router };
}

function clickSignOut(): void {
  fireEvent.click(screen.getByRole('button', { name: messages.account.signOut }));
}

describe('useLogout', () => {
  it('chama o logout com CSRF, limpa o cache e o CSRF e vai para /entrar?aviso=saiu', async () => {
    const fake = new FakeApiFetch().on('POST /auth/logout', { status: 204 }, { status: 204 });
    const { apiClient, queryClient, router } = renderSignOut(fake);

    clickSignOut();

    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'));
    expect(router.state.location.search).toBe('?aviso=saiu');
    expect(fake.calls[0]?.headers.get('x-csrf-token')).toBe('csrf-da-sessao');
    expect(fake.calls[0]?.body).toEqual({});
    expect(queryClient.getQueryData(['me'])).toBeUndefined();
    await apiClient.request('/auth/logout', { method: 'POST', body: {} });
    expect(fake.calls[1]?.headers.has('x-csrf-token')).toBe(false);
  });

  it('fica em "Saindo…" durante a chamada e ignora o segundo toque', async () => {
    const fake = new FakeApiFetch();
    const pending = fake.hold('POST /auth/logout', { status: 204 });
    const { router } = renderSignOut(fake);

    clickSignOut();
    const loading = await screen.findByRole('button', { name: messages.account.signingOut });
    fireEvent.click(loading);
    pending.release();

    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'));
    expect(fake.count('POST /auth/logout')).toBe(1);
  });

  it('falha de rede mantém a sessão e o cache e mostra "Não deu para sair agora…"', async () => {
    const fake = new FakeApiFetch().on('POST /auth/logout', () =>
      Promise.reject(new TypeError('Failed to fetch')),
    );
    const { queryClient, router } = renderSignOut(fake);

    clickSignOut();

    expect((await screen.findByRole('alert')).textContent).toBe(messages.account.signOutFailed);
    expect(router.state.location.pathname).toBe('/');
    expect(queryClient.getQueryData(['me'])).toEqual({ user: { email: 'dono@exemplo.com' } });
  });

  it('401 no logout (sessão já encerrada) limpa e vai para o login', async () => {
    const fake = new FakeApiFetch()
      .on('POST /auth/logout', { status: 401, body: apiErrorBody('UNAUTHENTICATED') })
      .on('POST /auth/refresh', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });
    const { router } = renderSignOut(fake);

    clickSignOut();

    await waitFor(() => expect(router.state.location.search).toBe('?aviso=saiu'));
  });
});
