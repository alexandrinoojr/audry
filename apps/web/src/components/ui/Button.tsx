import type { MouseEvent, ReactNode, Ref } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'lg' | 'md';

interface ButtonBaseProps {
  readonly children: ReactNode;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly isFullWidth?: boolean;
  /** Largura total só abaixo de md (rodapé de ação fixo do celular); a partir de md, largura do rótulo. */
  readonly isFullWidthOnMobile?: boolean;
}

export interface ActionButtonProps extends ButtonBaseProps {
  readonly type: 'button' | 'submit';
  readonly onClick?: () => void;
  readonly isLoading?: boolean;
  /** Rótulo durante `isLoading` (ex.: "Enviando…"). */
  readonly loadingLabel?: string;
  readonly isDisabled?: boolean;
  /** Para quem precisa levar o foco ao botão (ex.: "Manter promoção" no diálogo). */
  readonly ref?: Ref<HTMLButtonElement>;
  readonly href?: never;
}

export interface LinkButtonProps extends ButtonBaseProps {
  /** Navegação: vira `<a>` (ex.: "Entrar com Google"). */
  readonly href: string;
}

export type ButtonProps = ActionButtonProps | LinkButtonProps;

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-center text-body font-bold motion-safe:transition-colors aria-disabled:cursor-not-allowed aria-disabled:opacity-60';

const VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-brand text-surface hover:bg-brand-strong active:bg-brand-strong',
  secondary: 'border-2 border-brand bg-transparent text-link hover:bg-surface-soft',
  ghost: 'text-link hover:underline',
  danger: 'bg-feedback-loss text-surface hover:bg-feedback-loss-text',
};

// min-h: o rótulo quebra em até 2 linhas em 320px e a altura cresce; nunca corta (UI-SPEC).
const SIZE_CLASSES: Readonly<Record<ButtonSize, string>> = { lg: 'min-h-12', md: 'min-h-11' };

function widthClasses(props: ButtonBaseProps): string {
  if (props.isFullWidth === true) return 'w-full';
  return props.isFullWidthOnMobile === true ? 'w-full md:w-auto' : '';
}

function buttonClasses(props: ButtonBaseProps): string {
  const width = widthClasses(props);
  return [
    BASE_CLASSES,
    VARIANT_CLASSES[props.variant ?? 'primary'],
    SIZE_CLASSES[props.size ?? 'lg'],
    width,
  ].join(' ');
}

function isLinkButton(props: ButtonProps): props is LinkButtonProps {
  return typeof props.href === 'string';
}

/**
 * Botão único do app (skill frontend §2.3). `isLoading` troca o rótulo e ignora novos toques
 * (fica `aria-disabled`, sem perder o foco); com `href` renderiza `<a>`.
 * Exemplo: <Button type="submit" isLoading={isSending} loadingLabel="Enviando…">Receber link</Button>
 */
export function Button(props: ButtonProps) {
  if (isLinkButton(props)) {
    return (
      <a href={props.href} className={buttonClasses(props)}>
        {props.children}
      </a>
    );
  }
  return <ActionButton {...props} />;
}

function ActionButton(props: ActionButtonProps) {
  const isBlocked = props.isLoading === true || props.isDisabled === true;
  function handleClick(event: MouseEvent<HTMLButtonElement>): void {
    if (isBlocked) {
      event.preventDefault();
      return;
    }
    props.onClick?.();
  }
  return (
    <button
      ref={props.ref}
      type={props.type}
      className={buttonClasses(props)}
      aria-disabled={isBlocked ? true : undefined}
      aria-busy={props.isLoading === true ? true : undefined}
      onClick={handleClick}
    >
      {props.isLoading === true ? (props.loadingLabel ?? props.children) : props.children}
    </button>
  );
}
