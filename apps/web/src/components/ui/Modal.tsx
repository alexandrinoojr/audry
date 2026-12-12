import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
} from 'react';

export type ModalPlacement = 'center' | 'bottom';

export interface ModalProps {
  /** Título obrigatório: dá o nome do diálogo (`aria-labelledby`). */
  readonly title: string;
  /** `center` para confirmação; `bottom` para a folha da conta no celular (plan 01-14). */
  readonly placement: ModalPlacement;
  /** Esc, toque no fundo escurecido ou o botão de quem usa. */
  readonly onClose: () => void;
  /** Quem recebe o foco ao abrir (ex.: "Manter promoção"); sem ele, o primeiro focável. */
  readonly initialFocusRef?: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

const BACKDROP_CLASSES: Readonly<Record<ModalPlacement, string>> = {
  center: 'items-center justify-center p-4',
  bottom: 'items-end justify-center',
};
const PANEL_CLASSES: Readonly<Record<ModalPlacement, string>> = {
  center: 'max-w-md rounded-xl',
  bottom: 'max-w-xl rounded-t-xl pb-safe',
};

function focusableIn(panel: HTMLElement | null): HTMLElement[] {
  return panel === null ? [] : [...panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)];
}

/**
 * Diálogo modal (UI-SPEC, Modal): fundo espresso a 60% na camada `modal`, foco preso dentro,
 * `Esc` fecha, o foco volta a quem abriu e o conteúdo rola se não couber. Quem usa decide quando
 * montar (aberto = montado).
 * Exemplo: {isOpen ? <Modal title="Remover esta promoção?" placement="center" onClose={close}>...</Modal> : null}
 */
export function Modal(props: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusLifecycle(panelRef, props.initialFocusRef);
  function handleBackdrop(event: MouseEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget) props.onClose();
  }
  return (
    // O toque no fundo é atalho de mouse; pelo teclado o mesmo fechamento é o Esc do painel.
    // biome-ignore lint/a11y/noStaticElementInteractions: fundo escurecido, Esc cobre o teclado
    // biome-ignore lint/a11y/useKeyWithClickEvents: o Esc fica no painel (handleKeyDown)
    <div
      className={`fixed inset-0 z-30 flex bg-text/60 ${BACKDROP_CLASSES[props.placement]}`}
      onClick={handleBackdrop}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-full w-full flex-col gap-4 overflow-y-auto bg-surface p-6 shadow-overlay ${PANEL_CLASSES[props.placement]}`}
        onKeyDown={(event) => handleKeyDown(event, panelRef.current, props.onClose)}
      >
        <h2 id={titleId} className="text-body font-bold">
          {props.title}
        </h2>
        {props.children}
      </div>
    </div>
  );
}

// Guarda quem tinha o foco, foca o alvo ao abrir e devolve o foco ao fechar (desmontar).
function useFocusLifecycle(
  panelRef: RefObject<HTMLDivElement | null>,
  initialFocusRef: RefObject<HTMLElement | null> | undefined,
): void {
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const target = initialFocusRef?.current ?? focusableIn(panelRef.current)[0] ?? null;
    target?.focus();
    return () => opener?.focus();
  }, [panelRef, initialFocusRef]);
}

function handleKeyDown(
  event: KeyboardEvent<HTMLDivElement>,
  panel: HTMLElement | null,
  onClose: () => void,
): void {
  if (event.key === 'Escape') {
    event.stopPropagation();
    onClose();
    return;
  }
  if (event.key === 'Tab') trapTab(event, focusableIn(panel));
}

function trapTab(event: KeyboardEvent<HTMLDivElement>, focusable: readonly HTMLElement[]): void {
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (first === undefined || last === undefined) return;
  const isLeavingStart = event.shiftKey && document.activeElement === first;
  const isLeavingEnd = !event.shiftKey && document.activeElement === last;
  if (!isLeavingStart && !isLeavingEnd) return;
  event.preventDefault();
  (isLeavingStart ? last : first).focus();
}
