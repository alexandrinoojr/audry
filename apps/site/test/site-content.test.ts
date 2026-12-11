import { describe, expect, it } from 'vitest';
import { siteContent } from '../src/content/site.ts';
import { sumCents } from '../src/lib/money-math.ts';

// Todos os textos de site.ts, em qualquer profundidade (para as regras de copy, D-17).
function collectStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (typeof value === 'object' && value !== null)
    return Object.values(value).flatMap(collectStrings);
  return [];
}

const ALL_TEXTS = collectStrings(siteContent);

describe('siteContent: planos (SITE-03, D-16)', () => {
  it('tem exatamente Grátis, Essencial e Pro com preço em centavos', () => {
    const plans = siteContent.plans.map((plan) => [plan.name, plan.priceCents]);
    expect(plans).toEqual([
      ['Grátis', 0],
      ['Essencial', 5900],
      ['Pro', 9900],
    ]);
  });

  it('só o Essencial é o recomendado', () => {
    const recommended = siteContent.plans.filter((plan) => plan.recommended).map((plan) => plan.id);
    expect(recommended).toEqual(['essencial']);
  });

  it('traz a faixa de teste grátis sem cartão', () => {
    expect(siteContent.plansSection.trialBanner).toBe('15 dias grátis, sem cartão');
  });
});

describe('siteContent: SEO e FAQ (SITE-04)', () => {
  it('título até 60 e descrição até 160 caracteres', () => {
    expect(siteContent.seo.title.length).toBeLessThanOrEqual(60);
    // Teto 160 (UI-SPEC dizia 155): descrição de 158 aprovada pelo dono em 2026-12-11 (D-17).
    expect(siteContent.seo.description.length).toBeLessThanOrEqual(160);
  });

  it('tem de 6 a 9 perguntas e a primeira é sobre a senha do Portal', () => {
    const { items } = siteContent.faq;
    expect(items.length).toBeGreaterThanOrEqual(6);
    // 9 itens: pergunta de quem vende pouco pelo iFood aprovada pelo dono em 2026-12-11 (D-17).
    expect(items.length).toBeLessThanOrEqual(9);
    expect(items[0]?.question).toBe('A Audry pede a senha do meu Portal do iFood?');
  });
});

describe('siteContent: exemplos fictícios', () => {
  it('as linhas de achado somam R$ 1.558 e o lucro por canal soma R$ 4.170 (UI-SPEC A1, A3)', () => {
    expect(sumCents(siteContent.findings.mockup.items.map((item) => item.amountCents))).toBe(
      155800,
    );
    expect(sumCents(siteContent.profit.mockup.channels.map((row) => row.profitCents))).toBe(417000);
    expect(siteContent.mobileApp.mockup.foundCents).toBe(155800);
    expect(siteContent.mobileApp.mockup.profitCents).toBe(417000);
  });

  it('todo resumo para leitor de tela cita a loja fictícia', () => {
    const summaries = [
      siteContent.findings.mockup,
      siteContent.recovery.mockup,
      siteContent.profit.mockup,
      siteContent.mobileApp.mockup,
    ].map((mockup) => mockup.screenReaderSummary);
    for (const summary of summaries) expect(summary).toContain(siteContent.example.storeName);
  });
});

describe('siteContent: regras de copy (D-17)', () => {
  it('não promete data de recurso futuro', () => {
    const datePromise =
      /\b(20\d{2}|em breve|janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i;
    expect(ALL_TEXTS.filter((text) => datePromise.test(text))).toEqual([]);
  });

  it('não traz depoimento nem citação de cliente', () => {
    const testimonial = /depoimento|[“”]|\b(disse|diz o dono|conta a dona|nossos clientes)\b/i;
    expect(ALL_TEXTS.filter((text) => testimonial.test(text))).toEqual([]);
  });

  it('a única loja citada é a fictícia Hamburgueria do Bairro', () => {
    const storeMention =
      /\b(?:Hamburgueria|Marmitaria|Lanchonete|Pizzaria|Açaiteria)\s+(?:d[aeo]s?\s+)?\p{Lu}\p{L}*/gu;
    const mentions = ALL_TEXTS.flatMap((text) => text.match(storeMention) ?? []);
    expect(new Set(mentions)).toEqual(new Set(['Hamburgueria do Bairro']));
  });
});
