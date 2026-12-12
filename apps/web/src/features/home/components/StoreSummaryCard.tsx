import type { StoreSummary } from '@audry/contracts/store';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { campaignCountLabel, messages } from '../../../lib/messages';
import { ChannelBadges, ifoodPlanLabel, SummaryRow } from '../../store/components/StoreFacts';

export interface StoreSummaryCardProps {
  readonly store: StoreSummary;
}

/** Caminho da tela Minha loja. */
export const MY_STORE_PATH = '/minha-loja';
/** Seção "Plano do iFood" de Minha loja (`id="plano"`). */
export const MY_STORE_PLAN_PATH = `${MY_STORE_PATH}#plano`;

/**
 * Cartão "Sua loja" da Início (D-18): Cidade, Cardápio, Onde vende (selos neutros por canal) e
 * Plano ("Plano Entrega · comissão 23%", ou o selo "Plano a confirmar" com "Informar plano") e o
 * botão "Editar minha loja", mais a linha Promoções ("1 promoção cadastrada"). Texto longo quebra
 * dentro do cartão, sem rolagem lateral em 320px.
 * Exemplo: <StoreSummaryCard store={store} />
 */
export function StoreSummaryCard({ store }: StoreSummaryCardProps) {
  return (
    <section aria-labelledby="store-summary-title">
      <Card>
        <h2 id="store-summary-title" className="text-body font-bold">
          {messages.home.storeCardTitle}
        </h2>
        <dl className="flex flex-col gap-4">
          <SummaryRow label={messages.home.cityLabel}>{store.city}</SummaryRow>
          <SummaryRow label={messages.home.menuTypeLabel}>
            {messages.menuTypes[store.menuType]}
          </SummaryRow>
          <SummaryRow label={messages.home.channelsLabel}>
            <ChannelBadges channels={store.channels} />
          </SummaryRow>
          <SummaryRow label={messages.home.planLabel}>
            <PlanSummary plan={store.ifoodPlan} />
          </SummaryRow>
          <SummaryRow label={messages.home.promotionsLabel}>
            {campaignCountLabel(store.campaignCount)}
          </SummaryRow>
        </dl>
        <div>
          <Button href={MY_STORE_PATH} variant="secondary">
            {messages.home.editStore}
          </Button>
        </div>
      </Card>
    </section>
  );
}

function PlanSummary({ plan }: { readonly plan: StoreSummary['ifoodPlan'] }) {
  if (plan === null) return <PendingPlan />;
  return <>{ifoodPlanLabel(plan)}</>;
}

// D-08: sem plano, a Início avisa e oferece o único botão primary da tela.
function PendingPlan() {
  return (
    <div className="flex flex-col items-start gap-2">
      <Badge tone="warning" label={messages.home.planPending} />
      <p>{messages.home.planPendingBody}</p>
      <Button href={MY_STORE_PLAN_PATH} size="md">
        {messages.home.informPlan}
      </Button>
    </div>
  );
}
