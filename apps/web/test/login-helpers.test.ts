import { describe, expect, it } from 'vitest';
import { noticeFromParams } from '../src/features/auth/containers/LoginPage';
import { emailFormatError, normalizeCodeInput } from '../src/features/auth/hooks/use-email-code';
import { isStandaloneWindow } from '../src/features/auth/hooks/use-standalone-mode';
import { isLoginUrlError, loginErrorMessage, messages } from '../src/lib/messages';
import { FakeMatchMedia } from './fakes/fake-match-media';

describe('loginErrorMessage', () => {
  it.each([
    ['RATE_LIMITED', 'send', messages.loginErrors.tooManySends],
    ['RATE_LIMITED', 'verify', messages.loginErrors.tooManyAttempts],
    ['RATE_LIMITED', 'confirm', messages.loginErrors.tooManyAttempts],
    ['CODE_INVALID', 'verify', messages.loginErrors.codeInvalid],
    ['LINK_INVALID', 'confirm', messages.loginErrors.linkInvalid],
    ['oauth_cancelled', 'verify', messages.loginErrors.googleCancelled],
    ['link_invalid', 'verify', messages.loginErrors.linkInvalid],
    ['flow_expired', 'verify', messages.loginErrors.general],
    ['NETWORK_ERROR', 'send', messages.loginErrors.general],
  ] as const)('%s em %s vira a frase do UI-SPEC', (code, stage, text) => {
    expect(loginErrorMessage(code, stage)).toBe(text);
  });

  it('isLoginUrlError aceita só a lista fechada', () => {
    expect(isLoginUrlError('oauth_failed')).toBe(true);
    expect(isLoginUrlError('<script>')).toBe(false);
  });
});

describe('noticeFromParams', () => {
  it('erro conhecido vira alerta de erro; aviso vira informativo; o resto é ignorado', () => {
    expect(noticeFromParams(new URLSearchParams('erro=oauth_failed'))).toEqual({
      tone: 'error',
      text: messages.loginErrors.general,
    });
    expect(noticeFromParams(new URLSearchParams('aviso=saiu'))?.tone).toBe('info');
    expect(noticeFromParams(new URLSearchParams('aviso=outro&erro=x'))).toBeNull();
  });
});

describe('formato do e-mail e do código (só UX)', () => {
  it('emailFormatError aceita e-mail completo e recusa incompleto', () => {
    expect(emailFormatError(' dono@exemplo.com ')).toBeNull();
    expect(emailFormatError('dono@exemplo')).toBe(messages.loginErrors.emailIncomplete);
    expect(emailFormatError('')).toBe(messages.loginErrors.emailIncomplete);
  });

  it('normalizeCodeInput mantém só os 6 primeiros números', () => {
    expect(normalizeCodeInput('123 456')).toBe('123456');
    expect(normalizeCodeInput('12a3-4567')).toBe('123456');
  });
});

describe('isStandaloneWindow', () => {
  it('true com display-mode standalone ou navigator.standalone do iOS', () => {
    const media = new FakeMatchMedia().enable('(display-mode: standalone)').install(window);
    expect(isStandaloneWindow(window)).toBe(true);
    new FakeMatchMedia().install(window);
    expect(isStandaloneWindow(window)).toBe(false);
    const iosNavigator = { ...window.navigator, standalone: true } as Navigator & {
      standalone: boolean;
    };
    expect(isStandaloneWindow({ matchMedia: window.matchMedia, navigator: iosNavigator })).toBe(
      true,
    );
    expect(media).toBeInstanceOf(FakeMatchMedia);
  });
});
