import { describe, expect, it } from 'vitest';
import { nextOnboardingStep } from '../src/modules/me/application/next-onboarding-step';

describe('nextOnboardingStep', () => {
  it('sem loja → store (/cadastro/1)', () => {
    expect(nextOnboardingStep({ hasStore: false, onboardingCompleted: false })).toBe('store');
  });

  it('com loja e cadastro em aberto → plan (/cadastro/2)', () => {
    expect(nextOnboardingStep({ hasStore: true, onboardingCompleted: false })).toBe('plan');
  });

  it('cadastro concluído → home (/)', () => {
    expect(nextOnboardingStep({ hasStore: true, onboardingCompleted: true })).toBe('home');
  });
});
