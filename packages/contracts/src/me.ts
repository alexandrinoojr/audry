import { z } from 'zod';

/**
 * Resposta de `GET /api/v1/me`: quem está logado, a loja resumida (ou null antes do cadastro) e o
 * token CSRF ligado à sessão, que o front guarda só em memória. Nunca traz token de sessão.
 * A plan 01-11 amplia com `nextStep`.
 * Exemplo: MeResponseSchema.parse({ user: { id, email }, store: null, csrfToken: 'abc' })
 */
export const MeResponseSchema = z.strictObject({
  user: z.strictObject({
    id: z.uuid(),
    email: z.email(),
  }),
  store: z
    .strictObject({
      id: z.uuid(),
      name: z.string().min(1),
    })
    .nullable(),
  csrfToken: z.string().min(1),
});

export type MeResponse = z.infer<typeof MeResponseSchema>;
