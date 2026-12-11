import { SALES_CHANNELS } from '@audry/contracts/onboarding';
import type { StoreSummary } from '@audry/contracts/store';
import type { ReactNode } from 'react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { messages } from '../../../lib/messages';

export interface StoreSummaryCardProps {
  readonly store: StoreSummary;
}

/** Caminho da tela Minha loja (nasce na plan 01-14). */
export const MY_STORE_PATH = '/minha-loja';

/**
 * Cartão "Sua loja" da Início (D-18): Cidade, Cardápio e Onde vende (selos neutros por canal) e o
 * botão "Editar minha loja". Texto longo quebra dentro do cartão, sem rolagem lateral em 320px.
 * As linhas de Plano e Promoções entram nas plans 01-12 e 01-13.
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

function SummaryRow({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-label font-bold text-text-muted">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

function ChannelBadges({ channels }: { readonly channels: StoreSummary['channels'] }) {
  const active = SALES_CHANNELS.filter((channel) => channels[channel]);
  return (
    <ul className="flex flex-wrap gap-2">
      {active.map((channel) => (
        <li key={channel}>
          <Badge tone="neutral" label={messages.channels[channel]} />
        </li>
      ))}
    </ul>
  );
}
