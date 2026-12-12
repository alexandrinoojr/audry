import type { StoreSummary } from '@audry/contracts/store';
import type { UseQueryResult } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { StoreAccessError, storeAccessErrorKind } from '../../../app/errors/store-access-error';
import { Card } from '../../../components/ui/Card';
import { LoadFailedAlert } from '../../../components/ui/LoadFailedAlert';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { useFocusOnMount } from '../../../lib/use-focus-on-mount';
import { useMe } from '../../session/hooks/use-me';
import { PLAN_SECTION_ID, PlanSection } from '../components/PlanSection';
import { PromotionsSection } from '../components/PromotionsSection';
import { StoreProfileSection } from '../components/StoreProfileSection';
import { useStore } from '../hooks/use-store';

/**
 * Tela `/minha-loja` (CONTA-07, CONTA-08, UI-SPEC E): "Minha loja" com os dados da loja (editáveis,
 * decisão do dono em 2026-12-12), a seção "Plano do iFood" (`#plano`, ponto focal) e a seção
 * "Promoções". Carregando mostra o esqueleto; erro mostra o Alert com "Tentar de novo" (404 e 403
 * da loja mostram a tela de erro própria, sem revelar se o id existe). Aberta por
 * `/minha-loja#plano`, o foco vai ao título da seção do plano.
 * Exemplo: { path: 'minha-loja', element: <MyStorePage />, handle: { help } }
 */
export function MyStorePage() {
  useDocumentTitle(messages.myStore.documentTitle);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const isPlanAnchor = useLocation().hash === `#${PLAN_SECTION_ID}`;
  const store = useStore(useMe().data?.store?.id ?? null);
  const accessError = storeAccessErrorKind(store.error);
  if (accessError !== null) return <StoreAccessError kind={accessError} />;
  return (
    <>
      <PageHeader title={messages.myStore.title} headingRef={headingRef} />
      <MyStoreSections store={store} isPlanAnchor={isPlanAnchor} />
    </>
  );
}

function MyStoreSections(props: {
  readonly store: UseQueryResult<StoreSummary, Error>;
  readonly isPlanAnchor: boolean;
}) {
  const { store } = props;
  if (store.isError) return <LoadFailedAlert onRetry={() => void store.refetch()} />;
  if (!store.isSuccess) return <MyStoreSkeleton />;
  return (
    <>
      <StoreProfileSection store={store.data} />
      <PlanSection
        storeId={store.data.id}
        plan={store.data.ifoodPlan}
        isAnchorTarget={props.isPlanAnchor}
      />
      <PromotionsSection storeId={store.data.id} />
    </>
  );
}

// Mesma estrutura das seções reais (título, linhas e botão), sem salto ao carregar.
function MyStoreSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-8">
      <span className="sr-only">{messages.global.loading}</span>
      {[0, 1].map((index) => (
        <Card key={index}>
          <Skeleton shape="title" />
          <Skeleton shape="text" />
          <Skeleton shape="text" />
          <Skeleton shape="button" />
        </Card>
      ))}
    </div>
  );
}
