import type { IfoodPlanView } from '@audry/contracts/ifood-plan';
import { SALES_CHANNELS, type StoreChannels } from '@audry/contracts/onboarding';
import type { ReactNode } from 'react';
import { Badge } from '../../../components/ui/Badge';
import { messages } from '../../../lib/messages';
import { toPercentLabel } from '../../../lib/percent-format';

/**
 * Plano informado em uma linha (UI-SPEC): nome do plano e a comissão em %.
 * Exemplo: ifoodPlanLabel({ planType: 'delivery', commissionRate: '0.2300', validFromDate }) === 'Plano Entrega · comissão 23%'
 */
export function ifoodPlanLabel(plan: Pick<IfoodPlanView, 'planType' | 'commissionRate'>): string {
  const planName = messages.ifoodPlanTypes[plan.planType];
  return messages.home.planValue(planName, toPercentLabel(plan.commissionRate));
}

/**
 * Linha rótulo/valor dos resumos da loja (Início e Minha loja): rótulo 14px/700 texto-suave e
 * valor que quebra dentro do cartão (sem rolagem lateral em 320px). Vai dentro de um `<dl>`.
 * Exemplo: <dl><SummaryRow label="Cidade">Campinas</SummaryRow></dl>
 */
export function SummaryRow(props: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-label font-bold text-text-muted">{props.label}</dt>
      <dd className="min-w-0 wrap-anywhere">{props.children}</dd>
    </div>
  );
}

/**
 * Selos neutros dos canais marcados, na ordem do passo 1 (iFood, WhatsApp, Balcão).
 * Exemplo: <ChannelBadges channels={{ ifood: true, whatsapp: false, counter: true }} />
 */
export function ChannelBadges({ channels }: { readonly channels: StoreChannels }) {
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
