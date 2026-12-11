import { describe, expect, it } from 'vitest';
import {
  articleSlugFromPath,
  readArticleDescription,
  readArticleTitle,
} from '../src/lib/manual-article.ts';

describe('readArticleTitle', () => {
  it('devolve o texto do primeiro "# "', () => {
    expect(readArticleTitle('# Primeiros passos\n\n## Entrar\n')).toBe('Primeiros passos');
  });

  it('falha mostrando o começo do arquivo quando não há título', () => {
    expect(() => readArticleTitle('## Só subtítulo')).toThrow(/sem título.*## Só subtítulo/);
  });
});

describe('readArticleDescription', () => {
  it('usa o primeiro parágrafo sem a marcação', () => {
    const markdown = '# T\n\nVocê entra **sem senha** e [cria](./x.md) a loja.\n\n1. Passo';
    expect(readArticleDescription(markdown)).toBe('Você entra sem senha e cria a loja.');
  });

  it('pula listas e subtítulos', () => {
    expect(readArticleDescription('# T\n\n## Sub\n\n1. Passo\n\nTexto.')).toBe('Texto.');
  });

  it('corta em até 155 caracteres numa palavra inteira', () => {
    const description = readArticleDescription(`# T\n\n${'palavra '.repeat(40)}`);
    expect(description.length).toBeLessThanOrEqual(155);
    expect(description.endsWith('palavra…')).toBe(true);
  });

  it('falha quando não há parágrafo', () => {
    expect(() => readArticleDescription('# T\n\n1. Passo')).toThrow(/sem parágrafo/);
  });
});

describe('articleSlugFromPath', () => {
  it('tira a extensão do nome do arquivo', () => {
    expect(articleSlugFromPath('03-promocoes.md')).toBe('03-promocoes');
  });

  it('recusa o README e nomes fora do padrão', () => {
    expect(() => articleSlugFromPath('README.md')).toThrow(/"README\.md".*NN-nome/);
    expect(() => articleSlugFromPath('1-Errado.md')).toThrow(/fora do padrão/);
  });
});
