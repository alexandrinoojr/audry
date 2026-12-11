import { MeResponseSchema } from '@audry/contracts/me';
import { ApiError, INVALID_RESPONSE_CODE, networkError, readApiError } from './api-error';

/**
 * Cliente HTTP único do app (skill frontend §0, Pattern 3 da RESEARCH). Toda chamada à API passa
 * por aqui: base `/api/v1`, mesma origem, `X-Audry-Client: web`, CSRF só em memória, timeout e
 * renovação da sessão em um lugar só. Nunca guarda nada em storage nem lê `document.cookie`.
 */

/** Schema que valida o corpo da resposta (os schemas Zod de `@audry/contracts` servem). */
export type ResponseSchema<T> = { parse(input: unknown): T };

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Motivo de `onSessionLost`: a renovação foi recusada (refresh vencido, revogado ou reusado). */
export type SessionLossReason = 'expired';

export type FetchFunction = (input: string, init: RequestInit) => Promise<Response>;

export interface ApiClientOptions {
  readonly fetchImpl: FetchFunction;
  readonly onSessionLost: (reason: SessionLossReason) => void;
  readonly timeoutMs?: number;
}

export interface RequestOptions {
  readonly method?: HttpMethod;
  readonly body?: unknown;
}

export interface ApiClient {
  request(path: string, options?: RequestOptions): Promise<void>;
  request<T>(path: string, options: RequestOptions & { schema: ResponseSchema<T> }): Promise<T>;
  setCsrfToken(token: string): void;
  clearCsrfToken(): void;
}

type InternalRequest = RequestOptions & { readonly schema?: ResponseSchema<unknown> };
type RenewalOutcome = 'renewed' | 'no-session' | 'expired';

const API_BASE = '/api/v1';
const REFRESH_PATH = '/auth/refresh';
const DEFAULT_TIMEOUT_MS = 15_000;
const SAFE_METHODS: ReadonlySet<HttpMethod> = new Set(['GET']);

function buildHeaders(options: InternalRequest, csrfToken: string | null): Headers {
  const headers = new Headers({ 'X-Audry-Client': 'web' });
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const isMutation = !SAFE_METHODS.has(options.method ?? 'GET');
  if (isMutation && csrfToken !== null) headers.set('X-CSRF-Token', csrfToken);
  return headers;
}

function buildInit(
  options: InternalRequest,
  csrfToken: string | null,
  timeoutMs: number,
): RequestInit {
  const init: RequestInit = {
    method: options.method ?? 'GET',
    credentials: 'same-origin',
    headers: buildHeaders(options, csrfToken),
    signal: AbortSignal.timeout(timeoutMs),
  };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  return init;
}

async function parseBody<T>(response: Response, schema: ResponseSchema<T>): Promise<T> {
  try {
    return schema.parse(await response.json());
  } catch {
    throw new ApiError(response.status, INVALID_RESPONSE_CODE);
  }
}

// 401 sem cookie de access (o cookie vence junto com o JWT, em 15 min) chega como UNAUTHENTICATED;
// por isso a renovação também é tentada nele. O /auth/* nunca dispara renovação (evita laço).
function shouldRenew(path: string, failure: ApiError): boolean {
  if (failure.status !== 401 || path.startsWith('/auth/')) return false;
  return failure.code === 'SESSION_EXPIRED' || failure.code === 'UNAUTHENTICATED';
}

function isCsrfFailure(failure: ApiError): boolean {
  return failure.status === 403 && failure.code === 'CSRF_INVALID';
}

class HttpApiClient {
  private csrfToken: string | null = null;
  private renewalInFlight: Promise<RenewalOutcome> | null = null;
  private readonly fetchImpl: FetchFunction;
  private readonly onSessionLost: (reason: SessionLossReason) => void;
  private readonly timeoutMs: number;

  constructor(options: ApiClientOptions) {
    this.fetchImpl = options.fetchImpl;
    this.onSessionLost = options.onSessionLost;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async request(path: string, call: InternalRequest = {}): Promise<unknown> {
    const response = await this.recoverOnce(path, call, await this.send(path, call));
    if (!response.ok) throw await readApiError(response);
    if (call.schema === undefined) return undefined;
    return parseBody(response, call.schema);
  }

  setCsrfToken(token: string): void {
    this.csrfToken = token;
  }

  clearCsrfToken(): void {
    this.csrfToken = null;
  }

  private async send(path: string, call: InternalRequest): Promise<Response> {
    const fetchImpl = this.fetchImpl;
    try {
      return await fetchImpl(`${API_BASE}${path}`, buildInit(call, this.csrfToken, this.timeoutMs));
    } catch {
      throw networkError();
    }
  }

  private async recoverOnce(path: string, call: InternalRequest, response: Response) {
    if (response.ok) return response;
    const failure = await readApiError(response);
    if (shouldRenew(path, failure)) {
      await this.renewOrLose(failure);
      return this.send(path, call);
    }
    if (!isCsrfFailure(failure)) throw failure;
    await this.reloadCsrfToken();
    return this.send(path, call);
  }

  private async renewOrLose(failure: ApiError): Promise<void> {
    const outcome = await this.renewOnce();
    if (outcome === 'renewed') return;
    if (outcome === 'expired') this.onSessionLost('expired');
    throw failure;
  }

  // Uma só renovação em andamento: chamadas simultâneas com 401 esperam a mesma promessa.
  private renewOnce(): Promise<RenewalOutcome> {
    this.renewalInFlight ??= this.renewSession().finally(() => {
      this.renewalInFlight = null;
    });
    return this.renewalInFlight;
  }

  private async renewSession(): Promise<RenewalOutcome> {
    const response = await this.send(REFRESH_PATH, { method: 'POST' });
    if (response.ok) return 'renewed';
    const failure = await readApiError(response);
    return failure.code === 'SESSION_EXPIRED' ? 'expired' : 'no-session';
  }

  private async reloadCsrfToken(): Promise<void> {
    const response = await this.send('/me', { method: 'GET' });
    if (!response.ok) throw await readApiError(response);
    this.csrfToken = (await parseBody(response, MeResponseSchema)).csrfToken;
  }
}

/**
 * Cria o cliente. `fetchImpl` é injetado (o app passa o fetch do navegador; os testes, um fake).
 * Exemplo: const api = createApiClient({ fetchImpl: (url, init) => fetch(url, init), onSessionLost });
 *          const me = await api.request('/me', { schema: MeResponseSchema });
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  return new HttpApiClient(options) as ApiClient;
}
