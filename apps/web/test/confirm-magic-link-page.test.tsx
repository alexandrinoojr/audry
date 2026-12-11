import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { readTokenHash } from '../src/features/auth/containers/ConfirmMagicLinkPage';
import { messages } from '../src/lib/messages';
import { apiErrorBody, FakeApiFetch, meBody } from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

// Valor fictício montado (um literal aleatório seria barrado pelo gitleaks como chave).
const TOKEN_HASH = 'fake_token_hash_'.padEnd(32, 'x');

describe('ConfirmMagicLinkPage', () => {
  it('ao abrir não chama a API; mostra "Quase lá" e o botão', () => {
    const { fake } = renderApp(`/entrar/confirmar?token_hash=${TOKEN_HASH}`);

    expect(screen.getByRole('heading', { name: messages.login.confirmTitle })).toBeDefined();
    expect(screen.getByRole('button', { name: messages.login.confirmButton })).toBeDefined();
    expect(fake.calls).toHaveLength(0);
  });

  it('só o toque em "Entrar na Audry" consome o link e leva a /', async () => {
    const fake = new FakeApiFetch()
      .on('POST /auth/magic-link/confirm', { status: 204 })
      .on('GET /me', { status: 200, body: meBody() });
    const { router } = renderApp(`/entrar/confirmar?token_hash=${TOKEN_HASH}`, fake);

    fireEvent.click(screen.getByRole('button', { name: messages.login.confirmButton }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(fake.calls[0]?.body).toEqual({ tokenHash: TOKEN_HASH });
    expect(fake.calls[0]?.headers.get('x-audry-client')).toBe('web');
  });

  it('400 LINK_INVALID mostra a frase de link vencido com o caminho para /entrar', async () => {
    const fake = new FakeApiFetch().on('POST /auth/magic-link/confirm', {
      status: 400,
      body: apiErrorBody('LINK_INVALID'),
    });
    renderApp(`/entrar/confirmar?token_hash=${TOKEN_HASH}`, fake);

    fireEvent.click(screen.getByRole('button', { name: messages.login.confirmButton }));

    expect((await screen.findByRole('alert')).textContent).toBe(messages.loginErrors.linkInvalid);
    const back = screen.getByRole('link', { name: messages.login.backToLogin });
    expect(back.getAttribute('href')).toBe('/entrar');
  });

  it('token_hash ausente ou fora do formato mostra o link vencido e nem oferece o botão', () => {
    const { fake } = renderApp('/entrar/confirmar?token_hash=%3Cx%3E');

    expect(screen.getByRole('alert').textContent).toBe(messages.loginErrors.linkInvalid);
    expect(screen.queryByRole('button', { name: messages.login.confirmButton })).toBeNull();
    expect(fake.calls).toHaveLength(0);
  });

  it('readTokenHash aceita só o formato do contrato', () => {
    expect(readTokenHash(new URLSearchParams(`token_hash=${TOKEN_HASH}`))).toBe(TOKEN_HASH);
    expect(readTokenHash(new URLSearchParams('token_hash=curto'))).toBeNull();
    expect(readTokenHash(new URLSearchParams(''))).toBeNull();
  });
});
