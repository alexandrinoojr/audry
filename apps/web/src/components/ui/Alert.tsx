import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  readonly tone: AlertTone;
  readonly children: ReactNode;
}

// Verde só é dinheiro: sucesso usa o tom neutro com check em torrado-link (UI-SPEC, Color).
// Erro usa só os tokens isolados de erro (decisão 11 do dono).
const TONE_CLASSES: Readonly<Record<AlertTone, string>> = {
  info: 'border border-border bg-surface-soft text-text',
  success: 'border border-border bg-surface-soft text-text',
  warning: 'border border-feedback-warning bg-feedback-warning-bg text-feedback-warning-text',
  error: 'border-2 border-error-border bg-surface text-error-text',
};

const TONE_ICONS: Readonly<Record<AlertTone, IconName>> = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  error: 'circle-alert',
};

/**
 * Mensagem com ícone + texto (nunca só cor). Erro anuncia na hora (`role="alert"`); os outros
 * tons são `role="status"`.
 * Exemplo: <Alert tone="error">{messages.loginErrors.general}</Alert>
 */
export function Alert({ tone, children }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-md p-4 text-body ${TONE_CLASSES[tone]}`}
    >
      <span className={tone === 'success' ? 'text-link' : ''}>
        <Icon name={TONE_ICONS[tone]} size={20} />
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
