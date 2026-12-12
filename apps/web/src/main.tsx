import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './app/app-services';
import { createAppQueryClient } from './app/query-client';
import { createAppRouter } from './app/router';
import { createSessionLostHandler } from './app/session-lost';
import { createApiClient } from './lib/api-client';

const queryClient = createAppQueryClient();
const router = createAppRouter();
const apiClient = createApiClient({
  // Função própria: o fetch do navegador chamado como método de outro objeto dá Illegal invocation.
  fetchImpl: (input, init) => fetch(input, init),
  // Renovação recusada (refresh vencido ou revogado): limpa tudo que é da sessão e volta ao login.
  onSessionLost: createSessionLostHandler({
    queryClient,
    clearCsrfToken: () => apiClient.clearCsrfToken(),
    navigate: (path) => void router.navigate(path, { replace: true }),
  }),
});

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Elemento #root ausente em index.html; esperado <div id="root"></div>.');
}

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders apiClient={apiClient} queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
