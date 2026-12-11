import { messages } from '../../lib/messages';

/**
 * Indicador de carregamento de 20px com o texto "Carregando…" para leitor de tela. Com movimento
 * reduzido, o círculo não gira e o texto aparece (UI-SPEC, Spinner).
 * Exemplo: <Spinner />
 */
export function Spinner() {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-label text-text-muted">
      <svg
        aria-hidden="true"
        className="hidden motion-safe:inline motion-safe:animate-spin"
        width={20}
        height={20}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
      <span className="motion-safe:sr-only">{messages.global.loading}</span>
    </span>
  );
}
