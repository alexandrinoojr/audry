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

import type { SiteIconName } from '../lib/site-icons.ts';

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

export interface IconCard {
  readonly icon: SiteIconName;
  readonly title: string;
  readonly body: string;
}

export interface NumberedStep {
  readonly title: string;
  readonly body: string;
}

/** Linha de achado do exemplo fictício; valor em centavos inteiros. */
export interface ExampleFinding {
  readonly label: string;
  readonly amountCents: number;
}

/** Lucro de um canal no exemplo fictício; valor em centavos inteiros (positivo = lucro). */
export interface ExampleChannelProfit {
  readonly channel: string;
  readonly profitCents: number;
}

/** Texto que o leitor de tela ouve no lugar do desenho (o desenho fica aria-hidden). */
export interface ExampleMockup {
  readonly screenReaderSummary: string;
}

export interface FindingsMockup extends ExampleMockup {
  readonly totalLabel: string;
  readonly periodLabel: string;
  readonly items: readonly ExampleFinding[];
}

export interface RecoveryMockup extends ExampleMockup {
  readonly finding: ExampleFinding;
  /** Selo antes da troca na animação A2 (só aparece enquanto ela toca). */
  readonly contestedLabel: string;
  readonly statusLabel: string;
  readonly scoreLabel: string;
}

export interface ProfitMockup extends ExampleMockup {
  readonly channels: readonly ExampleChannelProfit[];
  readonly monthTotalLabel: string;
  readonly lossExample: { readonly label: string; readonly profitCents: number };
  readonly lossBadge: string;
}

