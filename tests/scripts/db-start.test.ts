import { describe, expect, it } from 'vitest';
import { buildStartCommand, EXCLUDED_SERVICES } from '../../scripts/db-start.mjs';

describe('db-start', () => {
  it('mantém de pé Auth, Kong e Mailpit (a fase 1 precisa deles)', () => {
    for (const kept of ['gotrue', 'kong', 'mailpit']) {
      expect(EXCLUDED_SERVICES).not.toContain(kept);
    }
  });

  it('desliga a Data API (postgrest) também no stack local', () => {
    expect(EXCLUDED_SERVICES).toContain('postgrest');
  });

  it('monta uma única flag -x com os serviços separados por vírgula', () => {
    expect(buildStartCommand(['studio', 'vector'])).toBe(
      'pnpm exec supabase start -x studio,vector',
    );
  });
});
