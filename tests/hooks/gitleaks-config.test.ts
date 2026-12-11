import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CONFIG_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.gitleaks.toml');
const ALLOWED_PATHS = [
  '^supabase/seed\\.sql$',
  '^apps/api/\\.dev\\.vars\\.example$',
  '^packages/db/test/helpers/local-database-urls\\.ts$',
];

function readConfig(): string {
  return readFileSync(CONFIG_PATH, 'utf8');
}

describe('.gitleaks.toml', () => {
  it('estende as regras padrão do gitleaks', () => {
    expect(readConfig()).toMatch(/\[extend\]\s*\n\s*useDefault\s*=\s*true/);
  });

  it('a allowlist só tem os três caminhos com valores fictícios', () => {
    const paths = [...readConfig().matchAll(/'''([^']+)'''/g)].map((match) => match[1]);

    expect(paths).toEqual(ALLOWED_PATHS);
  });

  it('não libera segredo por regex de valor, stopword nem commit', () => {
    expect(readConfig()).not.toMatch(/^\s*(regexes|stopwords|commits)\s*=/m);
  });
});
