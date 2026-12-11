import type { StoreSummary } from '@audry/contracts/store';
import type { UseQueryResult } from '@tanstack/react-query';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { HelpLink } from '../../../components/ui/HelpLink';
import { Logo } from '../../../components/ui/Logo';
import { Skeleton } from '../../../components/ui/Skeleton';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { SignOutButton } from '../../auth/components/SignOutButton';
import { useMe } from '../../session/hooks/use-me';
import { useStore } from '../../store/hooks/use-store';
import { StoreSummaryCard } from '../components/StoreSummaryCard';
import { UploadSoonCard } from '../components/UploadSoonCard';

/**
 * Tela Início (`/`) em estado vazio (D-18): nome da loja como eyebrow, "Falta só trazer seus
 * números", o cartão "Enviar relatório do iFood" (Em breve) e o resumo "Sua loja". Carregando
 * mostra o esqueleto dos dois cartões; erro mostra o Alert com "Tentar de novo". O cabeçalho com
 * "Sair da conta" fica aqui até a casca do app (01-14).
 * Exemplo: { index: true, element: <HomePage /> }
 */
export function HomePage() {
  useDocumentTitle(messages.home.documentTitle);
  const me = useMe();
  const store = useStore(me.data?.store?.id ?? null);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <header className="flex items-start justify-between gap-4">
        <Logo />
        <div className="flex items-start gap-2">
          <HelpLink topic={messages.home.helpTopic} href={helpArticleUrl('primeiros-passos')} />
          <SignOutButton />
        </div>
      </header>
      <main className="flex flex-col gap-6">
        <HomeIntro storeName={store.data?.name ?? me.data?.store?.name ?? ''} />
        <HomeCards store={store} />
      </main>
    </div>
  );
}

function HomeIntro({ storeName }: { readonly storeName: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-label font-bold text-text-muted wrap-anywhere">{storeName}</p>
      <h1 className="text-heading font-bold">{messages.home.title}</h1>
      <p className="max-w-prose">{messages.home.body}</p>
    </div>
  );
}

function HomeCards({ store }: { readonly store: UseQueryResult<StoreSummary, Error> }) {
  if (store.isError) return <HomeLoadError onRetry={() => void store.refetch()} />;
  if (!store.isSuccess) return <HomeCardsSkeleton />;
  return (
    <>
      <UploadSoonCard />
      <StoreSummaryCard store={store.data} />
    </>
  );
}

function HomeLoadError({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="error">{messages.home.loadFailed}</Alert>
      <div>
        <Button type="button" variant="secondary" onClick={onRetry}>
          {messages.global.retry}
        </Button>
      </div>
    </div>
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
