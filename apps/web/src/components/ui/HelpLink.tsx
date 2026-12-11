import { messages } from '../../lib/messages';
import { Icon } from './Icon';

export interface HelpLinkProps {
  /** Assunto lido pelo leitor de tela: "Ajuda: {assunto} (abre em nova aba)". */
  readonly topic: string;
  readonly href: string;
}

/**
 * Botão-ícone "?" de 44×44px que abre o artigo do manual numa aba nova (UI-SPEC, HelpLink).
 * Exemplo: <HelpLink topic="como entrar na Audry" href={helpArticleUrl('primeiros-passos')} />
 */
export function HelpLink({ topic, href }: HelpLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Ajuda: ${topic} ${messages.global.opensInNewTab}`}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-link hover:bg-surface-soft"
    >
      <Icon name="circle-help" size={24} />
    </a>
  );
}
