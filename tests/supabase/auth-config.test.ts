import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Plan 01-03, Tarefa 3: tempos de sessão da skill seguranca, Auth local e e-mail de login em pt-BR.
// Lê os arquivos como texto (sem biblioteca de TOML nova, T-01-SC).
const SUPABASE_DIR = join(import.meta.dirname, '..', '..', 'supabase');
const CONFIG_TOML = readFileSync(join(SUPABASE_DIR, 'config.toml'), 'utf8');
const TEMPLATE_NAMES = ['magic_link.html', 'confirmation.html'];

/**
 * Valor bruto de `key = valor` dentro de `[section]` (até o próximo cabeçalho), sem comentários.
 * Exemplo: readTomlValue(text, 'auth', 'jwt_expiry') === '900'
 */
function readTomlValue(toml: string, section: string, key: string): string | undefined {
  const lines = toml.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `[${section}]`);
  if (start === -1) return undefined;
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[')) return undefined;
    const match = trimmed.match(/^([A-Za-z0-9_]+)\s*=\s*(.+)$/);
    if (match?.[1] === key) return match[2]?.trim();
  }
  return undefined;
}

/** Bloco multilinha `key = [ ... ]` de uma seção, como lista de strings. */
function readTomlStringList(toml: string, section: string, key: string): string[] {
  const sectionStart = toml.indexOf(`[${section}]`);
  const keyStart = toml.indexOf(`${key} = [`, sectionStart);
  const block = toml.slice(keyStart, toml.indexOf(']', keyStart));
  return [...block.matchAll(/"([^"]+)"/g)].map((match) => match[1] ?? '');
}

describe('readTomlValue', () => {
  const sample = '[a]\nx = 1\n# y = 9\n[a.b]\ny = "z"\n';

  it('lê a chave dentro da seção certa e para no próximo cabeçalho', () => {
    expect(readTomlValue(sample, 'a', 'x')).toBe('1');
    expect(readTomlValue(sample, 'a', 'y')).toBeUndefined();
    expect(readTomlValue(sample, 'a.b', 'y')).toBe('"z"');
  });

  it('seção inexistente devolve undefined', () => {
    expect(readTomlValue(sample, 'nada', 'x')).toBeUndefined();
  });
});

describe('supabase/config.toml', () => {
  it.each([
    ['auth', 'jwt_expiry', '900'],
    ['auth', 'enable_refresh_token_rotation', 'true'],
    ['auth', 'refresh_token_reuse_interval', '10'],
    ['auth', 'enable_signup', 'true'],
    ['auth', 'enable_anonymous_sign_ins', 'false'],
    ['auth', 'site_url', '"http://localhost:8787"'],
    ['auth.email', 'enable_confirmations', 'true'],
    ['auth.email', 'otp_expiry', '3600'],
    ['auth.email', 'otp_length', '6'],
    ['auth.email', 'max_frequency', '"1m"'],
    ['auth.rate_limit', 'email_sent', '100'],
    ['auth.external.google', 'enabled', 'false'],
    ['api', 'enabled', 'false'],
    ['local_smtp', 'enabled', 'true'],
    ['db.seed', 'enabled', 'true'],
  ])('[%s] %s = %s', (section, key, expected) => {
    expect(readTomlValue(CONFIG_TOML, section, key)).toBe(expected);
  });

  it('project_id é "audry"', () => {
    expect(CONFIG_TOML).toMatch(/^project_id = "audry"$/m);
  });

  it('lista de redirecionamento exata, sem curinga', () => {
    expect(readTomlStringList(CONFIG_TOML, 'auth', 'additional_redirect_urls')).toEqual([
      'http://localhost:8787/api/v1/auth/callback',
      'http://localhost:5173/api/v1/auth/callback',
    ]);
  });

  it.each([
    ['auth.email.template.magic_link', '"./supabase/templates/magic_link.html"'],
    ['auth.email.template.confirmation', '"./supabase/templates/confirmation.html"'],
  ])('[%s] tem assunto em pt-BR e aponta para o template', (section, contentPath) => {
    expect(readTomlValue(CONFIG_TOML, section, 'subject')).toBe('"Seu link de acesso à Audry"');
    expect(readTomlValue(CONFIG_TOML, section, 'content_path')).toBe(contentPath);
  });
});

describe.each(TEMPLATE_NAMES)('supabase/templates/%s', (templateName) => {
  const html = readFileSync(join(SUPABASE_DIR, 'templates', templateName), 'utf8');

  it('aponta para /entrar/confirmar com token_hash e type=email', () => {
    expect(html).toContain(
      'href="{{ .SiteURL }}/entrar/confirmar?token_hash={{ .TokenHash }}&amp;type=email"',
    );
  });

  it('traz o botão, o código de 6 dígitos, a validade e o aviso do Portal, em pt-BR', () => {
    expect(html).toContain('lang="pt-BR"');
    expect(html).toContain('Entrar na Audry');
    expect(html).toContain('Ou digite o código: <strong');
    expect(html).toContain('{{ .Token }}');
    expect(html).toContain('O link vale por 1 hora e só funciona uma vez.');
    expect(html).toContain('A Audry nunca pede a senha do seu Portal do iFood.');
  });

  it('não carrega imagem nem link de terceiros', () => {
    expect(html).not.toMatch(/<img/i);
    expect(html).not.toMatch(/https?:\/\//i);
  });
});
