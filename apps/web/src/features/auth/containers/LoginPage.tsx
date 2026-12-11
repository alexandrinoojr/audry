import { useQueryClient } from '@tanstack/react-query';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Alert } from '../../../components/ui/Alert';
import { messages } from '../../../lib/messages';
import { toSafeNextPath } from '../../../lib/safe-next-path';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { CodePanel } from '../components/CodePanel';
import { EmailForm } from '../components/EmailForm';
import { type EmailCodeForm, useEmailCode } from '../hooks/use-email-code';

/** Depois do código certo: a sessão nova é lida de novo e o dono vai ao `next` validado. */
function useSignedInRedirect(): () => void {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = toSafeNextPath(searchParams.get('next'));
  return () => {
    void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    void navigate(nextPath, { replace: true });
  };
}

// O painel "Olhe seu e-mail" recebe o foco no h2 a cada envio aceito (UI-SPEC, Acessibilidade).
function useFocusOnSent(form: EmailCodeForm, headingRef: RefObject<HTMLHeadingElement | null>) {
  useEffect(() => {
    if (form.sentCount > 0) headingRef.current?.focus();
  }, [form.sentCount, headingRef]);
}

/**
 * Tela `/entrar` (CONTA-01, CONTA-02): e-mail com link e código de 6 dígitos.
 * Exemplo: { path: '/entrar', element: <LoginPage /> }
 */
export function LoginPage() {
  const form = useEmailCode({ onSignedIn: useSignedInRedirect() });
  const emailInputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const [isCodeRequested, setIsCodeRequested] = useState(false);
  useFocusOnSent(form, headingRef);
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-8">
      <h1 className="text-heading font-bold">{messages.login.title}</h1>
      <p>{messages.login.subtitle}</p>
      {form.serverError === null ? null : <Alert tone="error">{form.serverError}</Alert>}
      {form.phase === 'form' ? (
        <EmailForm
          email={form.email}
          emailError={form.emailError}
          isSending={form.isSending}
          emailInputRef={emailInputRef}
          onEmailChange={form.setEmail}
          onEmailBlur={form.validateEmailOnBlur}
          onSubmit={() => form.submitEmail() || emailInputRef.current?.focus()}
        />
      ) : (
        <CodePanel
          headingRef={headingRef}
          codeInputRef={codeInputRef}
          isCodeOpen={isCodeRequested}
          code={form.code}
          codeError={form.codeError}
          isVerifying={form.isVerifying}
          resendSecondsLeft={0}
          isResending={form.isSending}
          onOpenCode={() => setIsCodeRequested(true)}
          onCodeChange={form.setCode}
          onSubmitCode={() => form.submitCode() || codeInputRef.current?.focus()}
          onUseOtherEmail={form.restartWithOtherEmail}
          onResend={form.resend}
        />
      )}
      <p className="text-label text-text-muted">{messages.login.footer}</p>
    </main>
  );
}
