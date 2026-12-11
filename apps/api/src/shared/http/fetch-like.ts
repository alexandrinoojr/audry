/**
 * Forma mínima de `fetch` injetada nos clientes HTTP (GoTrue, JWKS). Os testes passam `FakeFetch`.
 * No Worker, passe `workerFetch`: o `fetch` global solto num objeto e chamado como método lança
 * "Illegal invocation" no workerd, então ele é sempre chamado pela função de fora.
 * Exemplo: createGotrueRestGateway({ supabaseUrl, publishableKey, fetchImpl: workerFetch })
 */
export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

/** `fetch` do runtime embrulhado para não depender do `this`. */
export const workerFetch: FetchLike = (url, init) => fetch(url, init);
