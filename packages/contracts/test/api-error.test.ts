import { describe, expect, it } from 'vitest';
import { ApiErrorBodySchema } from '../src/api-error';

describe('ApiErrorBodySchema', () => {
  it('aceita { error: { code, traceId } }', () => {
    const result = ApiErrorBodySchema.safeParse({ error: { code: 'NOT_FOUND', traceId: 't-1' } });

    expect(result.success).toBe(true);
  });

  it('aceita fields e message opcionais', () => {
    const body = {
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Confira os campos',
        traceId: 't',
        fields: { name: 'obrigatorio' },
      },
    };

    expect(ApiErrorBodySchema.safeParse(body).success).toBe(true);
  });

  it('recusa campo extra dentro de error (strictObject)', () => {
    const body = { error: { code: 'NOT_FOUND', traceId: 't', stack: 'Error: interno' } };

    expect(ApiErrorBodySchema.safeParse(body).success).toBe(false);
  });

  it('recusa campo extra no topo (strictObject)', () => {
    const body = { error: { code: 'NOT_FOUND', traceId: 't' }, debug: true };

    expect(ApiErrorBodySchema.safeParse(body).success).toBe(false);
  });

  it('recusa code fora do formato CONSTANTE_MAIUSCULA', () => {
    const body = { error: { code: 'not-found', traceId: 't' } };

    expect(ApiErrorBodySchema.safeParse(body).success).toBe(false);
  });

  it('recusa traceId vazio', () => {
    expect(
      ApiErrorBodySchema.safeParse({ error: { code: 'NOT_FOUND', traceId: '' } }).success,
    ).toBe(false);
  });
});
