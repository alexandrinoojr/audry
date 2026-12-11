import { z } from 'zod';
import { IfoodPlanViewSchema } from './ifood-plan';
import { MENU_TYPES } from './onboarding';

/**
 * Resposta de `GET /api/v1/stores/:storeId`: o resumo da loja que a Início e Minha loja mostram.
 * `onboardingCompletedAt` é ISO 8601 em UTC, ou null com o cadastro em aberto. `ifoodPlan` é o
 * plano vigente hoje (São Paulo), ou null com o plano "a confirmar" (D-08). `campaignCount` é
 * quantas promoções a loja tem cadastradas (linha "Promoções" da Início, CONTA-08).
 * Exemplo: StoreSummarySchema.parse({ id, name, city, menuType: 'burger', channels, onboardingCompletedAt: null, ifoodPlan: null, campaignCount: 0 })
 */
export const StoreSummarySchema = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1),
  city: z.string().min(1),
  menuType: z.enum(MENU_TYPES),
  channels: z.strictObject({ ifood: z.boolean(), whatsapp: z.boolean(), counter: z.boolean() }),
  onboardingCompletedAt: z.iso.datetime().nullable(),
  ifoodPlan: IfoodPlanViewSchema.nullable(),
  campaignCount: z.int().min(0),
});

export type StoreSummary = z.infer<typeof StoreSummarySchema>;
