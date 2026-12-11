import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../src/lib/messages';
import { apiErrorBody, FakeApiFetch } from './fakes/fake-api-fetch';
import { FakeMatchMedia } from './fakes/fake-match-media';
import { renderApp } from './render-app';

const SENT = {
  status: 202,
  body: { message: 'Se o e-mail estiver certo, enviamos o link e o código.' },
};

function typeEmail(value: string): void {
  fireEvent.change(screen.getByLabelText(messages.login.emailLabel), { target: { value } });
}

function sendLinkButton(): HTMLElement {
  return screen.getByRole('button', { name: messages.login.sendLink });
}

async function sendEmail(fake: FakeApiFetch): Promise<void> {
  fake.on('POST /auth/email-code', SENT);
  typeEmail('dono@exemplo.com');
  fireEvent.click(sendLinkButton());
  await screen.findByRole('heading', { name: messages.login.sentTitle });
}

function typeCode(value: string): void {
  fireEvent.change(screen.getByLabelText(messages.login.codeLabel), { target: { value } });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('LoginPage: entrada', () => {
  it('mostra Google como botão principal, o e-mail e o rodapé do Portal', () => {
    renderApp('/entrar');
    const google = screen.getByRole('link', { name: messages.login.google });

    expect(screen.getByRole('heading', { level: 1, name: messages.login.title })).toBeDefined();
    expect(google.getAttribute('href')).toBe('/api/v1/auth/google/start?next=%2F');
    expect(google.className).toContain('bg-brand');
    expect(screen.getByText(messages.login.footer)).toBeDefined();
  });

  it('GoogleButton leva o next validado e codificado, com o G como img local', () => {
    renderApp('/entrar?next=%2Fminha-loja%3Faba%3D1');
    const google = screen.getByRole('link', { name: messages.login.google });

    expect(google.getAttribute('href')).toBe(
      '/api/v1/auth/google/start?next=%2Fminha-loja%3Faba%3D1',
    );
    // No Vitest o SVG vem inline (data:); no build (assetsInlineLimit 0) é arquivo da própria origem.
    const logoSrc = google.querySelector('img')?.getAttribute('src') ?? '';
    expect(logoSrc).toMatch(/^(data:image\/svg\+xml|\/)/);
    expect(logoSrc).toContain('EA4335');
  });

  it('next externo vira / no link do Google', () => {
    renderApp('/entrar?next=%2F%2Fevil.com');

    expect(screen.getByRole('link', { name: messages.login.google }).getAttribute('href')).toBe(
      '/api/v1/auth/google/start?next=%2F',
    );
  });

  it('e-mail vazio mostra o erro do campo e leva o foco ao campo, sem chamar a API', () => {
    const { fake } = renderApp('/entrar');

    fireEvent.click(sendLinkButton());

    const input = screen.getByLabelText(messages.login.emailLabel);
    expect(screen.getByText(messages.loginErrors.emailIncomplete)).toBeDefined();
    expect(document.activeElement).toBe(input);
    expect(fake.calls).toHaveLength(0);
  });
});

describe('LoginPage: envio do link', () => {
  it('mostra Enviando…, ignora o segundo toque e foca o h2 do painel', async () => {
    const fake = new FakeApiFetch();
    const pending = fake.hold('POST /auth/email-code', SENT);
    renderApp('/entrar', fake);
    typeEmail('dono@exemplo.com');

    fireEvent.click(sendLinkButton());
    const loading = await screen.findByRole('button', { name: messages.login.sending });
    fireEvent.click(loading);
    pending.release();
    const heading = await screen.findByRole('heading', { name: messages.login.sentTitle });

    expect(fake.count('POST /auth/email-code')).toBe(1);
    expect(fake.calls[0]?.body).toEqual({ email: 'dono@exemplo.com' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('no navegador comum o código fica atrás do botão "Digite o código do e-mail"', async () => {
    const { fake } = renderApp('/entrar');
    await sendEmail(fake);

    expect(screen.queryByLabelText(messages.login.codeLabel)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: messages.login.openCode }));
    expect(screen.getByLabelText(messages.login.codeLabel)).toBeDefined();
  });

  it('no app instalado (display-mode standalone) o código já aparece aberto', async () => {
    new FakeMatchMedia().enable('(display-mode: standalone)').install(window);
    const { fake } = renderApp('/entrar');
    await sendEmail(fake);

    expect(screen.getByLabelText(messages.login.codeLabel)).toBeDefined();
    expect(screen.queryByRole('button', { name: messages.login.openCode })).toBeNull();
  });

  it('429 no envio mostra o limite de envios e mantém o e-mail digitado', async () => {
    const fake = new FakeApiFetch().on('POST /auth/email-code', {
      status: 429,
      body: apiErrorBody('RATE_LIMITED'),
    });
    renderApp('/entrar', fake);
    typeEmail('dono@exemplo.com');

    fireEvent.click(sendLinkButton());

    expect((await screen.findByRole('alert')).textContent).toBe(messages.loginErrors.tooManySends);
    const input = screen.getByLabelText(messages.login.emailLabel) as HTMLInputElement;
    expect(input.value).toBe('dono@exemplo.com');
  });

  it('"Usar outro e-mail" volta ao formulário com o e-mail anterior', async () => {
    const { fake } = renderApp('/entrar');
    await sendEmail(fake);

    fireEvent.click(screen.getByRole('button', { name: messages.login.useOtherEmail }));

    const input = screen.getByLabelText(messages.login.emailLabel) as HTMLInputElement;
    expect(input.value).toBe('dono@exemplo.com');
  });
});

describe('LoginPage: reenviar link', () => {
  it('fica desativado com a contagem de 60s e libera aos 0s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { fake } = renderApp('/entrar');
    await sendEmail(fake);
    const resendAt = (seconds: number) =>
      screen.getByRole('button', { name: messages.login.resendIn(seconds) });

    expect(resendAt(60).getAttribute('aria-disabled')).toBe('true');
    await act(async () => vi.advanceTimersByTime(1000));
    expect(resendAt(59)).toBeDefined();
    fireEvent.click(resendAt(59));
    expect(fake.count('POST /auth/email-code')).toBe(1);
    await act(async () => vi.advanceTimersByTime(59_000));

    const resend = screen.getByRole('button', { name: messages.login.resend });
    expect(resend.hasAttribute('aria-disabled')).toBe(false);
    fireEvent.click(resend);
    await waitFor(() => expect(fake.count('POST /auth/email-code')).toBe(2));
  });
});

describe('LoginPage: código', () => {
  async function openCodeAfterSend(fake: FakeApiFetch): Promise<void> {
    await sendEmail(fake);
    fireEvent.click(screen.getByRole('button', { name: messages.login.openCode }));
  }

  it('código certo confere com o e-mail e vai para o next validado', async () => {
    const fake = new FakeApiFetch().on('POST /auth/email-code/verify', { status: 204 });
    const { router } = renderApp('/entrar?next=%2Fminha-loja', fake);
    await openCodeAfterSend(fake);
    fake.on('GET /me', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });
    fake.on('POST /auth/refresh', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });

    typeCode('123 456');
    fireEvent.click(screen.getByRole('button', { name: messages.login.submitCode }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/minha-loja'));
    expect(fake.calls.find((call) => call.path === '/auth/email-code/verify')?.body).toEqual({
      email: 'dono@exemplo.com',
      code: '123456',
    });
  });

  it('código incompleto mostra o erro do campo sem chamar a API', async () => {
    const { fake } = renderApp('/entrar');
    await openCodeAfterSend(fake);

    typeCode('12');
    fireEvent.click(screen.getByRole('button', { name: messages.login.submitCode }));

    expect(screen.getByText(messages.loginErrors.codeIncomplete)).toBeDefined();
    expect(document.activeElement).toBe(screen.getByLabelText(messages.login.codeLabel));
    expect(fake.count('POST /auth/email-code/verify')).toBe(0);
  });

  it.each([
    [400, 'CODE_INVALID', messages.loginErrors.codeInvalid],
    [429, 'RATE_LIMITED', messages.loginErrors.tooManyAttempts],
    [503, 'AUTH_UNAVAILABLE', messages.loginErrors.general],
  ])('resposta %s %s mostra a frase certa e mantém o código', async (status, code, text) => {
    const fake = new FakeApiFetch().on('POST /auth/email-code/verify', {
      status,
      body: apiErrorBody(code),
    });
    renderApp('/entrar', fake);
    await openCodeAfterSend(fake);

    typeCode('123456');
    fireEvent.click(screen.getByRole('button', { name: messages.login.submitCode }));

    expect((await screen.findByRole('alert')).textContent).toBe(text);
    const input = screen.getByLabelText(messages.login.codeLabel) as HTMLInputElement;
    expect(input.value).toBe('123456');
  });
});

describe('LoginPage: avisos da URL', () => {
  it('?erro=oauth_cancelled mostra a frase e some da barra de endereço', async () => {
    const { router } = renderApp('/entrar?erro=oauth_cancelled&next=%2Fminha-loja');

    expect(screen.getByRole('alert').textContent).toBe(messages.loginErrors.googleCancelled);
    await waitFor(() => expect(router.state.location.search).toBe('?next=%2Fminha-loja'));
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('?erro= fora da lista fechada é ignorado', () => {
    renderApp('/entrar?erro=%3Cscript%3E');

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['saiu', messages.login.signedOut],
    ['sessao', messages.login.sessionEnded],
  ])('?aviso=%s mostra o aviso informativo', (aviso, text) => {
    renderApp(`/entrar?aviso=${aviso}`);

    expect(screen.getByRole('status').textContent).toBe(text);
  });
});
