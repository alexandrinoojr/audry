import type { CampaignView } from '@audry/contracts/campaign';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Skeleton } from '../../../components/ui/Skeleton';
import { helpArticleUrl } from '../../../lib/help-articles';
import { campaignCountLabel, messages } from '../../../lib/messages';
import { PromotionCard, type PromotionCardActions } from './PromotionCard';

/** Estado da leitura da lista (TanStack Query). */
export type PromotionListStatus = 'pending' | 'error' | 'success';

export interface PromotionListProps extends PromotionCardActions {
  readonly status: PromotionListStatus;
  readonly campaigns: readonly CampaignView[];
  /** Hoje em São Paulo (`AAAA-MM-DD`). */
  readonly today: string;
  /** Promoção sendo encerrada agora, ou null. */
  readonly endingCampaignId: string | null;
  readonly onRetry: () => void;
  /** Botão "Adicionar promoção" do estado vazio (Minha loja); no passo 3 o rodapé já tem o seu. */
  readonly onAdd?: () => void;
}

/**
 * Lista de promoções (UI Considerations, list-collection): esqueleto enquanto carrega, `Alert` com
 * "Tentar de novo" no erro, estado vazio com o texto do UI-SPEC e o link do artigo 3, e cartões
 * empilhados com 16px de distância e o contador com plural certo. Rola com a página, sem
 * paginação (o teto de 20 abertas é da API).
 * Exemplo: <PromotionList status="success" campaigns={list} today={today} endingCampaignId={null} onRetry={refetch} onEdit={edit} onEnd={end} onRemove={ask} />
 */
export function PromotionList(props: PromotionListProps) {
  if (props.status === 'pending') return <PromotionListSkeleton />;
  if (props.status === 'error') return <PromotionListError onRetry={props.onRetry} />;
  if (props.campaigns.length === 0) return <PromotionListEmpty onAdd={props.onAdd} />;
  return (
    <section className="flex flex-col gap-4" aria-label={messages.onboarding.stepNames.promotions}>
      <p className="text-label font-bold text-text-muted">
        {campaignCountLabel(props.campaigns.length)}
      </p>
      <ul className="flex flex-col gap-4">
        {props.campaigns.map((campaign) => (
          <li key={campaign.id}>
            <PromotionCard
              campaign={campaign}
              today={props.today}
              isEnding={props.endingCampaignId === campaign.id}
              onEdit={props.onEdit}
              onEnd={props.onEnd}
              onRemove={props.onRemove}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PromotionListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{messages.global.loading}</span>
      {[0, 1].map((index) => (
        <div key={index} className="flex flex-col gap-2 rounded-lg border border-border p-4">
          <Skeleton shape="title" />
          <Skeleton shape="text" />
        </div>
      ))}
    </div>
  );
}

function PromotionListError({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Alert tone="error">{messages.home.loadFailed}</Alert>
      <Button type="button" variant="secondary" onClick={onRetry}>
        {messages.global.retry}
      </Button>
    </div>
  );
}

function PromotionListEmpty({ onAdd }: { readonly onAdd: (() => void) | undefined }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-4 md:p-6">
      <p className="text-body font-bold">{messages.promotionList.emptyTitle}</p>
      <p className="max-w-prose">{messages.promotionList.emptyBody}</p>
      {onAdd === undefined ? null : (
        <Button type="button" variant="secondary" onClick={onAdd}>
          {messages.promotionsStep.add}
        </Button>
      )}
      <a
        href={helpArticleUrl('promocoes')}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 font-bold text-link hover:underline"
      >
        {messages.promotionList.helpLink}
        <Icon name="external-link" size={16} />
        <span className="sr-only">{messages.global.opensInNewTab}</span>
      </a>
    </div>
  );
}
