import type { CampaignInput, CampaignView } from '@audry/contracts/campaign';
import { useMemo, useState } from 'react';
import type { ApiError } from '../../../lib/api-error';
import { messages } from '../../../lib/messages';
import { saoPauloDate } from '../../../lib/sao-paulo-date';
import { saveFailureMessage } from '../../../lib/save-error-message';
import {
  firstInvalidPromotionField,
  type PromotionFormErrors,
  promotionErrorsFromFieldPaths,
} from '../promotion-form-draft';
import { useEndCampaign, useRemoveCampaign, useSaveCampaign } from './use-campaign-mutations';
import { useCampaigns } from './use-campaigns';

/** Formulário aberto: promoção nova (`campaign` null) ou a edição de uma salva. */
export type PromotionEditor = { readonly campaign: CampaignView | null };

const NO_CAMPAIGNS: readonly CampaignView[] = [];
const NO_ERRORS: PromotionFormErrors = {};
const { promotionList, promotionErrors } = messages;

/** Erros de campo do 422 da API; outro erro não tem campo. */
export function promotionServerErrors(error: ApiError | null): PromotionFormErrors {
  if (error === null || error.status !== 422) return NO_ERRORS;
  return promotionErrorsFromFieldPaths(Object.keys(error.fields));
}

/** Frase do `Alert` de erro ao salvar a promoção, ou null (sem erro, ou já mostrado no campo). */
export function promotionSaveFailure(error: ApiError | null): string | null {
  if (error?.code === 'CAMPAIGN_LIMIT_REACHED') return promotionErrors.limitReached;
  const isShownInField = firstInvalidPromotionField(promotionServerErrors(error)) !== null;
  return saveFailureMessage(error, isShownInField);
}

function endFailure(error: ApiError | null): string | null {
  if (error === null) return null;
  return error.code === 'CAMPAIGN_NOT_STARTED' ? promotionList.notStarted : promotionList.endFailed;
}

/**
 * Tudo que uma tela de promoções precisa (passo 3 e Minha loja): a lista, o formulário aberto,
 * encerrar sem confirmação, remover com confirmação e a mensagem de sucesso ("Promoção salva.",
 * "Promoção encerrada hoje.", "Promoção removida.").
 * Exemplo: const promotions = usePromotionManager(storeId); promotions.openNew()
 */
export function usePromotionManager(storeId: string) {
  const campaigns = useCampaigns(storeId);
  const [editor, setEditor] = useState<PromotionEditor | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [removal, setRemoval] = useState<CampaignView | null>(null);
  const save = useSaveCampaign(storeId, () => finish(setEditor, setNotice, promotionList.saved));
  const end = useEndCampaign(storeId, () => setNotice(promotionList.ended));
  const remove = useRemoveCampaign(storeId, () =>
    finish(setRemoval, setNotice, promotionList.removed),
  );
  const serverErrors = useMemo(() => promotionServerErrors(save.error), [save.error]);
  function open(campaign: CampaignView | null): void {
    save.reset();
    setNotice(null);
    setEditor({ campaign });
  }
  return {
    status: campaigns.status,
    list: campaigns.data?.campaigns ?? NO_CAMPAIGNS,
    refetch: () => void campaigns.refetch(),
    today: saoPauloDate(new Date()),
    editor,
    notice,
    serverErrors,
    saveFailure: promotionSaveFailure(save.error),
    isSaving: save.isPending,
    openNew: () => open(null),
    openEdit: (campaign: CampaignView) => open(campaign),
    closeEditor: () => setEditor(null),
    submit: (input: CampaignInput) =>
      save.submit({ campaignId: editor?.campaign?.id ?? null, input }),
    endFailure: endFailure(end.error),
    endingCampaignId: end.pendingCampaignId,
    endCampaign: (campaign: CampaignView) => startItemAction(end, setNotice, campaign),
    removal,
    isRemoving: remove.isPending,
    removeFailure: remove.error === null ? null : promotionList.removeFailed,
    askRemove: (campaign: CampaignView) => openRemoval(remove, setRemoval, campaign),
    cancelRemove: () => setRemoval(null),
    confirmRemove: () => (removal === null ? undefined : remove.run(removal)),
  };
}

export type PromotionManager = ReturnType<typeof usePromotionManager>;

function finish<Closed>(
  close: (value: Closed | null) => void,
  setNotice: (notice: string) => void,
  notice: string,
): void {
  close(null);
  setNotice(notice);
}

function startItemAction(
  action: { readonly run: (campaign: CampaignView) => void; readonly reset: () => void },
  setNotice: (notice: string | null) => void,
  campaign: CampaignView,
): void {
  action.reset();
  setNotice(null);
  action.run(campaign);
}

function openRemoval(
  remove: { readonly reset: () => void },
  setRemoval: (campaign: CampaignView) => void,
  campaign: CampaignView,
): void {
  remove.reset();
  setRemoval(campaign);
}
