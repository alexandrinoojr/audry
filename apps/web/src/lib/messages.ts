import { LOGIN_URL_ERRORS, type LoginUrlError } from '@audry/contracts/auth';

/**
 * Todos os textos da interface do app, em pt-BR, exatamente como no Copywriting do 01-UI-SPEC.
 * Organizado por tela; as próximas plans acrescentam as suas seções aqui.
 * Exemplo: messages.login.title === 'Entre na Audry'
 */
export const messages = {
  login: {
    documentTitle: 'Entrar — Audry',
    title: 'Entre na Audry',
    subtitle: 'Sem senha. Leva menos de um minuto.',
    google: 'Entrar com Google',
    divider: 'ou',
    emailLabel: 'Seu e-mail',
    emailHint: 'Use o mesmo e-mail da sua conta Google, se tiver.',
    sendLink: 'Receber link por e-mail',
    sending: 'Enviando…',
    sentTitle: 'Olhe seu e-mail',
    sentBody:
      'Se o endereço estiver certo, o link chega em instantes. Ele vale por 1 hora e só funciona uma vez.',
    openCode: 'Digite o código do e-mail',
    codeLabel: 'Código de 6 dígitos',
    codeHint: 'Está no mesmo e-mail, abaixo do botão.',
    submitCode: 'Entrar com o código',
    signingIn: 'Entrando…',
    useOtherEmail: 'Usar outro e-mail',
    resend: 'Reenviar link',
    resendIn: (seconds: number): string => `Reenviar em ${seconds}s`,
    footer: 'A Audry nunca pede a senha do seu Portal do iFood.',
    helpTopic: 'como entrar na Audry',
    confirmDocumentTitle: 'Quase lá — Audry',
    confirmTitle: 'Quase lá',
    confirmBody: 'Toque no botão para entrar na Audry.',
    confirmButton: 'Entrar na Audry',
    backToLogin: 'Voltar para o login',
    signedOut: 'Você saiu da conta.',
    sessionEnded: 'Sua sessão acabou. Entre de novo.',
  },
  loginErrors: {
    emailIncomplete: 'Esse e-mail parece incompleto. Exemplo: nome@email.com.',
    // Texto novo (não está no UI-SPEC): código vazio ou sem 6 números antes de chamar a API.
    codeIncomplete: 'Digite os 6 números do código.',
    codeInvalid: 'Esse código não confere ou venceu. Confira o e-mail ou peça um novo link.',
    tooManyAttempts: 'Muitas tentativas. Espere um pouco e peça um novo link.',
    tooManySends: 'Você já pediu vários links. Tente de novo mais tarde ou entre com o Google.',
    linkInvalid: 'Esse link venceu ou já foi usado. Peça um novo link.',
    googleCancelled: 'Você cancelou o login com Google. Pode tentar de novo.',
    general: 'Não deu para entrar agora. Tente de novo em instantes.',
  },
  onboarding: {
    progress: (step: number, name: string): string => `Passo ${step} de 3 · ${name}`,
    stepNames: { store: 'Sua loja', plan: 'Plano do iFood', promotions: 'Promoções' },
    saving: 'Salvando…',
    saveFailed: 'Não deu para salvar agora. O que você digitou continua aqui. Tente de novo.',
  },
  storeStep: {
    documentTitle: 'Passo 1 de 3 · Sua loja — Audry',
    title: 'Conte sobre a sua loja',
    nameLabel: 'Nome da loja',
    cityLabel: 'Cidade',
    menuTypeLabel: 'Tipo de cardápio',
    channelsLabel: 'Onde você vende?',
    channelsHint: 'Marque todos que usa. Pelo menos um.',
    submit: 'Continuar para o plano',
    // Texto novo (não está no UI-SPEC): assunto do HelpLink do passo 1.
    helpTopic: 'como cadastrar a sua loja',
  },
  storeStepErrors: {
    name: 'Escreva o nome da loja.',
    city: 'Escreva a cidade.',
    menuType: 'Escolha o tipo de cardápio.',
    channels: 'Marque pelo menos um lugar onde você vende.',
  },
  planStep: {
    documentTitle: 'Passo 2 de 3 · Plano do iFood — Audry',
    title: 'Qual é o seu plano no iFood?',
    body: 'Com o plano e a comissão, a Audry vê se o iFood cobrou mais do que o combinado.',
    commissionLabel: 'Comissão do seu contrato',
    commissionHint: 'Valor de referência. Confira no seu contrato.',
    // Variação do texto do UI-SPEC: sem valor de referência da API, a dica não diz "Valor de referência".
    commissionHintNoReference: 'Confira no seu contrato.',
    skip: 'Faço depois',
    unknownPlan: 'Não sei meu plano',
    unknownNotice:
      'Tudo bem. Marcamos como plano a confirmar. Quando achar, volte aqui ou em Minha loja.',
    submit: 'Continuar para as promoções',
    back: 'Voltar ao passo anterior',
    // Texto novo (não está no UI-SPEC): assunto do HelpLink do passo 2.
    helpTopic: 'onde achar o seu plano no iFood',
    validFromLabel: 'Vale desde',
    validFromToggle: 'Mudou de plano? Informe desde quando',
  },
  planStepErrors: {
    planType: 'Escolha um plano, ou toque em “Faço depois”.',
    commission: 'Digite um número de 0 a 100. Exemplo: 12,5.',
    // Texto novo (não está no UI-SPEC): data do "Vale desde" recusada (Minha loja, plan 01-14).
    validFrom: 'Confira a data. Ela não pode ser no futuro nem antes do cadastro da loja.',
  },
  ifoodPlanTypes: { basic: 'Plano Básico', delivery: 'Plano Entrega' },
  promotionsStep: {
    documentTitle: 'Passo 3 de 3 · Promoções — Audry',
    title: 'Você ativou alguma promoção?',
    body: 'Marque só as que foram ideia sua. Desconto que você não pediu pode ser cobrança a mais, e a Audry avisa.',
    add: 'Adicionar promoção',
    addAnother: 'Adicionar outra promoção',
    noPromotions: 'Não ativei nenhuma promoção',
    skip: 'Faço depois',
    complete: 'Concluir cadastro',
    back: 'Voltar ao passo anterior',
    // Texto novo (não está no UI-SPEC): assunto do HelpLink do passo 3.
    helpTopic: 'como cadastrar suas promoções',
    // Texto novo (não está no UI-SPEC): rótulo do botão enquanto conclui o cadastro.
    completing: 'Concluindo…',
  },
  promotionForm: {
    typeLabel: 'Que tipo de promoção?',
    valueLabel: 'Valor do desconto',
    // Texto novo (não está no UI-SPEC): nome do grupo "R$ | %" para o leitor de tela.
    valueKindLabel: 'Desconto em reais ou em porcentagem',
    amountKind: 'R$',
    rateKind: '%',
    startLabel: 'Começa em (opcional)',
    endLabel: 'Termina em (opcional)',
    weekdaysLabel: 'Em quais dias vale?',
    allDays: 'Todos os dias',
    // "Vale em: seg, ter, qua" (UI-SPEC, WeekdayChips).
    weekdaysSummary: (days: string): string => `Vale em: ${days}`,
    save: 'Salvar promoção',
    discard: 'Descartar promoção',
  },
  promotionErrors: {
    type: 'Escolha o tipo de promoção.',
    value: 'Digite o valor do desconto.',
    endDate: 'A data final não pode ser antes da inicial.',
    weekdays: 'Marque pelo menos um dia.',
    // Texto novo (não está no UI-SPEC): data de início recusada pela API (formato inválido).
    startDate: 'Confira a data.',
    // Texto novo (não está no UI-SPEC): 21ª promoção aberta (422 CAMPAIGN_LIMIT_REACHED).
    limitReached: 'Você já tem 20 promoções valendo. Encerre ou remova uma para cadastrar outra.',
  },
  campaignTypes: {
    coupon: 'Cupom',
    item_discount: 'Desconto em item',
    free_delivery: 'Entrega grátis',
    menu_percentage: '% no cardápio',
  },
  // Rótulos curtos dos dias (0 = domingo), como nos WeekdayChips do UI-SPEC.
  weekdayChips: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
  // Nomes dos dias no resumo da promoção ("seg a sex", "sáb e dom").
  weekdayShortNames: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
  promotionSummary: {
    allDays: 'todos os dias',
    noDates: 'Sem data definida',
    // Textos novos (não estão no UI-SPEC): período com só início ou com início e fim.
    from: (date: string): string => `desde ${date}`,
    until: (date: string): string => `até ${date}`,
    between: (start: string, end: string): string => `de ${start} até ${end}`,
    // "Cupom de R$ 10,00", "10% no cardápio" (UI-SPEC, Resumo da promoção).
    couponOf: (value: string): string => `Cupom de ${value}`,
    // Texto novo (não está no UI-SPEC): título do desconto em item.
    itemDiscountOf: (value: string): string => `Desconto em item de ${value}`,
    menuPercentage: (percent: string): string => `${percent} no cardápio`,
    freeDelivery: 'Entrega grátis',
  },
  promotionList: {
    emptyTitle: 'Nenhuma promoção cadastrada',
    emptyBody:
      'Se você ativou cupom, desconto ou entrega grátis no iFood, cadastre aqui. Assim a Audry não confunde com cobrança a mais.',
    // Texto novo (não está no UI-SPEC): assunto do link do artigo 3 no estado vazio.
    helpLink: 'Como cadastrar promoções',
    edit: 'Editar promoção',
    end: 'Encerrar promoção',
    remove: 'Remover promoção',
    keep: 'Manter promoção',
    removeTitle: 'Remover esta promoção?',
    removeBody: (description: string): string =>
      `Vamos apagar “${description}”. Se o iFood já descontou isso de pedidos antigos, a Audry pode achar que foi cobrança a mais. Se a promoção só terminou, use Encerrar.`,
    saved: 'Promoção salva.',
    ended: 'Promoção encerrada hoje.',
    removed: 'Promoção removida.',
    // Textos novos (não estão no UI-SPEC): falhas de encerrar e remover.
    notStarted: 'Essa promoção ainda não começou. Para tirar da lista, use Remover.',
    endFailed: 'Não deu para encerrar agora. Tente de novo.',
    removeFailed: 'Não deu para remover agora. Tente de novo.',
    removing: 'Removendo…',
  },
  menuTypes: {
    burger: 'Hamburgueria',
    acai: 'Açaí',
    meal_box: 'Marmitaria',
    pizza: 'Pizzaria',
    snack_bar: 'Lanchonete',
    other: 'Outro',
  },
  channels: { ifood: 'iFood', whatsapp: 'WhatsApp', counter: 'Balcão' },
  home: {
    // Texto novo (não está no UI-SPEC): título da aba da Início.
    documentTitle: 'Início — Audry',
    title: 'Falta só trazer seus números',
    body: 'Assim que você enviar o relatório do iFood, a Audry confere seus repasses e mostra se tem dinheiro a recuperar.',
    uploadTitle: 'Enviar relatório do iFood',
    uploadBody: 'Aqui você vai mandar o relatório de conciliação do Portal.',
    soon: 'Em breve',
    storeCardTitle: 'Sua loja',
    cityLabel: 'Cidade',
    menuTypeLabel: 'Cardápio',
    channelsLabel: 'Onde vende',
    editStore: 'Editar minha loja',
    planLabel: 'Plano',
    planValue: (planName: string, percent: string): string => `${planName} · comissão ${percent}%`,
    planPending: 'Plano a confirmar',
    planPendingBody: 'Sem o plano, a Audry não consegue dizer se a comissão veio certa.',
    informPlan: 'Informar plano',
    promotionsLabel: 'Promoções',
    loadFailed: 'Não deu para carregar agora. Seus dados estão salvos. Tente de novo.',
    // Texto novo (não está no UI-SPEC): assunto do HelpLink da Início.
    helpTopic: 'primeiros passos na Audry',
  },
  shell: {
    home: 'Início',
    myStore: 'Minha loja',
    // Texto novo (não está no UI-SPEC): nome da navegação principal para o leitor de tela.
    navLabel: 'Menu principal',
    openAccount: 'Abrir menu da conta',
  },
  myStore: {
    // Texto novo (não está no UI-SPEC): título da aba de Minha loja.
    documentTitle: 'Minha loja — Audry',
    title: 'Minha loja',
    // Edição do perfil da loja: acréscimo aprovado pelo dono em 2026-12-12 (fora do UI-SPEC).
    profileTitle: 'Dados da loja',
    nameLabel: 'Nome',
    editProfile: 'Editar dados',
    saveProfile: 'Salvar dados',
    profileSaved: 'Dados salvos.',
    planTitle: 'Plano do iFood',
    validFrom: (date: string): string => `Vale desde ${date}`,
    editPlan: 'Editar plano',
    savePlan: 'Salvar plano',
    planSaved: 'Plano salvo.',
    discard: 'Descartar alteração',
    promotionsTitle: 'Promoções',
    addPromotion: 'Adicionar promoção',
  },
  account: {
    title: 'Sua conta',
    signOut: 'Sair da conta',
    signingOut: 'Saindo…',
    signOutFailed: 'Não deu para sair agora. Confira a internet e tente de novo.',
  },
  global: {
    loading: 'Carregando…',
    notFound: 'Não achamos essa página.',
    backHome: 'Voltar ao início',
    forbidden: 'Você não tem acesso a essa loja.',
    renderError: 'Algo deu errado aqui. Tente de novo.',
    reload: 'Recarregar a página',
    offline: 'Sem conexão. Confira a internet e tente de novo.',
    retry: 'Tentar de novo',
    opensInNewTab: '(abre em nova aba)',
  },
} as const;

