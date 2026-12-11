import { describe, expect, it } from 'vitest';
import { MeResponseSchema } from '../src/me';
import { StoreProfileInputSchema } from '../src/onboarding';
import { StoreSummarySchema } from '../src/store';

function validInput(): Record<string, unknown> {
  return {
    name: 'Hamburgueria do Bairro',
    city: 'Campinas',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: false, counter: false },
  };
}

function failingPaths(input: unknown): string[] {
  const parsed = StoreProfileInputSchema.safeParse(input);
  return parsed.success ? [] : parsed.error.issues.map((issue) => issue.path.join('.'));
}

describe('StoreProfileInputSchema (D-02)', () => {
  it('aceita a loja válida e tira os espaços das pontas', () => {
    const parsed = StoreProfileInputSchema.parse({ ...validInput(), name: '  Loja  ' });

    expect(parsed.name).toBe('Loja');
  });

  it('recusa nome com 61 caracteres e aceita 60', () => {
    expect(failingPaths({ ...validInput(), name: 'x'.repeat(61) })).toEqual(['name']);
    expect(failingPaths({ ...validInput(), name: 'x'.repeat(60) })).toEqual([]);
  });

  it('recusa nome e cidade só de espaços', () => {
    expect(failingPaths({ ...validInput(), name: '   ', city: ' ' })).toEqual(['name', 'city']);
  });

  it('recusa menuType fora da lista', () => {
    expect(failingPaths({ ...validInput(), menuType: 'sushi' })).toEqual(['menuType']);
  });

  it('recusa campo extra (e-mail no corpo, T-01-38)', () => {
    expect(failingPaths({ ...validInput(), email: 'outro@exemplo.com' })).toEqual(['']);
  });

  it('recusa canais todos falsos, com o erro em channels', () => {
    const noChannel = { ifood: false, whatsapp: false, counter: false };

    expect(failingPaths({ ...validInput(), channels: noChannel })).toEqual(['channels']);
  });

  it('formulário vazio acusa os quatro campos de uma vez', () => {
    const noChannel = { ifood: false, whatsapp: false, counter: false };
    const empty = { name: '', city: '', menuType: null, channels: noChannel };

    expect(failingPaths(empty)).toEqual(['name', 'city', 'menuType', 'channels']);
  });
});

describe('MeResponseSchema', () => {
  const base = {
    user: { id: '11111111-1111-4111-8111-111111111111', email: 'dono@exemplo.com' },
    store: null,
    nextStep: 'store',
    csrfToken: 'csrf',
  };

  it('aceita foto do Google e recusa foto de outro host', () => {
    const google = 'https://lh3.googleusercontent.com/a/foto';
    const withPhoto = (avatarUrl: string) => ({ ...base, user: { ...base.user, avatarUrl } });

    expect(MeResponseSchema.safeParse(withPhoto(google)).success).toBe(true);
    expect(MeResponseSchema.safeParse(withPhoto('https://evil.example/a.png')).success).toBe(false);
  });

  it('exige nextStep da lista fechada', () => {
    expect(MeResponseSchema.safeParse({ ...base, nextStep: 'promotions' }).success).toBe(true);
    expect(MeResponseSchema.safeParse({ ...base, nextStep: 'checkout' }).success).toBe(false);
  });
});

describe('StoreSummarySchema', () => {
  it('aceita o resumo com data ISO e recusa campo extra', () => {
    const summary = {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Loja',
      city: 'Campinas',
      menuType: 'acai',
      channels: { ifood: false, whatsapp: true, counter: false },
      onboardingCompletedAt: '2026-12-11T15:00:00.000Z',
      ifoodPlan: { planType: 'delivery', commissionRate: '0.2300', validFromDate: '2026-12-11' },
      campaignCount: 2,
    };

    expect(StoreSummarySchema.safeParse(summary).success).toBe(true);
    expect(StoreSummarySchema.safeParse({ ...summary, campaignCount: -1 }).success).toBe(false);
    expect(StoreSummarySchema.safeParse({ ...summary, ownerEmail: 'x@y.z' }).success).toBe(false);
  });

  it('aceita plano a confirmar (null) e exige o campo ifoodPlan', () => {
    const { ifoodPlan: _plan, ...withoutPlan } = {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Loja',
      city: 'Campinas',
      menuType: 'acai',
      channels: { ifood: true, whatsapp: false, counter: false },
      onboardingCompletedAt: null,
      ifoodPlan: null,
      campaignCount: 0,
    };

    expect(StoreSummarySchema.safeParse({ ...withoutPlan, ifoodPlan: null }).success).toBe(true);
    expect(StoreSummarySchema.safeParse(withoutPlan).success).toBe(false);
  });
});
