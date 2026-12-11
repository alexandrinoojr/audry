import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../lib/api-error';

const MAX_RETRIES = 2;
const STALE_TIME_MS = 30_000;

// Erro 4xx é resposta definitiva (sessão, permissão, validação): repetir só atrasa a tela.
function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < MAX_RETRIES;
}

/**
 * Cria o QueryClient do app (um por carga de página; o logout chama `clear()`).
 * Exemplo: const queryClient = createAppQueryClient();
 */
export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: STALE_TIME_MS },
      mutations: { retry: false },
    },
  });
}
