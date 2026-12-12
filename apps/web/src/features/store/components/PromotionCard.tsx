import type { CampaignView } from '@audry/contracts/campaign';
import { useId } from 'react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { campaignDetail, campaignTitle, isCampaignEnded } from '../../../lib/campaign-summary';
import { messages } from '../../../lib/messages';

/** Ações de um cartão de promoção (o mesmo conjunto no passo 3 e em Minha loja). */
export interface PromotionCardActions {
  readonly onEdit: (campaign: CampaignView) => void;
  readonly onEnd: (campaign: CampaignView) => void;
  readonly onRemove: (campaign: CampaignView) => void;
}

export interface PromotionCardProps extends PromotionCardActions {
  readonly campaign: CampaignView;
  /** Hoje em São Paulo (`AAAA-MM-DD`): decide se "Encerrar promoção" ainda aparece. */
  readonly today: string;
  /** Esta promoção está sendo encerrada agora (o botão mostra "Salvando…"). */
  readonly isEnding: boolean;
}

/**
 * Cartão de uma promoção salva (UI-SPEC, passo 3): título em 700 ("Cupom de R$ 10,00"), linha de
 * detalhe ("Seg a sex · até 31/12/2026" ou "Sem data definida") e as ações `ghost` Editar,
 * Encerrar (some se já encerrada) e Remover (que só pede confirmação, decisão 8 do dono).
 * Exemplo: <PromotionCard campaign={campaign} today="2026-12-11" isEnding={false} onEdit={edit} onEnd={end} onRemove={ask} />
 */
export function PromotionCard(props: PromotionCardProps) {
  const titleId = useId();
  const { campaign } = props;
  return (
    <article aria-labelledby={titleId}>
      <Card>
        <div className="flex min-w-0 flex-col gap-1">
          <p id={titleId} className="text-body font-bold wrap-anywhere">
            {campaignTitle(campaign)}
          </p>
          <p className="text-label text-text-muted">{campaignDetail(campaign)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CardActions {...props} />
        </div>
      </Card>
    </article>
  );
}

function CardActions(props: PromotionCardProps) {
  const { campaign } = props;
  return (
    <>
      <Button type="button" variant="ghost" size="md" onClick={() => props.onEdit(campaign)}>
        {messages.promotionList.edit}
      </Button>
      {isCampaignEnded(campaign, props.today) ? null : (
        <Button
          type="button"
          variant="ghost"
          size="md"
          isLoading={props.isEnding}
          loadingLabel={messages.onboarding.saving}
          onClick={() => props.onEnd(campaign)}
        >
          {messages.promotionList.end}
        </Button>
      )}
      <Button type="button" variant="ghost" size="md" onClick={() => props.onRemove(campaign)}>
        {messages.promotionList.remove}
      </Button>
    </>
  );
}
