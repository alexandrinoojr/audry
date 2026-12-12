import type { StoreSummary } from '@audry/contracts/store';
import type { UseQueryResult } from '@tanstack/react-query';
import { StoreAccessError, storeAccessErrorKind } from '../../../app/errors/store-access-error';
import { Card } from '../../../components/ui/Card';
import { LoadFailedAlert } from '../../../components/ui/LoadFailedAlert';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { useMe } from '../../session/hooks/use-me';
import { useStore } from '../../store/hooks/use-store';
import { StoreSummaryCard } from '../components/StoreSummaryCard';
import { UploadSoonCard } from '../components/UploadSoonCard';

/**
 * Tela Início (`/`) em estado vazio (D-18): nome da loja como eyebrow, "Falta só trazer seus
 * números", o cartão "Enviar relatório do iFood" (Em breve) e o resumo "Sua loja". Carregando
 * mostra o esqueleto dos dois cartões; erro mostra o Alert com "Tentar de novo". Fica dentro da
 * casca do app (01-14), que traz o "?" e o "Sair da conta".
 * Exemplo: { index: true, element: <HomePage />, handle: { help } }
 */
export function HomePage() {
  useDocumentTitle(messages.home.documentTitle);
  const me = useMe();
  const store = useStore(me.data?.store?.id ?? null);
  const accessError = storeAccessErrorKind(store.error);
  if (accessError !== null) return <StoreAccessError kind={accessError} />;
  return (
    <>
      <HomeIntro storeName={store.data?.name ?? me.data?.store?.name ?? ''} />
      <HomeCards store={store} />
    </>
  );
}

function HomeIntro({ storeName }: { readonly storeName: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-label font-bold text-text-muted wrap-anywhere">{storeName}</p>
      <PageHeader title={messages.home.title} />
      <p className="max-w-prose">{messages.home.body}</p>
    </div>
  );
}

function HomeCards({ store }: { readonly store: UseQueryResult<StoreSummary, Error> }) {
  if (store.isError) return <LoadFailedAlert onRetry={() => void store.refetch()} />;
  if (!store.isSuccess) return <HomeCardsSkeleton />;
  return (
    <>
      <UploadSoonCard />
      <StoreSummaryCard store={store.data} />
    </>
  );
}

// Mesma estrutura dos dois cartões reais (ícone + título, texto, linhas e botão), sem salto.
function HomeCardsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">{messages.global.loading}</span>
      <Card>
        <div className="flex items-center gap-3">
          <Skeleton shape="icon" />
          <Skeleton shape="title" />
        </div>
        <Skeleton shape="text" />
      </Card>
      <Card>
        <Skeleton shape="title" />
        <Skeleton shape="text" />
        <Skeleton shape="text" />
        <Skeleton shape="text" />
        <Skeleton shape="button" />
      </Card>
    </div>
  );
}
