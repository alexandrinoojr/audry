import type { MenuType, StoreChannels } from '@audry/contracts/onboarding';
import { messages } from '../../lib/messages';

/** Campos do passo 1, na ordem da tela (a ordem decide qual recebe o foco primeiro). */
export const STORE_PROFILE_FIELDS = ['name', 'city', 'menuType', 'channels'] as const;

export type StoreProfileField = (typeof STORE_PROFILE_FIELDS)[number];

/** Mensagem do UI-SPEC por campo inválido. */
export type StoreProfileErrors = Partial<Record<StoreProfileField, string>>;

/** O que o dono já preencheu; `menuType` null = nenhum cartão escolhido ainda. */
export interface StoreProfileDraft {
  readonly name: string;
  readonly city: string;
  readonly menuType: MenuType | null;
  readonly channels: StoreChannels;
}

/** Formulário vazio: nenhum canal vem marcado (D-02). */
export const EMPTY_STORE_PROFILE: StoreProfileDraft = {
  name: '',
  city: '',
  menuType: null,
  channels: { ifood: false, whatsapp: false, counter: false },
};

function isStoreProfileField(value: string): value is StoreProfileField {
  return (STORE_PROFILE_FIELDS as readonly string[]).includes(value);
}

/**
 * Traduz caminhos de erro (do Zod no front ou do `fields` do 422 da API, como `channels` ou
 * `channels.ifood`) na frase do UI-SPEC do campo. Caminho desconhecido é ignorado.
 * Exemplo: errorsFromFieldPaths(['channels']).channels === 'Marque pelo menos um lugar onde você vende.'
 */
export function errorsFromFieldPaths(paths: readonly string[]): StoreProfileErrors {
  const errors: Partial<Record<StoreProfileField, string>> = {};
  for (const path of paths) {
    const field = path.split('.')[0] ?? '';
    if (isStoreProfileField(field)) errors[field] = messages.storeStepErrors[field];
  }
  return errors;
}

/** Primeiro campo inválido na ordem da tela, ou null. Exemplo: firstInvalidField({ city: 'x' }) === 'city' */
export function firstInvalidField(errors: StoreProfileErrors): StoreProfileField | null {
  return STORE_PROFILE_FIELDS.find((field) => errors[field] !== undefined) ?? null;
}

/** Tira o erro de um campo (sem mexer nos outros). */
export function withoutError(errors: StoreProfileErrors, field: StoreProfileField) {
  const { [field]: _removed, ...rest } = errors;
  return rest;
}
