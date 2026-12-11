export type SkeletonShape = 'title' | 'text' | 'icon' | 'button';

export interface SkeletonProps {
  readonly shape: SkeletonShape;
}

// Formas que imitam o conteúdo real (título, linha, ícone, botão) para não haver salto de layout.
const SHAPE_CLASSES: Readonly<Record<SkeletonShape, string>> = {
  title: 'h-6 w-2/3 rounded-md',
  text: 'h-4 w-full rounded-md',
  icon: 'size-6 rounded-full',
  button: 'h-12 w-full rounded-md sm:w-1/2',
};

/**
 * Bloco de carregamento com fundo crema (UI-SPEC, Skeleton); pulsa só com movimento permitido.
 * Decorativo: quem usa anuncia "Carregando…" uma vez num `role="status"`.
 * Exemplo: <Skeleton shape="title" />
 */
export function Skeleton({ shape }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block bg-border motion-safe:animate-pulse ${SHAPE_CLASSES[shape]}`}
    />
  );
}
