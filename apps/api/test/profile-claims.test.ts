import { describe, expect, it } from 'vitest';
import { acceptAvatarUrl, readProfileClaims } from '../src/modules/auth/domain/profile-claims';

const GOOGLE_PHOTO = 'https://lh3.googleusercontent.com/a/foto-de-teste=s96-c';

describe('readProfileClaims', () => {
  it('lê full_name e avatar_url do Google', () => {
    const claims = readProfileClaims({ full_name: ' Ana Dona ', avatar_url: GOOGLE_PHOTO });

    expect(claims).toEqual({ fullName: 'Ana Dona', avatarUrl: GOOGLE_PHOTO });
  });

  it('usa name e picture quando full_name e avatar_url faltam', () => {
    const claims = readProfileClaims({ name: 'Ana', picture: GOOGLE_PHOTO });

    expect(claims).toEqual({ fullName: 'Ana', avatarUrl: GOOGLE_PHOTO });
  });

  it('corta o nome em 120 caracteres e ignora nome só de espaços', () => {
    expect(readProfileClaims({ full_name: 'x'.repeat(200) }).fullName).toHaveLength(120);
    expect(readProfileClaims({ full_name: '   ' })).toEqual({});
  });

  it('metadado ausente ou fora do formato não derruba nada', () => {
    expect(readProfileClaims(undefined)).toEqual({});
    expect(readProfileClaims({ full_name: 42 })).toEqual({});
  });
});

describe('acceptAvatarUrl', () => {
  it.each([
    ['http://lh3.googleusercontent.com/a/x'],
    ['https://evil.example.com/a.png'],
    ['https://lh3.googleusercontent.com.evil.example/a.png'],
    ['javascript:alert(1)'],
    ['não é url'],
  ])('recusa %s', (url) => {
    expect(acceptAvatarUrl(url)).toBeNull();
  });

  it('aceita https em lh3.googleusercontent.com', () => {
    expect(acceptAvatarUrl(GOOGLE_PHOTO)).toBe(GOOGLE_PHOTO);
  });
});
