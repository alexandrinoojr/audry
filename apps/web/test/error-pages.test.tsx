import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { RouteErrorBoundary } from '../src/app/errors/RouteErrorBoundary';
import { storeAccessErrorKind } from '../src/app/errors/store-access-error';
import { createSessionLostHandler, SESSION_ENDED_PATH } from '../src/app/session-lost';
import { ApiError } from '../src/lib/api-error';
import { messages } from '../src/lib/messages';
import { apiErrorBody, FakeApiFetch, meBody, TEST_STORE } from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

const STORE_ROUTE = `GET /stores/${TEST_STORE.id}`;
const { global } = messages;

function sessionWithStore(storeStatus: number): FakeApiFetch {
  return new FakeApiFetch()
    .on('GET /me', { status: 200, body: meBody('csrf', { store: TEST_STORE, nextStep: 'home' }) })
    .on(STORE_ROUTE, { status: storeStatus, body: apiErrorBody('NOT_FOUND') });
}

/** Página que sempre quebra ao renderizar (o erro de renderização do UI-SPEC G). */
function BrokenPage(): never {
  throw new Error('render failed on purpose in the test; expected the route error boundary');
}

/** Router mínimo com uma rota que falha do jeito pedido e o boundary com reloader gravado. */
function renderFailingRoute(failure: () => never) {
  const reloads: string[] = [];
  const router = createMemoryRouter(
    [
      {
        path: '/',
        loader: failure,
        element: <p>nunca aparece</p>,
        errorElement: <RouteErrorBoundary onReload={() => reloads.push('reload')} />,
      },
    ],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);
  return reloads;
}

function expectNotFoundScreen(): void {
  const heading = screen.getByRole('heading', { level: 1, name: global.notFound });
  const back = screen.getByRole('link', { name: global.backHome });

  expect(document.activeElement).toBe(heading);
  expect(back.getAttribute('href')).toBe('/');
}

describe('404: rota desconhecida e loja de outra pessoa (T-01-48)', () => {
  it('rota desconhecida mostra "Não achamos essa página." com "Voltar ao início"', async () => {
    renderApp('/rota-que-nao-existe', sessionWithStore(200));
    await screen.findByRole('heading', { level: 1, name: global.notFound });

    expectNotFoundScreen();
    expect(document.title).toBe(`${global.notFound} — Audry`);
    expect(
      screen.getAllByRole('button', { name: messages.account.signOut }).length,
    ).toBeGreaterThan(0);
  });

  it('rota desconhecida sem sessão leva ao login, sem revelar nada', async () => {
    const signedOut = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('UNAUTHENTICATED') })
      .on('POST /auth/refresh', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });
    const app = renderApp('/rota-que-nao-existe', signedOut);

    await waitFor(() => expect(app.router.state.location.pathname).toBe('/entrar'));
  });

  it('GET da loja com 404 na Início mostra a MESMA tela, dentro da casca', async () => {
    renderApp('/', sessionWithStore(404));
    await screen.findByRole('heading', { level: 1, name: global.notFound });

    expectNotFoundScreen();
    expect(within(screen.getByRole('main')).queryByText(messages.home.title)).toBeNull();
    expect(screen.getAllByRole('navigation', { name: messages.shell.navLabel }).length).toBe(2);
  });

  it('GET da loja com 404 em Minha loja mostra a mesma tela', async () => {
    renderApp('/minha-loja', sessionWithStore(404));
    await screen.findByRole('heading', { level: 1, name: global.notFound });

    expectNotFoundScreen();
    expect(screen.queryByRole('heading', { level: 1, name: messages.myStore.title })).toBeNull();
  });

  it('GET da loja com 403 mostra "Você não tem acesso a essa loja."', async () => {
    renderApp('/minha-loja', sessionWithStore(403));

    expect(await screen.findByRole('heading', { level: 1, name: global.forbidden })).toBeDefined();
    expect(screen.getByRole('link', { name: global.backHome }).getAttribute('href')).toBe('/');
  });
});

describe('RouteErrorBoundary (UI-SPEC G)', () => {
  it('erro de renderização: "Algo deu errado aqui. Tente de novo." e "Recarregar a página"', async () => {
    const reloads: string[] = [];
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <BrokenPage />,
          errorElement: <RouteErrorBoundary onReload={() => reloads.push('reload')} />,
        },
      ],
      { initialEntries: ['/'] },
    );
    render(<RouterProvider router={router} />);
    fireEvent.click(await screen.findByRole('button', { name: global.reload }));

    expect(screen.getByRole('heading', { level: 1, name: global.renderError })).toBeDefined();
    expect(screen.queryByText(/render failed/)).toBeNull();
    expect(reloads).toEqual(['reload']);
  });

  it('resposta 404 do router vira a tela de 404', async () => {
    renderFailingRoute(() => {
      throw new Response(null, { status: 404 });
    });

    expect(await screen.findByRole('heading', { level: 1, name: global.notFound })).toBeDefined();
  });

  it('resposta 403 do router vira a tela de 403', async () => {
    renderFailingRoute(() => {
      throw new Response(null, { status: 403 });
    });

    expect(await screen.findByRole('heading', { level: 1, name: global.forbidden })).toBeDefined();
  });
});

describe('storeAccessErrorKind', () => {
  it.each([
    [new ApiError(404, 'NOT_FOUND'), 'not-found'],
    [new ApiError(403, 'FORBIDDEN'), 'forbidden'],
    [new ApiError(500, 'INTERNAL_ERROR'), null],
    [new ApiError(0, 'NETWORK_ERROR'), null],
    [new Error('qualquer'), null],
    [null, null],
  ])('%s → %s', (error, kind) => {
    expect(storeAccessErrorKind(error)).toBe(kind);
  });
});

describe('sessão perdida (onSessionLost, T-01-49)', () => {
  it('limpa o cache e o CSRF e vai a /entrar?aviso=sessao', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['me'], { user: { email: 'dono@exemplo.com' } });
    const calls: string[] = [];
    const handle = createSessionLostHandler({
      queryClient,
      clearCsrfToken: () => calls.push('csrf'),
      navigate: (path) => calls.push(path),
    });
    handle();

    expect(queryClient.getQueryData(['me'])).toBeUndefined();
    expect(calls).toEqual(['csrf', SESSION_ENDED_PATH]);
  });

  it('/entrar?aviso=sessao mostra "Sua sessão acabou. Entre de novo."', async () => {
    renderApp(SESSION_ENDED_PATH);

    expect(await screen.findByText(messages.login.sessionEnded)).toBeDefined();
  });
});
