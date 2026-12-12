import type { RefObject } from 'react';
import { HelpLink } from './HelpLink';
import { usePageHelp } from './page-help';

export interface PageHeaderProps {
  readonly title: string;
  /** Título que recebe o foco ao abrir a tela (`tabIndex={-1}`). */
  readonly headingRef?: RefObject<HTMLHeadingElement | null>;
}

/**
 * Cabeçalho das telas da casca: `h1` e, a partir de 768px, o "?" da rota (no celular ele fica na
 * TopBar, UI-SPEC "Casca do app autenticado").
 * Exemplo: <PageHeader title="Minha loja" headingRef={headingRef} />
 */
export function PageHeader({ title, headingRef }: PageHeaderProps) {
  const help = usePageHelp();
  return (
    <div className="flex items-start justify-between gap-4">
      <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-heading font-bold">
        {title}
      </h1>
      {help === null ? null : (
        <div className="hidden md:block">
          <HelpLink topic={help.topic} href={help.href} />
        </div>
      )}
    </div>
  );
}
