// Roteiro dos prints do manual (plan 01-16, D-20): uma entrada por tela, na ordem em que o fluxo
// `manual-prints` passa por elas. Lista pura, sem I/O, conferida por
// tests/scripts/manual-print-list.test.ts. Ameaça T-01-56: só a loja e o e-mail fictícios.
// Uso: for (const print of MANUAL_PRINTS) { ... screenshot(`docs/manual/img/${print.file}`, 390, 844) }

/** Loja fictícia de todos os prints (a mesma dos exemplos do manual). */
export const FICTITIOUS_STORE = Object.freeze({
  name: 'Hamburgueria do Bairro',
  city: 'Campinas',
  menuType: 'Hamburgueria',
  salesChannel: 'iFood',
});

/** E-mail fictício que aparece no print da tela de entrada. */
export const FICTITIOUS_EMAIL = 'voce@example.com';

/** Tamanho do print: celular de 390 x 844 (largura conferida pelo teste do manual). */
export const PRINT_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/**
 * E-mail de login da execução: o fictício com um sufixo `+manual-N`, ainda em example.com.
 * O GoTrue manda 1 e-mail por minuto por endereço e a loja nasce uma vez por conta, então cada
 * execução usa uma conta nova. No celular, a tela só mostra a inicial "V", igual à do fictício.
 * @example runEmail(1765600000000) === 'voce+manual-1765600000000@example.com'
 * @param {number} stamp
 * @returns {string}
 */
export function runEmail(stamp) {
  const [local, domain] = FICTITIOUS_EMAIL.split('@');
  return `${local}+manual-${stamp}@${domain}`;
}

/**
 * Telas do manual. `route` é o caminho esperado na hora do print, `waitForText` é o texto que
 * precisa estar na página em até 10 s, `scrollTo` é o seletor levado ao topo antes do print
 * (null = topo da página) e `article` é o artigo de docs/manual que usa a imagem.
 */
export const MANUAL_PRINTS = Object.freeze([
  {
    file: '01-entrar.png',
    route: '/entrar',
    waitForText: 'Entrar com Google',
    scrollTo: null,
    article: '01-primeiros-passos',
    alt: 'Tela Entre na Audry com o botão Entrar com Google e o campo Seu e-mail preenchido com voce@example.com',
  },
  {
    file: '01-codigo.png',
    route: '/entrar',
    waitForText: 'Código de 6 dígitos',
    scrollTo: '#code-panel-title',
    article: '01-primeiros-passos',
    alt: 'Painel Olhe seu e-mail com o campo Código de 6 dígitos vazio e o botão Entrar com o código',
  },
  {
    file: '01-passo-1-loja.png',
    route: '/cadastro/1',
    waitForText: 'Continuar para o plano',
    scrollTo: null,
    article: '01-primeiros-passos',
    alt: 'Passo 1 de 3 do cadastro com a loja Hamburgueria do Bairro, em Campinas',
  },
  {
    file: '02-passo-2-plano.png',
    route: '/cadastro/2',
    waitForText: 'Comissão do seu contrato',
    scrollTo: null,
    article: '02-plano-do-ifood',
    alt: 'Passo 2 de 3 do cadastro com o Plano Entrega escolhido e a comissão de referência preenchida',
  },
  {
    file: '03-passo-3-promocao.png',
    route: '/cadastro/3',
    waitForText: 'Salvar promoção',
    scrollTo: 'form',
    article: '03-promocoes',
    alt: 'Formulário de promoção no passo 3 com o tipo Cupom e o valor de R$ 10',
  },
  {
    file: '03-lista-promocoes.png',
    route: '/cadastro/3',
    waitForText: 'Entrega grátis',
    scrollTo: 'h1',
    article: '03-promocoes',
    alt: 'Lista com duas promoções: Cupom de R$ 10,00 e Entrega grátis, cada uma com os botões Editar, Encerrar e Remover',
  },
  {
    file: '03-remover-promocao.png',
    route: '/cadastro/3',
    waitForText: 'Remover esta promoção?',
    scrollTo: null,
    article: '03-promocoes',
    alt: 'Aviso Remover esta promoção? com os botões Remover promoção e Manter promoção',
  },
  {
    file: '01-inicio.png',
    route: '/',
    waitForText: '2 promoções cadastradas',
    scrollTo: null,
    article: '01-primeiros-passos',
    alt: 'Tela Início da Hamburgueria do Bairro com o cartão Enviar relatório do iFood e o resumo da loja',
  },
  {
    file: '02-minha-loja-plano.png',
    route: '/minha-loja',
    waitForText: 'Plano Entrega',
    scrollTo: '#plano',
    article: '02-plano-do-ifood',
    alt: 'Minha loja na parte Plano do iFood, com o Plano Entrega e o botão Editar plano',
  },
]);
