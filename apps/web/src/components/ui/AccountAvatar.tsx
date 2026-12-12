/** Único host de foto aceito (o mesmo da CSP `img-src` e do `/me`, T-01-50). */
const TRUSTED_AVATAR_ORIGIN = 'https://lh3.googleusercontent.com';

export interface AccountAvatarProps {
  /** Nome do perfil do Google, se houver; a inicial dele aparece sem foto. */
  readonly fullName: string | null;
  /** E-mail da conta: dá a inicial quando não há nome. */
  readonly email: string;
  readonly avatarUrl: string | null;
}

/**
 * Diz se a foto pode ser mostrada: só `https://lh3.googleusercontent.com/...`, conferido aqui além
 * da API (defesa em profundidade). Exemplo: isTrustedAvatarUrl('https://lh3.googleusercontent.com/a/x') === true
 */
export function isTrustedAvatarUrl(url: string | null): url is string {
  if (url === null) return false;
  return originOf(url) === TRUSTED_AVATAR_ORIGIN;
}

// Sem URL.canParse: o Safari do iOS 16 ainda não tem; endereço inválido vira null.
function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * Inicial em maiúscula do nome, ou do e-mail quando não há nome.
 * Exemplo: accountInitial('ana souza', 'x@y.com') === 'A'; accountInitial(null, 'bia@y.com') === 'B'
 */
export function accountInitial(fullName: string | null, email: string): string {
  const source = fullName?.trim() || email;
  return source.charAt(0).toLocaleUpperCase('pt-BR');
}

/**
 * Foto do Google (decorativa, `alt=""`, sem mandar o endereço do app) ou a inicial do nome num
 * círculo torrado com texto branco (UI-SPEC, "Conta no celular"). Ocupa o botão de 44px.
 * Exemplo: <AccountAvatar fullName={me.user.fullName ?? null} email={me.user.email} avatarUrl={null} />
 */
export function AccountAvatar(props: AccountAvatarProps) {
  if (isTrustedAvatarUrl(props.avatarUrl)) {
    return (
      <img
        src={props.avatarUrl}
        alt=""
        width={44}
        height={44}
        referrerPolicy="no-referrer"
        className="size-11 rounded-full"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-11 items-center justify-center rounded-full bg-brand font-bold text-surface"
    >
      {accountInitial(props.fullName, props.email)}
    </span>
  );
}
