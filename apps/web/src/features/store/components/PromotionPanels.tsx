import { Alert } from '../../../components/ui/Alert';
import type { PromotionManager } from '../hooks/use-promotion-manager';
import { PromotionForm } from './PromotionForm';
import { RemovePromotionDialog } from './RemovePromotionDialog';

/**
 * Avisos da lista de promoções: sucesso em Alert neutro ("Promoção salva.", verde só para
 * dinheiro) e falha de encerrar em Alert de erro. Passo 3 e Minha loja.
 * Exemplo: <PromotionNotices promotions={promotions} />
 */
export function PromotionNotices({ promotions }: { readonly promotions: PromotionManager }) {
  return (
    <>
      {promotions.notice === null ? null : <Alert tone="success">{promotions.notice}</Alert>}
      {promotions.endFailure === null ? null : <Alert tone="error">{promotions.endFailure}</Alert>}
    </>
  );
}

/**
 * Formulário aberto (nova promoção ou edição), com o Alert "Não deu para salvar agora…" acima.
 * Exemplo: {promotions.editor === null ? null : <PromotionEditorPanel promotions={promotions} />}
 */
export function PromotionEditorPanel({ promotions }: { readonly promotions: PromotionManager }) {
  const campaign = promotions.editor?.campaign ?? null;
  return (
    <>
      {promotions.saveFailure === null ? null : (
        <Alert tone="error">{promotions.saveFailure}</Alert>
      )}
      <PromotionForm
        key={campaign?.id ?? 'new'}
        initialCampaign={campaign}
        isSaving={promotions.isSaving}
        serverErrors={promotions.serverErrors}
        onSubmit={promotions.submit}
        onDiscard={promotions.closeEditor}
      />
    </>
  );
}

/**
 * Confirmação de "Remover promoção" quando o dono pediu (o diálogo só existe nesse momento).
 * Exemplo: <PromotionRemoval promotions={promotions} />
 */
export function PromotionRemoval({ promotions }: { readonly promotions: PromotionManager }) {
  if (promotions.removal === null) return null;
  return (
    <RemovePromotionDialog
      campaign={promotions.removal}
      isRemoving={promotions.isRemoving}
      errorMessage={promotions.removeFailure}
      onConfirm={promotions.confirmRemove}
      onCancel={promotions.cancelRemove}
    />
  );
}
