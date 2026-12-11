import { Icon, type IconName } from './Icon';

export type BadgeTone = 'neutral' | 'warning' | 'money' | 'loss';

export interface BadgeProps {
  readonly tone: BadgeTone;
  readonly label: string;
  /** Ícone de 16px; sem ele vale o do tom (warning, money e loss têm; neutral não tem). */
  readonly icon?: IconName;
}

// Verde só é dinheiro e vermelho só é perda (UI-SPEC, Color); o estado sempre leva rótulo.
const TONE_CLASSES: Readonly<Record<BadgeTone, string>> = {
  neutral: 'border border-border bg-surface-soft text-text',
  warning: 'bg-feedback-warning-bg text-feedback-warning-text',
  money: 'bg-feedback-money-bg text-feedback-money-text',
  loss: 'bg-feedback-loss-bg text-feedback-loss-text',
};

const TONE_ICONS: Readonly<Record<BadgeTone, IconName | null>> = {
  neutral: null,
  warning: 'triangle-alert',
  money: 'circle-check',
  loss: 'arrow-down',
};

/**
 * Selo não interativo (UI-SPEC, Badge): raio total, 14px/700, ícone de 16px + rótulo.
 * Exemplo: <Badge tone="neutral" icon="clock" label="Em breve" />
 */
export function Badge({ tone, label, icon }: BadgeProps) {
  const iconName = icon ?? TONE_ICONS[tone];
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-full px-3 py-1 text-label font-bold ${TONE_CLASSES[tone]}`}
    >
      {iconName === null ? null : <Icon name={iconName} size={16} />}
      <span className="min-w-0">{label}</span>
    </span>
  );
}
