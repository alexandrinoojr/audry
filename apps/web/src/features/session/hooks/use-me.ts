import type { MeResponse } from '@audry/contracts/me';
import { type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { fetchMe, ME_QUERY_KEY } from '../api/me-api';

/**
 * Sessão atual pelo TanStack Query (chave `['me']`). Erro 401 = sem sessão.
 * Exemplo: const me = useMe(); if (me.isSuccess) me.data.user.email
 */
export function useMe(): UseQueryResult<MeResponse, Error> {
  const apiClient = useApiClient();
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => fetchMe(apiClient) });
}
