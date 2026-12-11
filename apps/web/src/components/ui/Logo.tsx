import mascotDarkUrl from '@audry/brand-tokens/assets/mascot-dark.svg';
import mascotLightUrl from '@audry/brand-tokens/assets/mascot-light.svg';

export type LogoVariant = 'light' | 'dark';
export type LogoSize = 32 | 48;

export interface LogoProps {
  /** `light` sobre fundo claro; `dark` sobre espresso (menu lateral). */
  readonly variant?: LogoVariant;
  readonly size?: LogoSize;
}

const MASCOT_URLS: Readonly<Record<LogoVariant, string>> = {
  light: mascotLightUrl,
  dark: mascotDarkUrl,
};

const WORD_SIZE_CLASSES: Readonly<Record<LogoSize, string>> = {
  32: 'text-body',
  48: 'text-heading',
};

const WORD_CLASSES: Readonly<Record<LogoVariant, string>> = {
  light: 'text-brand',
  dark: 'text-text-inverse',
};

/**
 * Mascote (arquivo local, decorativo ao lado da palavra) + "Audry" em 700 (UI-SPEC, Logo).
 * Exemplo: <Logo size={48} />
 */
export function Logo({ variant = 'light', size = 32 }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src={MASCOT_URLS[variant]} alt="" width={size} height={size} />
      <span className={`font-bold ${WORD_SIZE_CLASSES[size]} ${WORD_CLASSES[variant]}`}>Audry</span>
    </span>
  );
}
