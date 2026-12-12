import type { MeResponse } from '@audry/contracts/me';

/** O que a casca do app mostra da conta: nome, e-mail, foto e o nome da loja. */
export interface ShellAccount {
  readonly fullName: string | null;
  readonly email: string;
  readonly avatarUrl: string | null;
  readonly storeName: string;
}

/**
 * Dados da conta para a TopBar, o SideMenu e a folha "Sua conta", a partir do `/me`.
 * Exemplo: shellAccountFrom(me).storeName === 'Hamburgueria do Bairro'
 */
export function shellAccountFrom(me: MeResponse): ShellAccount {
  return {
    fullName: me.user.fullName ?? null,
    email: me.user.email,
    avatarUrl: me.user.avatarUrl ?? null,
    storeName: me.store?.name ?? '',
  };
}
