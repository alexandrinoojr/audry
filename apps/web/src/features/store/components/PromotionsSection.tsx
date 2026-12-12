import { Button } from '../../../components/ui/Button';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { type PromotionManager, usePromotionManager } from '../hooks/use-promotion-manager';
import { PromotionList } from './PromotionList';
import { PromotionEditorPanel, PromotionNotices, PromotionRemoval } from './PromotionPanels';
import { SectionCard } from './SectionCard';

export interface PromotionsSectionProps {
  readonly storeId: string;
}

const PROMOTIONS_HELP = {
  topic: messages.promotionsStep.helpTopic,
  href: helpArticleUrl('promocoes'),
};

/**
 * Seção "Promoções" de Minha loja (CONTA-08, UI-SPEC E): os mesmos cartões do passo 3 (Editar,
 * Encerrar, Remover com confirmação) e "Adicionar promoção" (`secondary`), que abre o mesmo
 * `PromotionForm` na própria página com "Salvar promoção" e mostra "Promoção salva.".
 * Exemplo: <PromotionsSection storeId={store.id} />
 */
export function PromotionsSection({ storeId }: PromotionsSectionProps) {
  const promotions = usePromotionManager(storeId);
  return (
    <SectionCard title={messages.myStore.promotionsTitle} help={PROMOTIONS_HELP}>
      <PromotionNotices promotions={promotions} />
      <PromotionList
        status={promotions.status}
        campaigns={promotions.list}
        today={promotions.today}
        endingCampaignId={promotions.endingCampaignId}
        onRetry={promotions.refetch}
        {...(promotions.editor === null ? { onAdd: promotions.openNew } : {})}
        onEdit={promotions.openEdit}
        onEnd={promotions.endCampaign}
        onRemove={promotions.askRemove}
      />
      <PromotionsFooter promotions={promotions} />
      <PromotionRemoval promotions={promotions} />
    </SectionCard>
  );
}

// Com o formulário aberto, ele ocupa o lugar do botão; na lista vazia o botão já está no vazio.
function PromotionsFooter({ promotions }: { readonly promotions: PromotionManager }) {
  if (promotions.editor !== null) return <PromotionEditorPanel promotions={promotions} />;
  if (promotions.status !== 'success' || promotions.list.length === 0) return null;
  return (
    <div>
      <Button type="button" variant="secondary" onClick={promotions.openNew}>
        {messages.myStore.addPromotion}
      </Button>
    </div>
  );
}
