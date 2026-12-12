import { messages } from '../../lib/messages';
import { Alert } from './Alert';
import { Button } from './Button';

export interface LoadFailedAlertProps {
  readonly onRetry: () => void;
}

/**
 * Falha ao carregar (UI-SPEC, Copywriting "Error state genérico"): `Alert` de erro sem detalhe
 * técnico e "Tentar de novo" (`secondary`). Início, Minha loja e lista de promoções.
 * Exemplo: if (store.isError) return <LoadFailedAlert onRetry={() => void store.refetch()} />;
 */
export function LoadFailedAlert({ onRetry }: LoadFailedAlertProps) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Alert tone="error">{messages.home.loadFailed}</Alert>
      <Button type="button" variant="secondary" onClick={onRetry}>
        {messages.global.retry}
      </Button>
    </div>
  );
}
