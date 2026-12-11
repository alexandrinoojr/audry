import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from '../src/components/ui/Alert';
import { Button } from '../src/components/ui/Button';
import { Card } from '../src/components/ui/Card';
import { Field } from '../src/components/ui/Field';
import { HelpLink } from '../src/components/ui/HelpLink';
import { Icon } from '../src/components/ui/Icon';
import { Input } from '../src/components/ui/Input';
import { Logo } from '../src/components/ui/Logo';
import { Spinner } from '../src/components/ui/Spinner';

describe('Button', () => {
  it('isLoading troca o rótulo e bloqueia o segundo clique', () => {
    const onClick = vi.fn();
    render(
      <Button type="button" isLoading loadingLabel="Enviando…" onClick={onClick}>
        Receber link
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Enviando…' });

    fireEvent.click(button);
    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('sem isLoading chama onClick', () => {
    const onClick = vi.fn();
    render(
      <Button type="button" onClick={onClick}>
        Salvar
      </Button>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('isFullWidthOnMobile ocupa a largura toda só abaixo de md', () => {
    render(
      <Button type="submit" isFullWidthOnMobile>
        Continuar
      </Button>,
    );
    const classes = screen.getByRole('button', { name: 'Continuar' }).className.split(' ');

    expect(classes).toContain('w-full');
    expect(classes).toContain('md:w-auto');
  });

  it('com href renderiza <a>', () => {
    render(<Button href="/api/v1/auth/google/start">Entrar com Google</Button>);

    const link = screen.getByRole('link', { name: 'Entrar com Google' });

    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/api/v1/auth/google/start');
  });
});

describe('Field e Input', () => {
  it('liga rótulo, dica e erro ao campo por aria-describedby e marca aria-invalid', () => {
    render(
      <Field label="Seu e-mail" hint="Use o mesmo e-mail." error="Esse e-mail parece incompleto.">
        {(control) => (
          <Input
            {...control}
            name="email"
            type="email"
            value=""
            autoComplete="email"
            onValueChange={() => undefined}
          />
        )}
      </Field>,
    );
    const input = screen.getByLabelText('Seu e-mail');
    const describedBy = (input.getAttribute('aria-describedby') ?? '').split(' ');
    const texts = describedBy.map((id) => document.getElementById(id)?.textContent);

    expect(texts).toEqual(['Esse e-mail parece incompleto.', 'Use o mesmo e-mail.']);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('Input avisa o valor novo por onValueChange', () => {
    const onValueChange = vi.fn();
    render(
      <Field label="Código">
        {(control) => (
          <Input
            {...control}
            name="code"
            type="text"
            value=""
            autoComplete="one-time-code"
            onValueChange={onValueChange}
          />
        )}
      </Field>,
    );

    fireEvent.change(screen.getByLabelText('Código'), { target: { value: '123' } });

    expect(onValueChange).toHaveBeenCalledWith('123');
    expect(screen.getByLabelText('Código').hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('Alert, Icon, Spinner, Card, Logo e HelpLink', () => {
  it('Alert error tem role="alert" e os outros tons role="status"', () => {
    render(
      <>
        <Alert tone="error">Falhou</Alert>
        <Alert tone="info">Você saiu da conta.</Alert>
      </>,
    );

    expect(screen.getByRole('alert').textContent).toBe('Falhou');
    expect(screen.getByRole('status').textContent).toBe('Você saiu da conta.');
  });

  it('Icon é decorativo sem label e vira img com label', () => {
    const { container } = render(<Icon name="info" size={16} />);
    render(<Icon name="mail" label="E-mail" />);

    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('img', { name: 'E-mail' })).toBeDefined();
  });

  it('Spinner anuncia "Carregando…"', () => {
    render(<Spinner />);

    expect(screen.getByRole('status').textContent).toContain('Carregando…');
  });

  it('Card renderiza o conteúdo', () => {
    render(<Card isFlatOnMobile>Conteúdo</Card>);

    expect(screen.getByText('Conteúdo')).toBeDefined();
  });

  it('Logo mostra a palavra Audry com o mascote decorativo', () => {
    const { container } = render(<Logo size={48} variant="dark" />);

    expect(screen.getByText('Audry')).toBeDefined();
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('HelpLink abre em nova aba com rel seguro e rótulo do assunto', () => {
    render(<HelpLink topic="como entrar" href="https://audry.com.br/ajuda/01-primeiros-passos" />);
    const link = screen.getByRole('link', { name: 'Ajuda: como entrar (abre em nova aba)' });

    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
