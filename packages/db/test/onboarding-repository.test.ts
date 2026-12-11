import { describe, expect, it } from 'vitest';
import { StoreAlreadyExistsError } from '../src/errors';
import { type CreateStoreWithOwnerInput, createStoreWithOwner } from '../src/onboarding-repository';
import { RecordingDbClient } from './fakes/recording-db-client';

const USER_ID = '4f9c1f8e-2b7a-4c1d-9e3f-0a1b2c3d4e5f';
const EXISTING_STORE_ID = 'cccccccc-0000-4000-8000-000000000000';

const INPUT: CreateStoreWithOwnerInput = {
  userId: USER_ID,
  email: 'dono@audry.test',
  fullName: null,
  store: {
    name: 'Hamburgueria Teste',
    city: 'Cidade Teste',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: false, counter: true },
  },
};

function storeRowFor(storeId: string): Record<string, unknown> {
  return {
    id: storeId,
    name: 'Hamburgueria Teste',
    city: 'Cidade Teste',
    menu_type: 'burger',
    has_ifood_channel: true,
    has_whatsapp_channel: false,
    has_counter_channel: true,
    onboarding_completed_at: null,
  };
}

describe('createStoreWithOwner (sem banco)', () => {
  it('perfil, trava, checagem, loja, vínculo e leitura, tudo dentro de uma transação', async () => {
    const db = new RecordingDbClient().replyWith('FROM public.stores AS s', [storeRowFor('id')]);

    const store = await createStoreWithOwner(db, INPUT);

    const texts = db.queries.map((query) => query.text);
    expect(texts[0]).toBe('BEGIN');
    expect(texts[2]).toContain('INSERT INTO public.profiles');
    expect(texts[3]).toContain('FOR UPDATE');
    expect(texts[4]).toContain("role = 'owner'");
    expect(texts[5]).toContain('INSERT INTO public.stores');
    expect(texts[6]).toContain('INSERT INTO public.store_members');
    expect(texts.at(-1)).toBe('COMMIT');
    expect(store.channels).toEqual({ ifood: true, whatsapp: false, counter: true });
  });

  it('gera o UUID da loja no app e usa o mesmo id na loja e no vínculo', async () => {
    const db = new RecordingDbClient().replyWith('FROM public.stores AS s', [storeRowFor('id')]);

    await createStoreWithOwner(db, INPUT);

    const storeId = db.queries[5]?.values[0];
    expect(String(storeId)).toMatch(/^[0-9a-f-]{36}$/);
    expect(db.queries[6]?.values).toEqual([storeId, USER_ID]);
    expect(db.queries.some((query) => /\bRETURNING\b/i.test(query.text))).toBe(false);
  });

  it('conta que já tem loja: StoreAlreadyExistsError, ROLLBACK e nenhuma loja inserida', async () => {
    const db = new RecordingDbClient().replyWith("role = 'owner'", [
      { store_id: EXISTING_STORE_ID },
    ]);

    await expect(createStoreWithOwner(db, INPUT)).rejects.toBeInstanceOf(StoreAlreadyExistsError);
    expect(db.queries.some((query) => query.text.includes('INSERT INTO public.stores'))).toBe(
      false,
    );
    expect(db.queries.at(-1)?.text).toBe('ROLLBACK');
  });

  it('loja invisível ao dono logo após criar vira erro (e ROLLBACK), nunca null silencioso', async () => {
    const db = new RecordingDbClient();

    await expect(createStoreWithOwner(db, INPUT)).rejects.toThrow(/not visible to its owner/);
    expect(db.queries.at(-1)?.text).toBe('ROLLBACK');
  });
});
