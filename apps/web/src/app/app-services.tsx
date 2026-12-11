import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, type ReactNode, useContext } from 'react';
import type { ApiClient } from '../lib/api-client';

// Injeção de dependência do app (CLAUDE.md): o cliente HTTP chega aos hooks por contexto, e os
// testes montam o mesmo provedor com um cliente ligado ao FakeApiFetch.
const ApiClientContext = createContext<ApiClient | null>(null);

export interface AppProvidersProps {
  readonly apiClient: ApiClient;
  readonly queryClient: QueryClient;
  readonly children: ReactNode;
}

/**
 * Provedores do app: TanStack Query e o cliente HTTP único.
 * Exemplo: <AppProviders apiClient={api} queryClient={qc}><RouterProvider router={router} /></AppProviders>
 */
export function AppProviders({ apiClient, queryClient, children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={apiClient}>{children}</ApiClientContext>
    </QueryClientProvider>
  );
}

/** Cliente HTTP do app; lança erro se usado fora de `AppProviders`. Exemplo: const api = useApiClient(); */
export function useApiClient(): ApiClient {
  const apiClient = useContext(ApiClientContext);
  if (apiClient === null) {
    throw new Error('useApiClient chamado fora de <AppProviders>; esperado o provedor na raiz.');
  }
  return apiClient;
}
