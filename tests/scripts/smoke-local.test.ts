import { describe, expect, it } from 'vitest';
import { assertAppCsp, parseFlowNames, parsePublishableKey } from '../../scripts/smoke-local.mjs';

const APP_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'";

describe('parseFlowNames', () => {
  it('lê cada --flow NOME, na ordem', () => {
    expect(parseFlowNames(['--flow', 'auth', '--x', '--flow', 'web-login'])).toEqual([
      'auth',
      'web-login',
    ]);
  });

  it('sem --flow devolve lista vazia', () => {
    expect(parseFlowNames([])).toEqual([]);
  });

  it.each(['../segredo', 'Auth', '', 'a/b'])('recusa nome de fluxo inválido "%s"', (name) => {
    expect(() => parseFlowNames(['--flow', name])).toThrow(/--flow invalido/);
  });
});

describe('parsePublishableKey', () => {
  it('extrai PUBLISHABLE_KEY da saída env da CLI e ignora as outras chaves', () => {
    const output =
      'API_URL="http://127.0.0.1:54321"\nPUBLISHABLE_KEY="sb_publishable_local"\nSECRET_KEY="x"\n';

    expect(parsePublishableKey(output)).toBe('sb_publishable_local');
  });

  it('não confunde com SUPABASE_PUBLISHABLE_KEY nem aceita saída sem a chave', () => {
    expect(parsePublishableKey('SUPABASE_PUBLISHABLE_KEY="nao"\n')).toBeNull();
    expect(parsePublishableKey('')).toBeNull();
  });
});

describe('assertAppCsp', () => {
  it('aceita a CSP do app', () => {
    expect(() => assertAppCsp(APP_CSP)).not.toThrow();
  });

  it('recusa resposta sem CSP', () => {
    expect(() => assertAppCsp(null)).toThrow(/sem header/);
  });

  it.each(["'unsafe-inline'", "'unsafe-eval'", "'nonce-abc'", "'sha256-abc'"])(
    'recusa CSP que libera conteúdo inline com %s',
    (source) => {
      expect(() => assertAppCsp(`${APP_CSP}; script-src 'self' ${source}`)).toThrow(/inline/);
    },
  );

  it("recusa CSP sem default-src 'self'", () => {
    expect(() => assertAppCsp("default-src *; script-src 'self'")).toThrow(/default-src/);
  });
});
