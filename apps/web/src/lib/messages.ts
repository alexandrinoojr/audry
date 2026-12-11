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
    submittingCode: 'Entrando…',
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
