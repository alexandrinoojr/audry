import { MagicLinkConfirmSchema } from '@audry/contracts/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useApiClient } from '../../../app/app-services';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Logo } from '../../../components/ui/Logo';
import { ApiError } from '../../../lib/api-error';
import { loginErrorMessage, messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { confirmMagicLink } from '../api/auth-api';

/** `token_hash` da URL só se tiver o formato do contrato; senão null (nem chega à API). */
export function readTokenHash(params: URLSearchParams): string | null {
  const parsed = MagicLinkConfirmSchema.safeParse({ tokenHash: params.get('token_hash') ?? '' });
  return parsed.success ? parsed.data.tokenHash : null;
}

function confirmErrorMessage(error: Error): string {
  return error instanceof ApiError
    ? loginErrorMessage(error.code, 'confirm')
    : loginErrorMessage('');
}

// Só o toque chama a API (T-01-34): leitores de e-mail que abrem o link não gastam o token.
function useConfirmMagicLink() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (tokenHash: string) => confirmMagicLink(apiClient, { tokenHash }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      void navigate('/', { replace: true });
    },
  });
}

/**
 * Tela `/entrar/confirmar?token_hash=…` (CONTA-02): "Quase lá" e o botão "Entrar na Audry".
 * Exemplo: { path: '/entrar/confirmar', element: <ConfirmMagicLinkPage /> }
 */
export function ConfirmMagicLinkPage() {
  useDocumentTitle(messages.login.confirmDocumentTitle);
  const [searchParams] = useSearchParams();
  const [tokenHash] = useState(() => readTokenHash(searchParams));
  const confirm = useConfirmMagicLink();
  const failure = tokenHash === null ? messages.loginErrors.linkInvalid : null;
  const errorText = confirm.isError ? confirmErrorMessage(confirm.error) : failure;
  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 py-8">
      <Card isFlatOnMobile>
        <Logo size={48} />
        <h1 className="text-heading font-bold">{messages.login.confirmTitle}</h1>
        {errorText === null ? null : <ConfirmFailure text={errorText} />}
        {tokenHash === null || confirm.isError ? null : (
          <ConfirmAction
            isLoading={confirm.isPending || confirm.isSuccess}
            onConfirm={() => confirm.mutate(tokenHash)}
          />
        )}
      </Card>
    </main>
  );
}

function ConfirmAction(props: { readonly isLoading: boolean; readonly onConfirm: () => void }) {
  return (
    <>
      <p>{messages.login.confirmBody}</p>
      <Button
        type="button"
        isFullWidth
        isLoading={props.isLoading}
        loadingLabel={messages.login.signingIn}
        onClick={props.onConfirm}
      >
        {messages.login.confirmButton}
      </Button>
    </>
  );
}

function ConfirmFailure({ text }: { readonly text: string }) {
  return (
    <>
      <Alert tone="error">{text}</Alert>
      <Link to="/entrar" className="inline-flex min-h-11 items-center text-link underline">
        {messages.login.backToLogin}
      </Link>
    </>
  );
}