/**
 * Contador de promoções com plural certo (UI-SPEC, zero-one-many).
 * Exemplo: campaignCountLabel(0) === 'Nenhuma promoção cadastrada'; campaignCountLabel(3) === '3 promoções cadastradas'
 */
export function campaignCountLabel(total: number): string {
  if (total === 0) return 'Nenhuma promoção cadastrada';
  if (total === 1) return '1 promoção cadastrada';
  return `${total} promoções cadastradas`;
}

/** Etapa do login em que o erro aconteceu (o mesmo 429 tem frases diferentes no envio e no código). */
export type LoginStage = 'send' | 'verify' | 'confirm';

const URL_ERROR_MESSAGES: Readonly<Record<LoginUrlError, string>> = {
  oauth_cancelled: messages.loginErrors.googleCancelled,
  oauth_failed: messages.loginErrors.general,
  flow_expired: messages.loginErrors.general,
  link_invalid: messages.loginErrors.linkInvalid,
};

function rateLimitMessage(stage: LoginStage): string {
  return stage === 'send'
    ? messages.loginErrors.tooManySends
    : messages.loginErrors.tooManyAttempts;
}

/**
 * Traduz o código de erro da API (ou do `?erro=` da URL) na frase do UI-SPEC; o resto vira a
 * falha geral. Nunca mostra o código nem detalhe técnico.
 * Exemplo: loginErrorMessage('RATE_LIMITED', 'send') === messages.loginErrors.tooManySends
 */
export function loginErrorMessage(code: string, stage: LoginStage = 'verify'): string {
  if (code === 'RATE_LIMITED') return rateLimitMessage(stage);
  if (code === 'CODE_INVALID') return messages.loginErrors.codeInvalid;
  if (code === 'LINK_INVALID') return messages.loginErrors.linkInvalid;
  if (isLoginUrlError(code)) return URL_ERROR_MESSAGES[code];
  return messages.loginErrors.general;
}

/** Lista fechada do `?erro=` (T-01-33): qualquer outro valor é ignorado pela tela. */
export function isLoginUrlError(value: string): value is LoginUrlError {
  return (LOGIN_URL_ERRORS as readonly string[]).includes(value);
}