export interface HomeScreenMockup extends ExampleMockup {
  readonly screenTitle: string;
  readonly foundLabel: string;
  readonly foundCents: number;
  readonly profitLabel: string;
  readonly profitCents: number;
  readonly tabs: readonly string[];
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
  /** Dados fictícios de todos os exemplos desenhados (UI-SPEC A, Animações). */
  readonly example: { readonly storeName: string; readonly caption: string };
  readonly pain: { readonly title: string; readonly cards: readonly IconCard[] };
  readonly howItWorks: { readonly title: string; readonly steps: readonly NumberedStep[] };
  readonly findings: {
    readonly title: string;
    readonly body: string;
    readonly mockup: FindingsMockup;
  };
  readonly recovery: {
    readonly title: string;
    readonly points: readonly string[];
    readonly mockup: RecoveryMockup;
  };
  readonly profit: {
    readonly title: string;
    readonly body: string;
    readonly mockup: ProfitMockup;
  };
  readonly mobileApp: {
    readonly title: string;
    readonly body: string;
    readonly points: readonly string[];
    readonly mockup: HomeScreenMockup;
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
  readonly finalCall: {
    readonly title: string;
    readonly ctaLabel: string;
    readonly support: string;
  };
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
      'A Audry confere os repasses do iFood, acha o que foi cobrado a mais e mostra onde a sua operação de delivery perde dinheiro. Teste 15 dias grátis, sem cartão.',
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
      'A Audry confere cada repasse do iFood, acha o que foi cobrado a mais e mostra como pedir de volta. E junta iFood, WhatsApp e balcão para mostrar onde a sua operação está perdendo dinheiro.',
    ctaLabel: TRY_FREE_LABEL,
    support: '15 dias grátis, sem cartão. A Audry nunca pede a senha do seu Portal do iFood.',
  },
  example: {
    storeName: 'Hamburgueria do Bairro',
    caption: 'Exemplo com dados fictícios',
  },
  pain: {
    title: 'Vendeu bastante e o dinheiro não bate?',
    cards: [
      {
        icon: 'arrow-down',
        title: 'O repasse veio menor do que deveria.',
        body: 'Comissão, taxa e ajuste saem de cada pedido. Conferir tudo isso na mão, pedido por pedido, não dá.',
      },
      {
        icon: 'alert',
        title: 'Desconto que você nem ativou saiu do seu bolso.',
        body: 'Cupom e promoção que você não criou também podem sair do seu repasse, sem nenhum aviso.',
      },
      {
        icon: 'search',
        title: 'Você não sabe se o prato dá lucro.',
        body: 'Depois de comissão, taxa, embalagem e ingrediente, pode sobrar pouco. Ou nada.',
      },
    ],
  },
  howItWorks: {
    title: 'Como a Audry funciona',
    steps: [
      {
        title: 'Envie o relatório do iFood',
        body: 'Baixe o relatório no Portal do Parceiro e envie para a Audry. Sem senha e sem planilha.',
      },
      {
        title: 'A Audry confere cada pedido',
        body: 'Ela compara o que deveria cair na sua conta com o que caiu de verdade.',
      },
      {
        title: 'Você vê o dinheiro e pede de volta',
        body: 'Cada cobrança a mais vem explicada, com a mensagem pronta para pedir o dinheiro de volta.',
      },
    ],
  },
  findings: {
    title: 'Cada cobrança a mais, explicada em uma frase.',
    body: 'Nada de código ou tabela. A Audry diz o que aconteceu e quanto foi, em português simples, com os pedidos como prova.',
    mockup: {
      totalLabel: 'A Audry achou',
      periodLabel: 'Neste mês',
      // Soma = R$ 1.558 (UI-SPEC A1); o teste de conteúdo confere a soma.
      items: [
        { label: 'Repasse veio menor', amountCents: 48700 },
        { label: 'Cobraram mais que o seu plano', amountCents: 61200 },
        { label: 'Desconto que você pagou sem saber', amountCents: 45900 },
      ],
      screenReaderSummary:
        'Exemplo: a Audry achou R$ 1.558 que o iFood ficou devendo à Hamburgueria do Bairro no mês: repasse menor de R$ 487, comissão acima do plano de R$ 612 e desconto pago sem saber de R$ 459.',
    },
  },
  recovery: {
    title: 'Peça de volta em poucos toques.',
    points: [
      'Mensagem pronta: é só copiar e colar no chat do Portal do iFood.',
      'Planilha de provas com os pedidos, as datas e os valores.',
      'A Audry confere os próximos repasses e mostra quando o dinheiro voltou.',
    ],
    mockup: {
      finding: { label: 'Cobraram mais que o seu plano', amountCents: 61200 },
      contestedLabel: 'Contestado',
      statusLabel: 'Recuperado',
      scoreLabel: 'Você já recuperou',
      screenReaderSummary:
        'Exemplo: a cobrança a mais de R$ 612 da Hamburgueria do Bairro foi pedida de volta e recuperada.',
    },
  },
  profit: {
    title: 'Onde a sua operação perde dinheiro, prato por prato e canal por canal.',
    body: 'Junte iFood, WhatsApp e balcão e veja o que sobra depois de comissão, taxa, ingrediente e embalagem. A Audry mostra quais pratos e canais estão segurando o seu lucro.',
    mockup: {
      // Soma = R$ 4.170 (UI-SPEC A3); o teste de conteúdo confere a soma.
      channels: [
        { channel: 'iFood', profitCents: 124000 },
        { channel: 'WhatsApp', profitCents: 205000 },
        { channel: 'Balcão', profitCents: 88000 },
      ],
      monthTotalLabel: 'Lucro do mês',
      lossExample: { label: 'X-Bacon no iFood', profitCents: -120 },
      lossBadge: 'Prejuízo',
      screenReaderSummary:
        'Exemplo: a Hamburgueria do Bairro lucrou R$ 4.170 no mês somando iFood, WhatsApp e balcão, mas cada X-Bacon vendido no iFood dá prejuízo de R$ 1,20.',
    },
  },
  mobileApp: {
    title: 'No seu celular, sem loja de aplicativos.',
    body: 'A Audry abre no navegador do celular. Para ter o ícone na tela inicial, é só instalar pelo próprio navegador.',
    points: [
      'Funciona no Android e no iPhone.',
      'Abre em tela cheia, com o ícone da Audry.',
      'Não precisa da Play Store nem da App Store.',
    ],
    mockup: {
      screenTitle: 'Início',
      foundLabel: 'A Audry achou neste mês',
      foundCents: 155800,
      profitLabel: 'Lucro do mês',
      profitCents: 417000,
      tabs: ['Início', 'Minha loja'],
      screenReaderSummary:
        'Exemplo da tela Início da Audry no celular: a Hamburgueria do Bairro vê R$ 1.558 achados e lucro de R$ 4.170 no mês.',
    },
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
        question: 'Vendo pouco pelo iFood. A Audry serve para mim?',
        answer:
          'Serve. No iFood, a Audry acha o dinheiro cobrado a mais. No WhatsApp e no balcão, ela mostra quanto sobra em cada venda e aponta onde a sua operação de delivery está perdendo dinheiro.',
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
  finalCall: {
    title: 'Veja quanto o iFood pode estar devendo a você.',
    ctaLabel: TRY_FREE_LABEL,
    support: '15 dias grátis, sem cartão.',
  },
  footer: {
    signInLabel: 'Entrar',
    trademarkNotice:
      'iFood é marca de seus respectivos donos. A Audry não tem ligação com o iFood.',
    copyrightOwner: 'Audry',
  },
} as const satisfies SiteContent;
