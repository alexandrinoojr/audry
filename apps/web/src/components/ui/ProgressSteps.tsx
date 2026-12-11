export interface ProgressStepsProps {
  /** Nomes dos passos, na ordem (o cadastro tem 3). */
  readonly stepNames: readonly string[];
  /** Passo atual, começando em 1. */
  readonly current: number;
  /** Texto visível, ex.: "Passo 1 de 3 · Sua loja". */
  readonly label: string;
}

function segmentClasses(step: number, current: number): string {
  return `block h-2 rounded-full ${step <= current ? 'bg-brand' : 'bg-border'}`;
}

/**
 * Barra de progresso do cadastro (UI-SPEC, ProgressSteps): segmentos de 8px (feito em torrado,
 * por fazer em crema) numa `<ol>` com `aria-current="step"` no passo atual, e o texto visível
 * "Passo X de 3 · Nome".
 * Exemplo: <ProgressSteps stepNames={['Sua loja', 'Plano do iFood', 'Promoções']} current={1} label="Passo 1 de 3 · Sua loja" />
 */
export function ProgressSteps({ stepNames, current, label }: ProgressStepsProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-label font-bold">{label}</p>
      <ol className="grid grid-cols-3 gap-2">
        {stepNames.map((name, index) => (
          <li key={name} aria-current={index + 1 === current ? 'step' : undefined}>
            <span aria-hidden="true" className={segmentClasses(index + 1, current)} />
            <span className="sr-only">{name}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
