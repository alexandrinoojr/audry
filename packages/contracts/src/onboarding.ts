import { z } from 'zod';

/** Tipos de cardápio aceitos (iguais ao CHECK ck_stores_menu_type do banco). */
export const MENU_TYPES = ['burger', 'acai', 'meal_box', 'pizza', 'snack_bar', 'other'] as const;

export type MenuType = (typeof MENU_TYPES)[number];

/** Canais de venda, na ordem em que aparecem no passo 1 (iFood, WhatsApp, Balcão). */
export const SALES_CHANNELS = ['ifood', 'whatsapp', 'counter'] as const;

export type SalesChannel = (typeof SALES_CHANNELS)[number];

export const STORE_NAME_MAX_LENGTH = 60;
export const STORE_CITY_MAX_LENGTH = 80;

/**
 * Canais marcados no cadastro. Nenhum vem marcado nem travado (D-02); a regra "pelo menos um" é
 * do Zod (não do banco) e o erro aponta para `channels`, para o front mostrar no grupo certo.
 * Exemplo: StoreChannelsSchema.parse({ ifood: true, whatsapp: false, counter: false })
 */
export const StoreChannelsSchema = z
  .strictObject({ ifood: z.boolean(), whatsapp: z.boolean(), counter: z.boolean() })
  .refine((channels) => channels.ifood || channels.whatsapp || channels.counter, {
    message: 'at least one sales channel must be true',
  });

export type StoreChannels = z.infer<typeof StoreChannelsSchema>;

/**
 * Corpo de `POST /api/v1/onboarding` (passo 1 do cadastro), o mesmo no formulário do app e na
 * rota da API. `strictObject`: e-mail, nome do dono ou `profileId` no corpo são recusados
 * (T-01-38); a identidade vem sempre do JWT verificado.
 * Exemplo: StoreProfileInputSchema.parse({ name: 'Hamburgueria do Bairro', city: 'Campinas', menuType: 'burger', channels })
 */
export const StoreProfileInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(STORE_NAME_MAX_LENGTH),
  city: z.string().trim().min(1).max(STORE_CITY_MAX_LENGTH),
  menuType: z.enum(MENU_TYPES),
  channels: StoreChannelsSchema,
});

export type StoreProfileInput = z.infer<typeof StoreProfileInputSchema>;

/**
 * Resposta 201 de `POST /api/v1/onboarding`: só o id e o nome da loja criada.
 * Exemplo: OnboardingCreatedSchema.parse({ store: { id, name: 'Hamburgueria do Bairro' } })
 */
export const OnboardingCreatedSchema = z.strictObject({
  store: z.strictObject({ id: z.uuid(), name: z.string().min(1) }),
});

export type OnboardingCreated = z.infer<typeof OnboardingCreatedSchema>;
