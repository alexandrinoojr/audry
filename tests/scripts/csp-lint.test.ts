import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { findCspProblems } from '../../scripts/csp-lint.mjs';

const CSP_LINT_SCRIPT = fileURLToPath(new URL('../../scripts/csp-lint.mjs', import.meta.url));

const CLEAN_PAGE = [
  '<!doctype html><html lang="pt-BR"><head>',
  '<link rel="stylesheet" href="/_astro/index.css">',
  '<link rel="canonical" href="https://audry.example/">',
  '<script type="module" src="/_astro/site.js"></script>',
  '</head><body><a href="#conteudo" class="sr-only">Pular</a></body></html>',
].join('');

const tempDirs: string[] = [];

// Monta um "dist" temporário com os HTMLs dados (nome relativo -> conteúdo).
function createDist(pages: Readonly<Record<string, string>>): string {
  const dist = mkdtempSync(join(tmpdir(), 'audry-csp-lint-'));
  tempDirs.push(dist);
  for (const [name, html] of Object.entries(pages)) {
    const file = join(dist, name);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, html, 'utf8');
  }
  return dist;
}

function runCspLintCli(distDir: string): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [CSP_LINT_SCRIPT, distDir], { encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('csp-lint (CLI)', () => {
  it('aceita um dist limpo', () => {
    const { status, output } = runCspLintCli(createDist({ 'index.html': CLEAN_PAGE }));
    expect(status).toBe(0);
    expect(output).toContain('1 arquivo(s) HTML sem inline proibido');
  });

  it('acusa atributo style, handler onclick e script inline com arquivo e problema', () => {
    const dist = createDist({
      'index.html': CLEAN_PAGE,
      'estilo.html': '<p style="color:red">oi</p>',
      'clique.html': '<button onclick="x()">ok</button>',
      'sub/script.html': '<script>alert(1)</script>',
    });
    const { status, output } = runCspLintCli(dist);
    expect(status).toBe(1);
    expect(output).toContain('estilo.html: atributo style=');
    expect(output).toContain('clique.html: handler on*= inline');
    expect(output).toMatch(/sub[\\/]script\.html: <script> inline \(sem src\)/);
  });

  it('falha com pasta inexistente ou sem HTML', () => {
    expect(runCspLintCli(join(tmpdir(), 'audry-csp-lint-nao-existe')).status).toBe(1);
    const empty = runCspLintCli(createDist({}));
    expect(empty.status).toBe(1);
    expect(empty.output).toContain('nenhum .html');
  });
});

describe('findCspProblems', () => {
  it('acusa <style>, javascript: e recurso de outra origem', () => {
    const html = [
      '<style>p{}</style>',
      '<a href="javascript:void(0)">x</a>',
      '<script src="https://cdn.example/x.js"></script>',
      '<link rel="stylesheet" href="//cdn.example/x.css">',
    ].join('');
    expect(findCspProblems(html)).toEqual([
      '<style> inline',
      'URL javascript:',
      '<script> de outra origem: https://cdn.example/x.js',
      '<link> de outra origem: //cdn.example/x.css',
    ]);
  });

  it('aceita canonical absoluto e não confunde data-on* com handler', () => {
    expect(findCspProblems(CLEAN_PAGE)).toEqual([]);
    expect(findCspProblems('<div data-onboarding="1">x</div>')).toEqual([]);
  });
});
