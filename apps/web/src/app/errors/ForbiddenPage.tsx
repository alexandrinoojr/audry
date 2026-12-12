import { messages } from '../../lib/messages';
import { ErrorScreen } from './ErrorScreen';
import { BackHomeButton } from './NotFoundPage';

/**
 * 403 (UI-SPEC G): "Você não tem acesso a essa loja." com "Voltar ao início".
 * Exemplo: if (kind === 'forbidden') return <ForbiddenPage />;
 */
export function ForbiddenPage() {
  return <ErrorScreen title={messages.global.forbidden} action={<BackHomeButton />} />;
}
