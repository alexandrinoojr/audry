/**
 * Todo o texto da landing (D-16): SEO, cabeçalho, hero, planos, garantia, FAQ e rodapé.
 * Os componentes só leem daqui; nenhum preço ou frase de venda fica no HTML.
 * Rascunho escrito a partir de docs/produto e do UI-SPEC (D-17); o dono aprova na plan 01-07.
 * Regras do texto: pt-BR simples, sem data de recurso futuro, sem cliente real nem depoimento.
 *
 * @example
 * import { siteContent } from '../content/site.ts';
 * siteContent.plans.find((plan) => plan.recommended)?.name; // 'Essencial'
 */

export type ButtonVariant = 'primary' | 'secondary';

export interface PlanCard {
  readonly id: 'gratis' | 'essencial' | 'pro';
  readonly name: string;
  readonly priceCents: number;
  readonly pricePeriod: string;
  readonly features: readonly string[];
  readonly ctaLabel: string;
  readonly ctaVariant: ButtonVariant;
  readonly recommended: boolean;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export interface NavLink {
  readonly label: string;
  readonly href: `#${string}`;
}

export interface SiteContent {
  readonly seo: { readonly title: string; readonly description: string };
  readonly skipLinkLabel: string;
  readonly header: { readonly navLinks: readonly NavLink[]; readonly signInLabel: string };
  readonly hero: {
    readonly title: string;
    readonly subtitle: string;
    readonly ctaLabel: string;
    readonly support: string;
  };
  readonly plansSection: {
    readonly title: string;
    readonly trialBanner: string;
    readonly recommendedBadge: string;
    readonly extrasLine: string;
  };
  readonly plans: readonly PlanCard[];
  readonly guarantee: { readonly title: string; readonly body: string };
  readonly faq: { readonly title: string; readonly items: readonly FaqItem[] };
  readonly footer: {
    readonly signInLabel: string;
    readonly trademarkNotice: string;
    readonly copyrightOwner: string;
  };
}

const TRY_FREE_LABEL = 'Testar 15 dias grátis';

export const siteContent = {
  seo: {
    title: 'Audry: descubra quanto o iFood ficou devendo à sua loja',
    description:
      'A Audry confere os repasses do iFood, acha o que foi cobrado a mais e mostra como pedir de volta. Teste 15 dias grátis, sem cartão.',
  },
  skipLinkLabel: 'Pular para o conteúdo',
  header: {
    navLinks: [
      { label: 'Como funciona', href: '#como-funciona' },
      { label: 'Planos', href: '#planos' },
      { label: 'Perguntas', href: '#perguntas' },
    ],
    signInLabel: 'Entrar',
  },
  hero: {
    title: 'Descubra quanto o iFood ficou devendo à sua loja.',
    subtitle:
      'A Audry confere cada repasse, acha o que foi cobrado a mais e mostra como pedir de volta. E ainda mostra quanto sobra de verdade em cada prato.',
    ctaLabel: TRY_FREE_LABEL,
    support: '15 dias grátis, sem cartão. A Audry nunca pede a senha do seu Portal do iFood.',
  },
  plansSection: {
    title: 'Escolha seu plano',
    trialBanner: '15 dias grátis, sem cartão',
    recommendedBadge: 'Mais escolhido',
    extrasLine:
      'Plano anual: 2 meses grátis (Essencial R$ 590/ano, Pro R$ 990/ano). Loja adicional: + R$ 39/mês.',
  },
  plans: [
    {
      id: 'gratis',
      name: 'Grátis',
      priceCents: 0,
      pricePeriod: '',
      features: ['1 loja', 'Total achado no mês', 'Lucro por canal resumido'],
      ctaLabel: 'Começar no plano Grátis',
      ctaVariant: 'secondary',
      recommended: false,
    },
    {
      id: 'essencial',
      name: 'Essencial',
      priceCents: 5900,
      pricePeriod: '/mês',
      features: [
        'Achados com provas',
        'Recuperação guiada',
        'Avisos no celular e no WhatsApp',
        'Lucro por canal',
      ],
      ctaLabel: TRY_FREE_LABEL,
      ctaVariant: 'primary',
      recommended: true,
    },
    {
      id: 'pro',
      name: 'Pro',
      priceCents: 9900,
      pricePeriod: '/mês',
      features: [
        'Tudo do Essencial',
        'Lucro por prato',
        'Simulador de preço',
        'Histórico de 12 meses',
      ],
      ctaLabel: TRY_FREE_LABEL,
      ctaVariant: 'secondary',
      recommended: false,
    },
  ],
  guarantee: {
    title: 'Garantia Audry',
    body: 'Se a Audry não achar pelo menos o valor da sua mensalidade nos primeiros 30 dias pagos, você recebe o dinheiro de volta.',
  },
  faq: {
    title: 'Perguntas frequentes',
    items: [
      {
        question: 'A Audry pede a senha do meu Portal do iFood?',
        answer: 'Não. Nunca. Você só envia o relatório que já baixa no Portal.',
      },
      {
        question: 'Que relatório eu preciso enviar?',
        answer:
          'O relatório de conciliação que você baixa no Portal do Parceiro do iFood. A Audry mostra, passo a passo, onde achar.',
      },
      {
        question: 'Preciso de computador ou de planilha?',
        answer: 'Não. A Audry funciona no celular, pelo navegador, e faz as contas por você.',
      },
      {
        question: 'A Audry pede o dinheiro de volta por mim?',
        answer:
          'Quem pede é você, no Portal do iFood. A Audry deixa a mensagem pronta e a lista de pedidos com as provas, para você só copiar e enviar.',
      },
      {
        question: 'Como funciona o teste grátis?',
        answer:
          'Você usa a Audry por 15 dias com tudo liberado, sem cadastrar cartão. Depois, escolhe um plano ou continua no Grátis.',
      },
      {
        question: 'O que acontece se eu não escolher um plano?',
        answer:
          'A conta passa para o plano Grátis. A Audry continua conferindo seus repasses e mostra o total achado no mês.',
      },
      {
        question: 'Outras pessoas podem ver os números da minha loja?',
        answer:
          'Não. Cada loja só enxerga os próprios dados. A Audry usa seus números só para conferir os repasses e mostrar o seu lucro.',
      },
      {
        question: 'A Audry tem ligação com o iFood?',
        answer:
          'Não. A Audry é independente e confere os números que o próprio iFood manda para você.',
      },
    ],
  },
  footer: {
    signInLabel: 'Entrar',
    trademarkNotice:
      'iFood é marca de seus respectivos donos. A Audry não tem ligação com o iFood.',
    copyrightOwner: 'Audry',
  },
} as const satisfies SiteContent;
