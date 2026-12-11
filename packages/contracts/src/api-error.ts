import { z } from 'zod';

/**
 * Envelope único de erro da API (web ↔ api). Só código estável, mensagem pública opcional,
 * erros por campo e o traceId; nunca stack nem detalhe interno.
 * Exemplo: ApiErrorBodySchema.parse({ error: { code: 'NOT_FOUND', traceId: 'abc' } })
 */
export const ApiErrorBodySchema = z.strictObject({
  error: z.strictObject({
    code: z.string().regex(/^[A-Z][A-Z0-9_]+$/),
    message: z.string().optional(),
    fields: z.record(z.string(), z.string()).optional(),
    traceId: z.string().min(1),
  }),
});

export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
