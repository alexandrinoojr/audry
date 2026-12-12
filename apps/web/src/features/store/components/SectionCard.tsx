import { type ReactNode, type RefObject, useId } from 'react';
import { Card } from '../../../components/ui/Card';
import { HelpLink } from '../../../components/ui/HelpLink';
import type { PageHelp } from '../../../components/ui/page-help';

export interface SectionCardProps {
  readonly title: string;
  /** `id` da seção, alvo de âncora (ex.: `plano` para `/minha-loja#plano`). */
  readonly id?: string;
  readonly help?: PageHelp;
  /** Título que pode receber o foco (`tabIndex={-1}`), ex.: ao abrir pela âncora. */
  readonly headingRef?: RefObject<HTMLHeadingElement | null>;
  readonly children: ReactNode;
}

/**
 * Seção de Minha loja num cartão: `h2` (Body 700) com o "?" do artigo à direita e o conteúdo.
 * Exemplo: <SectionCard id="plano" title="Plano do iFood" help={planHelp}>...</SectionCard>
 */
export function SectionCard(props: SectionCardProps) {
  const titleId = useId();
  return (
    <section id={props.id} aria-labelledby={titleId}>
      <Card>
        <div className="flex items-start justify-between gap-4">
          <h2
            ref={props.headingRef}
            id={titleId}
            tabIndex={-1}
            className="min-w-0 text-body font-bold"
          >
            {props.title}
          </h2>
          {props.help === undefined ? null : (
            <HelpLink topic={props.help.topic} href={props.help.href} />
          )}
        </div>
        {props.children}
      </Card>
    </section>
  );
}
