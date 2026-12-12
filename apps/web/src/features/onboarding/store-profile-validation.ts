import type { MenuType, StoreChannels } from '@audry/contracts/onboarding';
import type { StoreSummary } from '@audry/contracts/store';
import type { ApiError } from '../../lib/api-error';
import { messages } from '../../lib/messages';
import { saveFailureMessage } from '../../lib/save-error-message';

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

const NO_ERRORS: StoreProfileErrors = {};

/** Erros de campo do 422 (D-02: a regra real é do Zod da API); outro erro não tem campo. */
export function serverFieldErrors(error: ApiError | null): StoreProfileErrors {
  if (error === null || error.status !== 422) return NO_ERRORS;
  return errorsFromFieldPaths(Object.keys(error.fields));
}

/** Frase do `Alert` de erro do servidor, ou null quando o erro já apareceu num campo. */
export function saveErrorMessage(error: ApiError | null): string | null {
  return saveFailureMessage(error, firstInvalidField(serverFieldErrors(error)) !== null);
}

/** Rascunho do formulário a partir da loja salva. Exemplo: draftFromStore(summary).menuType === 'burger' */
export function draftFromStore(store: StoreSummary): StoreProfileDraft {
  return { name: store.name, city: store.city, menuType: store.menuType, channels: store.channels };
}
