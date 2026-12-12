import type { StoreSummary } from '@audry/contracts/store';
import { messages } from '../../../lib/messages';
import { ChannelBadges, SummaryRow } from './StoreFacts';

export interface StoreProfileSummaryProps {
  readonly store: Pick<StoreSummary, 'name' | 'city' | 'menuType' | 'channels'>;
}

/**
 * Resumo somente leitura do perfil da loja em Minha loja (UI-SPEC E): nome, cidade, cardápio e
 * canais. Texto longo quebra dentro do cartão.
 * Exemplo: <StoreProfileSummary store={store} />
 */
export function StoreProfileSummary({ store }: StoreProfileSummaryProps) {
  return (
    <dl className="flex flex-col gap-4">
      <SummaryRow label={messages.myStore.nameLabel}>{store.name}</SummaryRow>
      <SummaryRow label={messages.home.cityLabel}>{store.city}</SummaryRow>
      <SummaryRow label={messages.home.menuTypeLabel}>
        {messages.menuTypes[store.menuType]}
      </SummaryRow>
      <SummaryRow label={messages.home.channelsLabel}>
        <ChannelBadges channels={store.channels} />
      </SummaryRow>
    </dl>
  );
}
