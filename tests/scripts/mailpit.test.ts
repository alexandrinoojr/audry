import { describe, expect, it } from 'vitest';
import {
  extractEmailCode,
  extractTokenHash,
  selectMessagesSince,
} from '../../scripts/lib/mailpit.mjs';

// Texto no formato do template supabase/templates/magic_link.html (valores fictícios).
const LOGIN_EMAIL_TEXT = [
  'Confirme seu e-mail e entre',
  'Entrar na Audry ( http://localhost:8787/entrar/confirmar?token_hash=pkce_0000aaaa1111&type=email )',
  'Ou digite o código: *048213*',
  'O link vale por 1 hora e só funciona uma vez.',
].join('\n');

describe('extractEmailCode', () => {
  it('lê o código de 6 dígitos que vem depois de "código"', () => {
    expect(extractEmailCode(LOGIN_EMAIL_TEXT)).toBe('048213');
  });

  it('devolve null sem código ou com número de outro tamanho', () => {
    expect(extractEmailCode('Ou digite o código: *1234567*')).toBeNull();
    expect(extractEmailCode('sem nada aqui')).toBeNull();
  });
});

describe('extractTokenHash', () => {
  it('lê o token_hash do link /entrar/confirmar', () => {
    expect(extractTokenHash(LOGIN_EMAIL_TEXT)).toBe('pkce_0000aaaa1111');
  });

  it('devolve null sem link', () => {
    expect(extractTokenHash('Ou digite o código: *048213*')).toBeNull();
  });
});

describe('selectMessagesSince', () => {
  it('descarta e-mails anteriores ao pedido (com 5 s de folga de relógio)', () => {
    const since = new Date('2026-12-11T12:00:00Z');
    const messages = [
      { ID: 'novo', Created: '2026-12-11T12:00:03Z' },
      { ID: 'folga', Created: '2026-12-11T11:59:57Z' },
      { ID: 'velho', Created: '2026-12-11T11:58:00Z' },
    ];

    expect(selectMessagesSince(messages, since).map((message) => message.ID)).toEqual([
      'novo',
      'folga',
    ]);
  });
});
