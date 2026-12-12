import { fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Modal, type ModalPlacement } from '../src/components/ui/Modal';

function ModalHarness({ placement = 'center' }: { readonly placement?: ModalPlacement }) {
  const [isOpen, setOpen] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      {isOpen ? (
        <Modal
          title="Remover esta promoção?"
          placement={placement}
          initialFocusRef={keepRef}
          onClose={() => setOpen(false)}
        >
          <button type="button">Primeiro</button>
          <button ref={keepRef} type="button">
            Último
          </button>
        </Modal>
      ) : null}
    </>
  );
}

function openModal(placement?: ModalPlacement): HTMLElement {
  render(<ModalHarness {...(placement === undefined ? {} : { placement })} />);
  const opener = screen.getByRole('button', { name: 'Abrir' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
}

describe('Modal (UI-SPEC, Componentes base)', () => {
  it('é um diálogo modal com o título como nome e o foco no alvo pedido', () => {
    openModal();
    const dialog = screen.getByRole('dialog', { name: 'Remover esta promoção?' });

    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement?.textContent).toBe('Último');
  });

  it('Tab no último volta ao primeiro e Shift+Tab no primeiro vai ao último (foco preso)', () => {
    openModal();
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Tab' });

    expect(document.activeElement?.textContent).toBe('Primeiro');
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(document.activeElement?.textContent).toBe('Último');
  });

  it('Esc fecha e o foco volta a quem abriu', () => {
    const opener = openModal();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('toque no fundo escurecido fecha; toque dentro do painel não', () => {
    openModal();
    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).not.toBeNull();

    fireEvent.click(dialog.parentElement as HTMLElement);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('fundo espresso a 60% na camada modal; bottom encosta embaixo', () => {
    openModal('bottom');
    const backdrop = screen.getByRole('dialog').parentElement as HTMLElement;

    expect(backdrop.className).toContain('bg-text/60');
    expect(backdrop.className).toContain('z-30');
    expect(backdrop.className).toContain('items-end');
    expect(screen.getByRole('dialog').className).toContain('overflow-y-auto');
  });
});
