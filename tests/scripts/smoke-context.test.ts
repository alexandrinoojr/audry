import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { assertSmoke, createSmokeContext } from '../../scripts/smoke/smoke-context.mjs';

/** Servidor HTTP local falso: grava o Cookie recebido e devolve os Set-Cookie configurados. */
class FakeCookieServer {
  readonly receivedCookies: (string | undefined)[] = [];
  setCookies: string[] = [];
  private readonly server: Server;

  constructor() {
    this.server = createServer((req: IncomingMessage, res: ServerResponse) => {
      this.receivedCookies.push(req.headers.cookie);
      res.setHeader('set-cookie', this.setCookies);
      res.end('ok');
    });
  }

  async start(): Promise<string> {
    await new Promise<void>((resolve) => this.server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  async stop(): Promise<void> {
    await new Promise<void>((resolve) => this.server.close(() => resolve()));
  }
}

const servers: FakeCookieServer[] = [];

async function startServer(): Promise<{ server: FakeCookieServer; baseUrl: string }> {
  const server = new FakeCookieServer();
  servers.push(server);
  return { server, baseUrl: await server.start() };
}

afterEach(async () => {
  vi.restoreAllMocks();
  for (const server of servers.splice(0)) await server.stop();
});

describe('assertSmoke', () => {
  it('lança com a mensagem quando a condição é falsa', () => {
    expect(() => assertSmoke(false, 'esperado 200')).toThrow('esperado 200');
    expect(() => assertSmoke(true, 'nunca')).not.toThrow();
  });
});

describe('createSmokeContext.check', () => {
  it('registra falha sem interromper e imprime OK/FALHOU', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const context = createSmokeContext('http://127.0.0.1:1');
    await context.check('passa', () => undefined);
    await context.check('quebra', () => assertSmoke(false, 'motivo'));

    expect(context.failures).toEqual(['quebra']);
    expect(log.mock.calls.map(([line]) => String(line).split(' ')[0])).toEqual(['OK', 'FALHOU']);
  });
});

describe('createSmokeContext.fetchWithCookies', () => {
  it('guarda o Set-Cookie e reenvia no próximo pedido', async () => {
    const { server, baseUrl } = await startServer();
    const context = createSmokeContext(baseUrl);
    server.setCookies = ['sessao=abc; Path=/; HttpOnly'];
    await context.fetchWithCookies('/a');
    server.setCookies = [];
    await context.fetchWithCookies('/b');

    expect(server.receivedCookies).toEqual([undefined, 'sessao=abc']);
  });

  it('Max-Age=0 apaga o cookie do pote', async () => {
    const { server, baseUrl } = await startServer();
    const context = createSmokeContext(baseUrl);
    server.setCookies = ['sessao=abc; Path=/'];
    await context.fetchWithCookies('/a');
    server.setCookies = ['sessao=; Max-Age=0; Path=/'];
    await context.fetchWithCookies('/b');

    expect(context.cookieJar.size).toBe(0);
  });
});
