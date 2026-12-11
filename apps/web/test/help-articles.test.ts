import { describe, expect, it } from 'vitest';
import { helpArticleUrl } from '../src/lib/help-articles';
import { parseWebEnv } from '../src/lib/web-env';

describe('helpArticleUrl', () => {
  it('monta VITE_SITE_URL + /ajuda/ + slug do artigo', () => {
    expect(helpArticleUrl('primeiros-passos', 'https://audry.com.br')).toBe(
      'https://audry.com.br/ajuda/01-primeiros-passos',
    );
    expect(helpArticleUrl('promocoes', 'https://audry.com.br')).toBe(
      'https://audry.com.br/ajuda/03-promocoes',
    );
  });

  it('sem VITE_SITE_URL usa o site local', () => {
    expect(helpArticleUrl('plano-do-ifood')).toBe('http://localhost:4321/ajuda/02-plano-do-ifood');
  });
});

describe('parseWebEnv', () => {
  it('ausente ou vazio vira o site local', () => {
    expect(parseWebEnv({})).toEqual({ siteUrl: 'http://localhost:4321' });
    expect(parseWebEnv({ VITE_SITE_URL: '' })).toEqual({ siteUrl: 'http://localhost:4321' });
  });

  it('guarda só a origem de uma URL https', () => {
    expect(parseWebEnv({ VITE_SITE_URL: 'https://audry.com.br/' })).toEqual({
      siteUrl: 'https://audry.com.br',
    });
  });

  it.each(['http://audry.com.br', 'javascript:alert(1)', 'audry.com.br'])(
    'recusa %s com o valor na mensagem',
    (value) => {
      expect(() => parseWebEnv({ VITE_SITE_URL: value })).toThrow(value);
    },
  );
});
