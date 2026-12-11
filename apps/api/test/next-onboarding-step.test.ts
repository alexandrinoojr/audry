import { describe, expect, it } from 'vitest';
import { nextOnboardingStep } from '../src/modules/me/application/next-onboarding-step';

describe('nextOnboardingStep', () => {
  it('sem loja → store', () => {
    expect(
      nextOnboardingStep({ hasStore: false, hasPlan: false, onboardingCompleted: false }),
    ).toBe('store');
  });

  it('loja sem plano e cadastro em aberto → plan', () => {
    expect(nextOnboardingStep({ hasStore: true, hasPlan: false, onboardingCompleted: false })).toBe(
      'plan',
    );
  });

  it('loja com plano e cadastro em aberto → promotions', () => {
    expect(nextOnboardingStep({ hasStore: true, hasPlan: true, onboardingCompleted: false })).toBe(
      'promotions',
    );
  });

  it('cadastro concluído → home, com ou sem plano', () => {
    expect(nextOnboardingStep({ hasStore: true, hasPlan: true, onboardingCompleted: true })).toBe(
      'home',
    );
    expect(nextOnboardingStep({ hasStore: true, hasPlan: false, onboardingCompleted: true })).toBe(
      'home',
    );
  });
});
