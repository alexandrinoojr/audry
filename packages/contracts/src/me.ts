import { z } from 'zod';

/**
 * Próxima tela do cadastro para a sessão: `store` (sem loja → /cadastro/1), `plan` (loja criada
 * sem plano, cadastro não concluído → /cadastro/2), `promotions` (plano informado, cadastro não
 * concluído → /cadastro/3) ou `home` (cadastro concluído → /).
 */
export const ONBOARDING_STEPS = ['store', 'plan', 'promotions', 'home'] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/**
 * Resposta de `GET /api/v1/me`: quem está logado, a loja resumida (ou null antes do cadastro), o
 * próximo passo do cadastro e o token CSRF ligado à sessão, que o front guarda só em memória.
 * Nunca traz token de sessão. `fullName` e `avatarUrl` vêm do JWT verificado e só aparecem quando
 * existem; a foto só sai se o host for lh3.googleusercontent.com.
 * Exemplo: MeResponseSchema.parse({ user: { id, email }, store: null, nextStep: 'store', csrfToken: 'abc' })
 */
export const MeResponseSchema = z.strictObject({
  user: z.strictObject({
    id: z.uuid(),
    email: z.email(),
    fullName: z.string().min(1).max(120).optional(),
    avatarUrl: z.url({ protocol: /^https$/, hostname: /^lh3\.googleusercontent\.com$/ }).optional(),
  }),
  store: z
    .strictObject({
      id: z.uuid(),
      name: z.string().min(1),
    })
    .nullable(),
  nextStep: z.enum(ONBOARDING_STEPS),
  csrfToken: z.string().min(1),
});

export type MeResponse = z.infer<typeof MeResponseSchema>;
