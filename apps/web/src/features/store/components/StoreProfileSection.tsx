import type { StoreSummary } from '@audry/contracts/store';
import { useMemo, useState } from 'react';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { messages } from '../../../lib/messages';
import { StoreProfileForm } from '../../onboarding/components/StoreProfileForm';
import {
  draftFromStore,
  saveErrorMessage,
  serverFieldErrors,
} from '../../onboarding/store-profile-validation';
import { useSaveStoreProfile } from '../hooks/use-save-store-profile';
import { SectionCard } from './SectionCard';
import { StoreProfileSummary } from './StoreProfileSummary';

export interface StoreProfileSectionProps {
  readonly store: StoreSummary;
}

const { myStore } = messages;

/**
 * Seção "Dados da loja" de Minha loja (acréscimo aprovado pelo dono em 2026-12-12): leitura com
 * "Editar dados"; a edição usa o mesmo formulário do passo 1, com "Salvar dados" e "Descartar
 * alteração", grava pelo `PATCH /stores/:storeId/settings` e mostra "Dados salvos.".
 * Exemplo: <StoreProfileSection store={store} />
 */
export function StoreProfileSection({ store }: StoreProfileSectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const save = useSaveStoreProfile(store.id, () => {
    setIsEditing(false);
    setNotice(myStore.profileSaved);
  });
  function openEditor(): void {
    save.reset();
    setNotice(null);
    setIsEditing(true);
  }
  return (
    <SectionCard title={myStore.profileTitle}>
      {notice === null ? null : <Alert tone="success">{notice}</Alert>}
      {isEditing ? (
        <StoreProfileEditor store={store} save={save} onDiscard={() => setIsEditing(false)} />
      ) : (
        <StoreProfileReadout store={store} onEdit={openEditor} />
      )}
    </SectionCard>
  );
}

function StoreProfileReadout(props: { readonly store: StoreSummary; readonly onEdit: () => void }) {
  return (
    <>
      <StoreProfileSummary store={props.store} />
      <div>
        <Button type="button" variant="ghost" size="md" onClick={props.onEdit}>
          {myStore.editProfile}
        </Button>
      </div>
    </>
  );
}

function StoreProfileEditor(props: {
  readonly store: StoreSummary;
  readonly save: ReturnType<typeof useSaveStoreProfile>;
  readonly onDiscard: () => void;
}) {
  const { save } = props;
  const fieldErrors = useMemo(() => serverFieldErrors(save.error), [save.error]);
  const alertMessage = saveErrorMessage(save.error);
  return (
    <>
      {alertMessage === null ? null : <Alert tone="error">{alertMessage}</Alert>}
      <StoreProfileForm
        submitLabel={myStore.saveProfile}
        isSaving={save.isSaving}
        serverErrors={fieldErrors}
        onValidSubmit={save.submit}
        initialDraft={draftFromStore(props.store)}
        extraActions={
          <Button type="button" variant="ghost" isFullWidthOnMobile onClick={props.onDiscard}>
            {myStore.discard}
          </Button>
        }
      />
    </>
  );
}
