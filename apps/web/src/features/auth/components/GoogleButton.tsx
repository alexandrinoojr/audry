import googleLogoUrl from '../../../assets/google-g.svg';
import { Button } from '../../../components/ui/Button';
import { messages } from '../../../lib/messages';

export interface GoogleButtonProps {
  /** Destino depois do login, já validado por `toSafeNextPath`. */
  readonly nextPath: string;
  /** `primary` na tela de entrada; `secondary` no painel do código (um só primary por vez). */
  readonly variant: 'primary' | 'secondary';
}

/** Link de início do login com Google no Worker. Exemplo: googleStartUrl('/') */
export function googleStartUrl(nextPath: string): string {
  return `/api/v1/auth/google/start?next=${encodeURIComponent(nextPath)}`;
}

/**
 * "Entrar com Google": navegação comum (`<a>`) para `/api/v1/auth/google/start`, com o "G" do
 * Google como SVG local num círculo branco de 24px (UI-SPEC B, item 2).
 * Exemplo: <GoogleButton nextPath="/" variant="primary" />
 */
export function GoogleButton({ nextPath, variant }: GoogleButtonProps) {
  return (
    <Button href={googleStartUrl(nextPath)} variant={variant} isFullWidth>
      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-surface">
        <img src={googleLogoUrl} alt="" width={16} height={16} />
      </span>
      {messages.login.google}
    </Button>
  );
}
