import { type RenderResult, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '../src/app/app-services';
import { createAppQueryClient } from '../src/app/query-client';
import { APP_ROUTES } from '../src/app/router';
import { type ApiClient, createApiClient, type SessionLossReason } from '../src/lib/api-client';
import { FakeApiFetch } from './fakes/fake-api-fetch';

export interface RenderedApp {
  readonly view: RenderResult;
  readonly router: ReturnType<typeof createMemoryRouter>;
  readonly apiClient: ApiClient;
  readonly fake: FakeApiFetch;
  readonly lostReasons: SessionLossReason[];
}

/**
 * Monta o app de verdade (rotas, TanStack Query e api-client) sobre o FakeApiFetch e um router
 * em memória. Exemplo: const app = renderApp('/entrar?erro=oauth_cancelled', fake);
 */
export function renderApp(initialPath: string, fake = new FakeApiFetch()): RenderedApp {
  const lostReasons: SessionLossReason[] = [];
  const apiClient = createApiClient({
    fetchImpl: fake.fetch,
    onSessionLost: (reason) => lostReasons.push(reason),
  });
  // Sem novas tentativas nos testes: o erro aparece na hora (a regra de retry tem teste próprio).
  // O resto do padrão do app (staleTime) continua: setDefaultOptions troca o objeto inteiro, e
  // sem o staleTime cada guarda nova que monta o useMe buscaria o /me de novo, o que o app real
  // não faz (plan 01-11).
  const queryClient = createAppQueryClient();
  const appQueryDefaults = queryClient.getDefaultOptions().queries;
  queryClient.setDefaultOptions({ queries: { ...appQueryDefaults, retry: false } });
  const router = createMemoryRouter(APP_ROUTES, { initialEntries: [initialPath] });
  const view = render(
    <AppProviders apiClient={apiClient} queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { view, router, apiClient, fake, lostReasons };
}
