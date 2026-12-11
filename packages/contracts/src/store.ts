import { z } from 'zod';
import { MENU_TYPES } from './onboarding';

/**
 * Resposta de `GET /api/v1/stores/:storeId`: o resumo da loja que a Início e Minha loja mostram.
 * `onboardingCompletedAt` é ISO 8601 em UTC, ou null com o cadastro em aberto. As plans 01-12 e
 * 01-13 acrescentam o plano e as promoções.
 * Exemplo: StoreSummarySchema.parse({ id, name, city, menuType: 'burger', channels, onboardingCompletedAt: null })
 */
export const StoreSummarySchema = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1),
  city: z.string().min(1),
  menuType: z.enum(MENU_TYPES),
  channels: z.strictObject({ ifood: z.boolean(), whatsapp: z.boolean(), counter: z.boolean() }),
  onboardingCompletedAt: z.iso.datetime().nullable(),
});

export type StoreSummary = z.infer<typeof StoreSummarySchema>;
