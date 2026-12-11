import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Alert, type AlertTone } from '../../../components/ui/Alert';
import { Card } from '../../../components/ui/Card';
import { HelpLink } from '../../../components/ui/HelpLink';
import { Logo } from '../../../components/ui/Logo';
import { helpArticleUrl } from '../../../lib/help-articles';
import { isLoginUrlError, loginErrorMessage, messages } from '../../../lib/messages';
import { toSafeNextPath } from '../../../lib/safe-next-path';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { CodePanel } from '../components/CodePanel';
import { EmailForm } from '../components/EmailForm';
import { GoogleButton } from '../components/GoogleButton';
import { type EmailCodeForm, useEmailCode } from '../hooks/use-email-code';
import { useResendCountdown } from '../hooks/use-resend-countdown';
import { useStandaloneMode } from '../hooks/use-standalone-mode';

type LoginNotice = { readonly tone: AlertTone; readonly text: string } | null;

const NOTICE_PARAMS = ['erro', 'aviso'] as const;
const INFO_NOTICES: Readonly<Record<string, string>> = {
  saiu: messages.login.signedOut,
  sessao: messages.login.sessionEnded,
};

/** Aviso vindo da URL: `?erro=` só da lista fechada (T-01-33) e `?aviso=saiu|sessao`. */
export function noticeFromParams(params: URLSearchParams): LoginNotice {
  const urlError = params.get('erro');
  if (urlError !== null && isLoginUrlError(urlError)) {
    return { tone: 'error', text: loginErrorMessage(urlError) };
  }
  const info = INFO_NOTICES[params.get('aviso') ?? ''];
  return info === undefined ? null : { tone: 'info', text: info };
}

// Lê o aviso uma vez e tira `erro`/`aviso` da barra de endereço (replace), mantendo o `next`.
function useUrlNoticeOnce(): LoginNotice {
  const [searchParams, setSearchParams] = useSearchParams();
  const [notice] = useState(() => noticeFromParams(searchParams));
  useEffect(() => {
    if (!NOTICE_PARAMS.some((name) => searchParams.has(name))) return;
    const kept = new URLSearchParams(searchParams);
    for (const name of NOTICE_PARAMS) kept.delete(name);
    setSearchParams(kept, { replace: true });
  }, [searchParams, setSearchParams]);
  return notice;
}

/** Depois do código certo: a sessão nova é lida de novo e o dono vai ao `next` validado. */
function useSignedInRedirect(nextPath: string): () => void {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    void navigate(nextPath, { replace: true });
  };
}

/**
 * Tela `/entrar` (CONTA-01, CONTA-02): Google como botão principal, e-mail com link e código de
 * 6 dígitos, avisos da URL e o rodapé "A Audry nunca pede a senha do seu Portal do iFood."
 * Exemplo: { path: '/entrar', element: <LoginPage /> }
 */
export function LoginPage() {
  useDocumentTitle(messages.login.documentTitle);
  const [searchParams] = useSearchParams();
  const [nextPath] = useState(() => toSafeNextPath(searchParams.get('next')));
  const notice = useUrlNoticeOnce();
  const form = useEmailCode({ onSignedIn: useSignedInRedirect(nextPath) });
  const isFormPhase = form.phase === 'form';
  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 py-8">
      <Card isFlatOnMobile>
        <LoginHeader />
        <LoginAlert form={form} notice={isFormPhase ? notice : null} />
        <GoogleButton nextPath={nextPath} variant={isFormPhase ? 'primary' : 'secondary'} />
        <OrDivider />
        {isFormPhase ? <EmailStep form={form} /> : <CodeStep form={form} />}
        <p className="text-label text-text-muted">{messages.login.footer}</p>
      </Card>
    </main>
  );
}

function LoginHeader() {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <Logo size={48} />
        <HelpLink topic={messages.login.helpTopic} href={helpArticleUrl('primeiros-passos')} />
      </div>
      <h1 className="text-heading font-bold">{messages.login.title}</h1>
      <p>{messages.login.subtitle}</p>
    </header>
  );
}

function LoginAlert({
  form,
  notice,
}: {
  readonly form: EmailCodeForm;
  readonly notice: LoginNotice;
}) {
  if (form.serverError !== null) return <Alert tone="error">{form.serverError}</Alert>;
  if (notice === null) return null;
  return <Alert tone={notice.tone}>{notice.text}</Alert>;
}

function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-label text-text-muted">
      <span aria-hidden="true" className="flex-1 border-t border-border" />
      {messages.login.divider}
      <span aria-hidden="true" className="flex-1 border-t border-border" />
    </div>
  );
}

function EmailStep({ form }: { readonly form: EmailCodeForm }) {
  const emailInputRef = useRef<HTMLInputElement>(null);
  return (
    <EmailForm
      email={form.email}
      emailError={form.emailError}
      isSending={form.isSending}
      emailInputRef={emailInputRef}
      onEmailChange={form.setEmail}
      onEmailBlur={form.validateEmailOnBlur}
      onSubmit={() => form.submitEmail() || emailInputRef.current?.focus()}
    />
  );
}

// No app instalado o código já aparece aberto (decisão 7 do dono); no navegador, atrás de um botão.
function CodeStep({ form }: { readonly form: EmailCodeForm }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const [isCodeRequested, setIsCodeRequested] = useState(false);
  const isStandalone = useStandaloneMode();
  const resendSecondsLeft = useResendCountdown(form.sentCount);
  useEffect(() => {
    if (form.sentCount > 0) headingRef.current?.focus();
  }, [form.sentCount]);
  return (
    <CodePanel
      headingRef={headingRef}
      codeInputRef={codeInputRef}
      isCodeOpen={isStandalone || isCodeRequested}
      code={form.code}
      codeError={form.codeError}
      isVerifying={form.isVerifying}
      resendSecondsLeft={resendSecondsLeft}
      isResending={form.isSending}
      onOpenCode={() => setIsCodeRequested(true)}
      onCodeChange={form.setCode}
      onSubmitCode={() => form.submitCode() || codeInputRef.current?.focus()}
      onUseOtherEmail={form.restartWithOtherEmail}
      onResend={form.resend}
    />
  );
}
