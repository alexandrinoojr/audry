import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRINT_ACTIONS } from '../../scripts/smoke/flows/manual-prints.mjs';
import {
  FICTITIOUS_EMAIL,
  FICTITIOUS_STORE,
  MANUAL_PRINTS,
  PRINT_VIEWPORT,
  runEmail,
} from '../../scripts/smoke/manual-print-list.mjs';

// Roteiro dos prints do manual (plan 01-16). Ameaça T-01-56: só a loja e o e-mail fictícios, e
// cada print da lista é usado por um artigo (e vice-versa).
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MANUAL_DIR = join(REPO_ROOT, 'docs', 'manual');
const IMAGE_REFERENCE_PATTERN = /!\[[^\]]*\]\(img\/([^)\s]+)\)/g;

function articleSlugs(): string[] {
  return readdirSync(MANUAL_DIR)
    .filter((name) => /^\d{2}-[a-z0-9-]+\.md$/.test(name))
    .map((name) => name.replace(/\.md$/, ''));
}

/** Arquivos de img/ citados em cada artigo: slug → nomes. */
function imageReferences(): Map<string, string[]> {
  return new Map(
    articleSlugs().map((slug) => {
      const markdown = readFileSync(join(MANUAL_DIR, `${slug}.md`), 'utf8');
      return [slug, [...markdown.matchAll(IMAGE_REFERENCE_PATTERN)].map((m) => m[1] ?? '')];
    }),
  );
}

describe('roteiro dos prints do manual', () => {
  it('tem as 9 telas, sem arquivo repetido', () => {
    const files = MANUAL_PRINTS.map((print) => print.file);
    expect(files).toHaveLength(9);
    expect(new Set(files).size).toBe(9);
  });

  it('cada print é citado pelo artigo da lista', () => {
    const references = imageReferences();
    for (const print of MANUAL_PRINTS) {
      expect(references.get(print.article) ?? [], print.file).toContain(print.file);
    }
  });

  it('toda imagem citada nos artigos está na lista', () => {
    const listed = new Set(MANUAL_PRINTS.map((print) => print.file));
    for (const file of [...imageReferences().values()].flat()) {
      expect(listed.has(file), file).toBe(true);
    }
  });

  it('cada print tem rota, texto de espera, texto alternativo e ação no fluxo', () => {
    for (const print of MANUAL_PRINTS) {
      expect(print.route.startsWith('/'), print.file).toBe(true);
      expect(print.waitForText.length, print.file).toBeGreaterThan(0);
      expect(print.alt.length, print.file).toBeGreaterThan(0);
      expect(typeof PRINT_ACTIONS[print.file as keyof typeof PRINT_ACTIONS], print.file).toBe(
        'function',
      );
    }
  });

  it('o fluxo não tem ação sem print', () => {
    expect(Object.keys(PRINT_ACTIONS).sort()).toEqual(MANUAL_PRINTS.map((p) => p.file).sort());
  });
});

describe('dados fictícios dos prints', () => {
  it('a loja é a Hamburgueria do Bairro, em Campinas', () => {
    expect(FICTITIOUS_STORE.name).toBe('Hamburgueria do Bairro');
    expect(FICTITIOUS_STORE.city).toBe('Campinas');
  });

  it('o e-mail e o e-mail da execução são do domínio example.com', () => {
    expect(FICTITIOUS_EMAIL.endsWith('@example.com')).toBe(true);
    expect(runEmail(1765600000000)).toBe('voce+manual-1765600000000@example.com');
  });

  it('o texto alternativo só cita o e-mail fictício', () => {
    for (const print of MANUAL_PRINTS) {
      for (const email of print.alt.match(/\S+@\S+/g) ?? []) {
        expect(email).toBe(FICTITIOUS_EMAIL);
      }
    }
  });

  it('o print é de celular, 390 x 844', () => {
    expect(PRINT_VIEWPORT).toEqual({ width: 390, height: 844 });
  });
});
