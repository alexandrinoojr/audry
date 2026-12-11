import { describe, expect, it } from 'vitest';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  RateLimitedError,
  UnauthorizedError,
  ValidationError,
} from '../src/shared/errors';

describe('AppError e filhas', () => {
  it.each([
    { error: new NotFoundError('x'), code: 'NOT_FOUND', status: 404 },
    { error: new ValidationError({}, 'x'), code: 'VALIDATION_FAILED', status: 422 },
    { error: new UnauthorizedError('SESSION_EXPIRED', 'x'), code: 'SESSION_EXPIRED', status: 401 },
    { error: new ForbiddenError('x'), code: 'FORBIDDEN', status: 403 },
    { error: new ConflictError('STORE_EXISTS', 'x'), code: 'STORE_EXISTS', status: 409 },
    { error: new RateLimitedError(10, 'x'), code: 'RATE_LIMITED', status: 429 },
  ])('$code → status $status', ({ error, code, status }) => {
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe(code);
    expect(error.status).toBe(status);
  });

  it('guarda a mensagem interna e o nome da classe para depuração', () => {
    const error = new NotFoundError('store 42 não encontrada; esperado id de loja do usuário');

    expect(error.message).toContain('store 42');
    expect(error.name).toBe('NotFoundError');
  });

  it('ValidationError e RateLimitedError carregam fields e retryAfterSeconds', () => {
    expect(new ValidationError({ name: 'obrigatorio' }, 'x').fields).toEqual({
      name: 'obrigatorio',
    });
    expect(new RateLimitedError(30, 'x').retryAfterSeconds).toBe(30);
  });
});
