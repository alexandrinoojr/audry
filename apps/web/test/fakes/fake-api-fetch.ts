import type { FetchFunction } from '../../src/lib/api-client';

/** Chamada recebida pelo fake: método, caminho, headers normalizados e corpo já lido do JSON. */
export interface RecordedApiCall {
  readonly method: string;
  readonly path: string;
  readonly headers: Headers;
  readonly body: unknown;
  readonly credentials: RequestCredentials | undefined;
}

/** Resposta roteada: status, corpo JSON opcional, ou uma promessa (para segurar o "carregando"). */
export interface FakeResponseSpec {
  readonly status: number;
  readonly body?: unknown;
}

type ResponseSource = FakeResponseSpec | (() => FakeResponseSpec | Promise<FakeResponseSpec>);

/**
 * Fake nomeado do `fetch` da API (CLAUDE.md: I/O externo com fake nomeado). Roteia por
 * `MÉTODO /caminho` (sem o `/api/v1`), consome respostas em fila (a última se repete) e grava
 * cada chamada. Exemplo: fake.on('POST /auth/refresh', { status: 204 }); fake.count('POST /auth/refresh')
 */
export class FakeApiFetch {
  readonly calls: RecordedApiCall[] = [];
  private readonly routes = new Map<string, ResponseSource[]>();

  on(route: string, ...responses: ResponseSource[]): this {
    this.routes.set(route, [...(this.routes.get(route) ?? []), ...responses]);
    return this;
  }

  /** Resposta que só sai quando `release` for chamado (testa estados de envio). */
  hold(route: string, spec: FakeResponseSpec): { release: () => void } {
    let release = (): void => undefined;
    const gate = new Promise<FakeResponseSpec>((resolve) => {
      release = () => resolve(spec);
    });
    this.on(route, () => gate);
    return { release: () => release() };
  }

  count(route: string): number {
    return this.calls.filter((call) => `${call.method} ${call.path}` === route).length;
  }

  readonly fetch: FetchFunction = async (input, init) => {
    const call = recordCall(input, init);
    this.calls.push(call);
    const spec = await this.nextSpec(`${call.method} ${call.path}`);
    return toResponse(spec);
  };

  private async nextSpec(route: string): Promise<FakeResponseSpec> {
    const queue = this.routes.get(route);
    if (queue === undefined || queue.length === 0) {
      throw new Error(`FakeApiFetch sem resposta para "${route}"; registre com fake.on(...)`);
    }
    const source = (queue.length > 1 ? queue.shift() : queue[0]) as ResponseSource;
    return typeof source === 'function' ? source() : source;
  }
}

function recordCall(input: string, init: RequestInit): RecordedApiCall {
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
  return {
    method: init.method ?? 'GET',
    path: input.replace(/^\/api\/v1/, ''),
    headers: new Headers(init.headers),
    body,
    credentials: init.credentials,
  };
}

function toResponse(spec: FakeResponseSpec): Response {
  if (spec.body === undefined) return new Response(null, { status: spec.status });
  return new Response(JSON.stringify(spec.body), {
    status: spec.status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Corpo de erro no envelope da API. Exemplo: apiErrorBody('CODE_INVALID') */
export function apiErrorBody(code: string, fields?: Record<string, string>): unknown {
  return { error: { code, traceId: 'trace-test', ...(fields === undefined ? {} : { fields }) } };
}

/** Loja fictícia do dono de teste (UUID v4 válido). */
export const TEST_STORE = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Hamburgueria do Bairro',
} as const;

/** O que muda entre sessões de teste: a loja e o passo do cadastro. */
export interface MeBodyOptions {
  readonly store?: { readonly id: string; readonly name: string } | null;
  readonly nextStep?: 'store' | 'plan' | 'promotions' | 'home';
}

/**
 * Corpo válido de `GET /me` (MeResponseSchema). Sem opções: sessão sem loja, no passo 1.
 * Exemplo: meBody('csrf', { store: TEST_STORE, nextStep: 'home' })
 */
export function meBody(csrfToken = 'csrf-test', options: MeBodyOptions = {}): unknown {
  return {
    user: { id: '11111111-1111-4111-8111-111111111111', email: 'dono@exemplo.com' },
    store: options.store ?? null,
    nextStep: options.nextStep ?? 'store',
    csrfToken,
  };
}

/** Corpo de `GET /reference/ifood-plans` como a API devolve (D-06: os números vêm do back-end). */
export const REFERENCE_PLANS_BODY = {
  plans: [
    { planType: 'basic', commissionRate: '0.1200' },
    { planType: 'delivery', commissionRate: '0.2300' },
  ],
} as const;

/** Plano Entrega vigente, como o resumo da loja devolve. */
export const DELIVERY_PLAN = {
  planType: 'delivery',
  commissionRate: '0.2300',
  validFromDate: '2026-12-11',
} as const;
