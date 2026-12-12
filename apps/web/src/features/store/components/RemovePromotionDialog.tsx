import type { CampaignView } from '@audry/contracts/campaign';
import { useRef } from 'react';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { describeCampaign } from '../../../lib/campaign-summary';
import { messages } from '../../../lib/messages';

export interface RemovePromotionDialogProps {
  readonly campaign: CampaignView;
  readonly isRemoving: boolean;
  /** Frase do erro da última tentativa, ou null. */
  readonly errorMessage: string | null;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/**
 * Confirmação de "Remover promoção" (UI-SPEC, Destructive confirmation; decisão 8 do dono):
 * "Remover esta promoção?", o corpo com a descrição da promoção, `danger` "Remover promoção" e
 * `secondary` "Manter promoção", que recebe o foco (o toque sem querer não apaga nada).
 * Exemplo: {target ? <RemovePromotionDialog campaign={target} isRemoving={false} errorMessage={null} onConfirm={remove} onCancel={close} /> : null}
 */
export function RemovePromotionDialog(props: RemovePromotionDialogProps) {
  const keepRef = useRef<HTMLButtonElement>(null);
  const { promotionList } = messages;
  return (
    <Modal
      title={promotionList.removeTitle}
      placement="center"
      initialFocusRef={keepRef}
      onClose={props.onCancel}
    >
      <p>{promotionList.removeBody(describeCampaign(props.campaign))}</p>
      {props.errorMessage === null ? null : <Alert tone="error">{props.errorMessage}</Alert>}
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button
          type="button"
          variant="danger"
          isLoading={props.isRemoving}
          loadingLabel={promotionList.removing}
          onClick={props.onConfirm}
        >
          {promotionList.remove}
        </Button>
        <Button ref={keepRef} type="button" variant="secondary" onClick={props.onCancel}>
          {promotionList.keep}
        </Button>
      </div>
    </Modal>
  );
}
