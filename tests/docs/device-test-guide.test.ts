import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Teste estrutural do roteiro dos aparelhos (plan 01-16, tarefa 2). Os IDs das seções são
// estáveis porque a verificação de fim de fase cita cada um. Ameaça T-01-57: o roteiro cita as
// contas de teste só pelo papel; nenhum e-mail fora de example.com.
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GUIDE_PATH = join(REPO_ROOT, 'docs', 'operacao', 'teste-em-aparelhos.md');

const SECTION_IDS = [
  'CONTA-01-android',
  'CONTA-01-iphone-safari',
  'CONTA-01-iphone-app',
  'CONTA-03',
  'CONTA-05',
  'link-por-email',
  'FUND-03',
] as const;

const FICTIONAL_EMAIL_DOMAIN = 'example.com';
const EMAIL_PATTERN = /[a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,})/gi;

function readGuide(): string {
  return readFileSync(GUIDE_PATH, 'utf8');
}

/**
 * Corpo da seção `## ID ...` até o próximo `## `, ou null se o título não existir.
 * Exemplo: readSection(guide, 'CONTA-05')?.includes('Resultado esperado')
 */
function readSection(markdown: string, sectionId: string): string | null {
  const parts = markdown.split(/^## /m);
  const match = parts.find((part) => part.startsWith(`${sectionId} `) || part === sectionId);
  return match ?? null;
}

function emailDomains(markdown: string): string[] {
  return [...markdown.matchAll(EMAIL_PATTERN)].map((match) => (match[1] ?? '').toLowerCase());
}

describe('roteiro do teste em aparelhos', () => {
  describe.each(SECTION_IDS)('seção %s', (sectionId) => {
    it('existe com título próprio', () => {
      expect(readSection(readGuide(), sectionId)).not.toBeNull();
    });

    it('tem passos numerados', () => {
      expect(readSection(readGuide(), sectionId) ?? '').toMatch(/^1\. \S/m);
    });

    it('termina com "Resultado esperado" e "Se falhar"', () => {
      const section = readSection(readGuide(), sectionId) ?? '';
      expect(section).toContain('### Resultado esperado');
      expect(section).toContain('### Se falhar');
      expect(section.indexOf('### Resultado esperado')).toBeLessThan(
        section.indexOf('### Se falhar'),
      );
    });
  });

  it('só tem e-mails fictícios (example.com)', () => {
    for (const domain of emailDomains(readGuide())) {
      expect(domain).toBe(FICTIONAL_EMAIL_DOMAIN);
    }
  });

  it('o app instalado registra a decisão 7 do dono (código OK, Google com desvio)', () => {
    const section = readSection(readGuide(), 'CONTA-01-iphone-app') ?? '';
    expect(section).toContain('código OK, Google com desvio pendente');
    expect(section).toContain('/gsd-plan-phase 1 --gaps');
  });

  it('as consultas no SQL Editor são só contagens', () => {
    const queries = [...readGuide().matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1] ?? '');
    expect(queries.length).toBeGreaterThan(0);
    for (const query of queries) {
      expect(query.trim()).toMatch(/^select count\(/i);
    }
  });
});

describe('roteiro do teste em aparelhos: guardas do próprio teste', () => {
  it('readSection separa as seções pelo ID exato', () => {
    const markdown = '## CONTA-01-android — x\n1. a\n## CONTA-01-iphone-app — y\n1. b\n';
    expect(readSection(markdown, 'CONTA-01-android')).toContain('1. a');
    expect(readSection(markdown, 'CONTA-01')).toBeNull();
  });

  it('emailDomains acusa e-mail real', () => {
    expect(emailDomains('dono@gmail.com e voce@example.com')).toEqual(['gmail.com', 'example.com']);
  });
});
