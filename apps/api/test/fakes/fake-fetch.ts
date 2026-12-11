import type { FetchLike } from '../../src/shared/http/fetch-like';

export type RecordedFetchRequest = {
  readonly url: string;
  readonly method: string;
  readonly headers: Headers;
  readonly body: string | null;
};

type FakeReply = () => Response | Promise<Response>;

/**
 * fetch falso para clientes HTTP (GoTrue, JWKS): cada URL tem uma fila de respostas; a última se
 * repete. URL sem resposta devolve 404. Guarda método, headers e corpo de cada pedido.
 * Exemplo: fake.replyJson('http://x/auth/v1/otp', 200, {}); gateway = create({ fetchImpl: fake.fetch })
 */
export class FakeFetch {
  readonly requests: RecordedFetchRequest[] = [];
  private readonly replies = new Map<string, FakeReply[]>();

  replyJson(url: string, status: number, body: unknown): void {
    this.reply(url, () => Response.json(body, { status }));
  }

  replyEmpty(url: string, status: number): void {
    this.reply(url, () => new Response(null, { status }));
  }

  failWith(url: string, error: Error): void {
    this.reply(url, () => Promise.reject(error));
  }

  readonly fetch: FetchLike = async (url, init) => {
    const body = typeof init.body === 'string' ? init.body : null;
    const method = init.method ?? 'GET';
    this.requests.push({ url, method, headers: new Headers(init.headers), body });
    const queue = this.replies.get(url);
    const next = queue !== undefined && queue.length > 1 ? queue.shift() : queue?.[0];
    return next === undefined ? new Response(null, { status: 404 }) : next();
  };

  private reply(url: string, reply: FakeReply): void {
    const queue = this.replies.get(url) ?? [];
    queue.push(reply);
    this.replies.set(url, queue);
  }
}
