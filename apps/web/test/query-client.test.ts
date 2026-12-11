import { describe, expect, it } from 'vitest';
import { createAppQueryClient } from '../src/app/query-client';
import { ApiError } from '../src/lib/api-error';

type RetryRule = (failureCount: number, error: Error) => boolean;

function retryRule(): RetryRule {
  const retry = createAppQueryClient().getDefaultOptions().queries?.retry;
  if (typeof retry !== 'function') throw new Error(`retry esperado como função, veio ${retry}`);
  return retry as RetryRule;
}

describe('createAppQueryClient', () => {
  it('não repete erro 4xx (sessão, permissão, validação)', () => {
    expect(retryRule()(0, new ApiError(401, 'UNAUTHENTICATED'))).toBe(false);
    expect(retryRule()(0, new ApiError(422, 'VALIDATION_FAILED'))).toBe(false);
  });

  it('repete até 2 vezes erro de rede ou 5xx', () => {
    expect(retryRule()(0, new ApiError(0, 'NETWORK_ERROR'))).toBe(true);
    expect(retryRule()(1, new ApiError(503, 'AUTH_UNAVAILABLE'))).toBe(true);
    expect(retryRule()(2, new ApiError(503, 'AUTH_UNAVAILABLE'))).toBe(false);
  });

  it('mutações nunca repetem sozinhas', () => {
    expect(createAppQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});
