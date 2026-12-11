/**
 * A conta já tem loja: a regra 3 do bloco 01 permite uma loja por conta (D-05).
 * O caso de uso da API traduz este erro para 409 STORE_ALREADY_EXISTS.
 * Exemplo: if (error instanceof StoreAlreadyExistsError) return conflict(error.code);
 */
export class StoreAlreadyExistsError extends Error {
  readonly code = 'STORE_ALREADY_EXISTS';

  constructor(readonly existingStoreId: string) {
    super(`profile already owns store ${existingStoreId}; expected no store before onboarding`);
    this.name = 'StoreAlreadyExistsError';
  }
}

/** Identificador que deveria ser UUID e não é; a mensagem traz o valor e o formato esperado. */
export class InvalidUuidError extends Error {
  constructor(label: string, received: string) {
    super(`${label} must be a UUID (8-4-4-4-12 hex), received "${received}"`);
    this.name = 'InvalidUuidError';
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Garante o formato UUID antes de o valor chegar ao banco (claims e chaves de consulta).
 * Exemplo: assertUuid('userId', userId);
 */
export function assertUuid(label: string, value: string): void {
  if (!UUID_PATTERN.test(value)) throw new InvalidUuidError(label, value);
}
