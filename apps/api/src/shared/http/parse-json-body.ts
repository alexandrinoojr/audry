import type { Context } from 'hono';
import type { z } from 'zod';
import { BadRequestError, ValidationError } from '../errors';

// Mensagem pública por campo; o detalhe do Zod fica só na mensagem interna.
const INVALID_FIELD_MESSAGE = 'Confira este campo.';

/**
 * Lê o corpo JSON e valida com um schema Zod `.strict()`. JSON ilegível → 400 MALFORMED_JSON;
 * schema reprovado → 422 VALIDATION_FAILED com os campos (o valor recebido nunca volta na resposta).
 * Exemplo: const { email } = await parseJsonBody(c, EmailCodeRequestSchema);
 */
export async function parseJsonBody<Schema extends z.ZodType>(
  c: Context,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const raw: unknown = await c.req.json().catch(() => {
    throw new BadRequestError(
      'MALFORMED_JSON',
      'request body is not valid JSON; expected an object',
    );
  });
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const fields = Object.fromEntries(
    parsed.error.issues.map((issue) => [issue.path.join('.') || '(body)', INVALID_FIELD_MESSAGE]),
  );
  throw new ValidationError(fields, `body failed schema: ${Object.keys(fields).join(', ')}`);
}
