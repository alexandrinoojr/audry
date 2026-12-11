import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../../app/app-services';
import { ApiError } from '../../../lib/api-error';
import { type LoginStage, loginErrorMessage, messages } from '../../../lib/messages';
import { requestEmailCode, verifyEmailCode } from '../api/auth-api';

export type LoginPhase = 'form' | 'sent';

export interface EmailCodeForm {
  readonly email: string;
  readonly setEmail: (value: string) => void;
  readonly emailError: string | null;
  readonly validateEmailOnBlur: () => void;
  /** Valida e envia; devolve false quando o e-mail está incompleto (a tela leva o foco ao campo). */
  readonly submitEmail: () => boolean;
  readonly isSending: boolean;
  readonly phase: LoginPhase;
  /** Cresce a cada envio aceito; a contagem do "Reenviar link" recomeça quando muda. */
  readonly sentCount: number;
  readonly code: string;
  readonly setCode: (value: string) => void;
  readonly codeError: string | null;
  /** Valida e confere o código; devolve false quando não tem 6 números. */
  readonly submitCode: () => boolean;
  readonly isVerifying: boolean;
  readonly serverError: string | null;
  readonly restartWithOtherEmail: () => void;
  readonly resend: () => void;
}

// Só formato, para feedback imediato (a regra de verdade é o Zod da API).
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_SHAPE = /^\d{6}$/;
const CODE_LENGTH = 6;

/** Erro de formato do e-mail digitado, ou null. Exemplo: emailFormatError('a@b') !== null */
export function emailFormatError(email: string): string | null {
  const trimmed = email.trim();
  if (trimmed.length <= 320 && EMAIL_SHAPE.test(trimmed)) return null;
  return messages.loginErrors.emailIncomplete;
}

/** Mantém só os 6 primeiros números (o dono pode colar "123 456"). */
export function normalizeCodeInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

function errorMessageFor(error: Error, stage: LoginStage): string {
  return error instanceof ApiError ? loginErrorMessage(error.code, stage) : loginErrorMessage('');
}

/**
 * Estado do login por e-mail: envio do link + código, conferência do código e erros já
 * traduzidos. O que foi digitado nunca some depois de erro do servidor.
 * Exemplo: const form = useEmailCode({ onSignedIn: () => navigate(next) });
 */
export function useEmailCode(options: { readonly onSignedIn: () => void }): EmailCodeForm {
  const fields = useLoginFields();
  const send = useSendMutation(fields);
  const verify = useVerifyMutation(fields, options.onSignedIn);
  return {
    ...fields.publicFields,
    // Pedido em andamento: um segundo toque (ou Enter) não gera outra chamada.
    submitEmail: () => send.isPending || submitEmail(fields, send.mutate),
    isSending: send.isPending,
    submitCode: () => verify.isPending || submitCode(fields, verify.mutate),
    isVerifying: verify.isPending,
    resend: () => send.mutate(fields.email.trim()),
  };
}

type LoginFields = ReturnType<typeof useLoginFields>;

function useLoginFields() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCodeValue] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [phase, setPhase] = useState<LoginPhase>('form');
  const [sentCount, setSentCount] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const publicFields = {
    email,
    setEmail,
    emailError,
    validateEmailOnBlur: () => setEmailError(email === '' ? null : emailFormatError(email)),
    phase,
    sentCount,
    code,
    setCode: (value: string) => setCodeValue(normalizeCodeInput(value)),
    codeError,
    serverError,
    restartWithOtherEmail: () =>
      resetToForm({ setPhase, setCodeValue, setCodeError, setServerError }),
  };
  const setters = { setEmailError, setCodeError, setPhase, setSentCount, setServerError };
  return { email, code, publicFields, ...setters };
}

function resetToForm(setters: {
  setPhase: (phase: LoginPhase) => void;
  setCodeValue: (value: string) => void;
  setCodeError: (value: string | null) => void;
  setServerError: (value: string | null) => void;
}): void {
  setters.setPhase('form');
  setters.setCodeValue('');
  setters.setCodeError(null);
  setters.setServerError(null);
}

function useSendMutation(fields: LoginFields) {
  const apiClient = useApiClient();
  return useMutation({
    mutationFn: (email: string) => requestEmailCode(apiClient, { email }),
    onMutate: () => fields.setServerError(null),
    onSuccess: () => {
      fields.setPhase('sent');
      fields.setSentCount((count) => count + 1);
    },
    onError: (error) => fields.setServerError(errorMessageFor(error, 'send')),
  });
}

function useVerifyMutation(fields: LoginFields, onSignedIn: () => void) {
  const apiClient = useApiClient();
  return useMutation({
    mutationFn: (payload: { email: string; code: string }) => verifyEmailCode(apiClient, payload),
    onMutate: () => fields.setServerError(null),
    onSuccess: onSignedIn,
    onError: (error) => fields.setServerError(errorMessageFor(error, 'verify')),
  });
}

function submitEmail(fields: LoginFields, mutate: (email: string) => void): boolean {
  const error = emailFormatError(fields.email);
  fields.setEmailError(error);
  if (error !== null) return false;
  mutate(fields.email.trim());
  return true;
}

function submitCode(
  fields: LoginFields,
  mutate: (payload: { email: string; code: string }) => void,
): boolean {
  const isComplete = CODE_SHAPE.test(fields.code);
  fields.setCodeError(isComplete ? null : messages.loginErrors.codeIncomplete);
  if (!isComplete) return false;
  mutate({ email: fields.email.trim(), code: fields.code });
  return true;
}
