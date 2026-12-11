import type { ReactNode } from 'react';

export interface FormActionBarProps {
  /** Botões do rodapé, com o `primary` por último. */
  readonly children: ReactNode;
}

/**
 * Rodapé de ação dos formulários (UI-SPEC, Layout): no celular fica preso embaixo (`sticky`,
 * fundo surface, borda superior crema, área segura do iPhone) e, por estar no fluxo, nunca cobre
 * campo nem foco; a partir de `md` vira o fim do formulário, alinhado à direita.
 * Exemplo: <FormActionBar><Button type="submit" isFullWidthOnMobile>Continuar para o plano</Button></FormActionBar>
 */
export function FormActionBar({ children }: FormActionBarProps) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-surface pb-safe md:static md:mx-0 md:border-0 md:bg-transparent">
      <div className="flex flex-col gap-2 px-4 py-4 md:flex-row md:justify-end md:px-0 md:py-0">
        {children}
      </div>
    </div>
  );
}
