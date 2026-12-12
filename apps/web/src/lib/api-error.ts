import { ApiErrorBodySchema } from '@audry/contracts/api-error';

/** Código do front para falha de rede ou tempo esgotado (a API nunca usa este código). */
export const NETWORK_ERROR_CODE = 'NETWORK_ERROR';
/** Código do front para resposta fora do contrato (corpo que não passa no schema). */
export const INVALID_RESPONSE_CODE = 'INVALID_RESPONSE';
/** Código do front quando a API devolve erro sem o envelope `{ error: { code } }`. */
export const UNKNOWN_ERROR_CODE = 'UNKNOWN_ERROR';

export type ApiErrorFields = Readonly<Record<string, string>>;

/**
 * Erro de uma chamada à API, já sem detalhe técnico: só `status` HTTP (0 = sem resposta),
 * `code` estável do envelope e os erros por campo. A interface traduz `code` em `messages.ts`.
 * Exemplo: if (error instanceof ApiError && error.code === 'CODE_INVALID') { ... }
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: ApiErrorFields;

  constructor(status: number, code: string, fields: ApiErrorFields = {}) {
    super(`API respondeu ${status} com o código ${code}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

/**
 * Lê o envelope de erro da resposta; corpo ilegível ou fora do contrato vira UNKNOWN_ERROR.
 * Exemplo: throw await readApiError(response)
 */
export async function readApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const parsed = ApiErrorBodySchema.safeParse(body);
  if (!parsed.success) return new ApiError(response.status, UNKNOWN_ERROR_CODE);
  const { code, fields } = parsed.data.error;
  return new ApiError(response.status, code, fields ?? {});
}

/** Falha antes de haver resposta (sem rede, tempo esgotado, requisição abortada). */
export function networkError(): ApiError {
  return new ApiError(0, NETWORK_ERROR_CODE);
}

/**
 * Erro de uma mutação do TanStack Query como ApiError (o que não é ApiError vira UNKNOWN_ERROR).
 * Exemplo: const error = toApiError(mutation.error);
 */
export function toApiError(error: Error | null): ApiError | null {
  if (error === null) return null;
  return error instanceof ApiError ? error : new ApiError(0, UNKNOWN_ERROR_CODE);
}
