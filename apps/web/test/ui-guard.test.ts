// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Guarda das convenções da interface (skills frontend e seguranca, T-01-31/T-01-33): vale para
// todo arquivo .ts/.tsx de apps/web/src, inclusive as telas das próximas plans.
const SRC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

// Escala fechada de espaçamento (skill frontend §2.4; UI-SPEC, Spacing Scale).
const SPACING_SCALE: ReadonlySet<string> = new Set([
  '0',
  '1',
  '2',
  '3',
  '4',
  '6',
  '8',
  '12',
  '16',
  '24',
]);
const SPACING_PREFIXES = [
  'p',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
  'ps',
  'pe',
  'm',
  'mx',
  'my',
  'mt',
  'mr',
  'mb',
  'ml',
  'ms',
  'me',
  'gap',
  'gap-x',
  'gap-y',
  'space-x',
  'space-y',
  'inset',
  'inset-x',
  'inset-y',
  'top',
  'bottom',
  'left',
  'right',
  'start',
  'end',
];
const SPACING_CLASS = new RegExp(
  `(?<![\\w-])-?(?:${SPACING_PREFIXES.join('|')})-(\\d+(?:\\.\\d+)?)(?![\\w.])`,
  'g',
);

type CodeRule = { readonly name: string; readonly pattern: RegExp };

// Regras sobre o código (fora de comentário).
const CODE_RULES: readonly CodeRule[] = [
  { name: 'atributo style em JSX', pattern: /\bstyle=\{|\bstyle="/ },
  { name: 'inserção de HTML cru do React', pattern: /dangerouslySetInnerHTML|innerHTML/ },
  { name: 'acesso a localStorage/sessionStorage', pattern: /\b(?:localStorage|sessionStorage)\b/ },
  { name: 'acesso a document.cookie', pattern: /document\.cookie/ },
  { name: 'import de @supabase', pattern: /['"]@supabase\// },
];

// Regras sobre o texto das strings (classes do Tailwind).
const STRING_RULES: readonly CodeRule[] = [
  { name: 'classe com valor arbitrário entre colchetes', pattern: /[\w)]-\[[^\]]+\]/ },
  { name: 'cor hexadecimal em className', pattern: /#[0-9a-fA-F]{3,8}\b/ },
];

/** Linha sem comentário: some a linha de bloco/JSDoc e o trecho depois de " //". */
export function stripComment(line: string): string {
  const trimmed = line.trim();
  if (trimmed.startsWith('*') || trimmed.startsWith('/*') || trimmed.startsWith('//')) return '';
  const commentStart = line.indexOf(' //');
  return commentStart === -1 ? line : line.slice(0, commentStart);
}

/** Conteúdo de cada literal de string ('', "", ``) da linha. */
export function stringLiterals(line: string): string[] {
  return [...line.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map(
    (match) => match[1] ?? match[2] ?? match[3] ?? '',
  );
}

/** Classes de espaçamento fora da escala, ex.: ['p-5', 'mt-7']. */
export function offScaleSpacing(text: string): string[] {
  return [...text.matchAll(SPACING_CLASS)]
    .filter((match) => !SPACING_SCALE.has(match[1] ?? ''))
    .map((match) => match[0]);
}

function lineViolations(line: string): string[] {
  const code = stripComment(line);
  const strings = stringLiterals(code);
  const codeHits = CODE_RULES.filter((rule) => rule.pattern.test(code)).map((rule) => rule.name);
  const stringHits = STRING_RULES.filter((rule) => strings.some((text) => rule.pattern.test(text)));
  const spacingHits = strings
    .flatMap(offScaleSpacing)
    .map((cls) => `espaçamento fora da escala (${cls})`);
  return [...codeHits, ...stringHits.map((rule) => rule.name), ...spacingHits];
}

/** Violações de um arquivo como "arquivo:linha regra". */
export function findViolations(fileLabel: string, text: string): string[] {
  return text
    .split(/\r?\n/)
    .flatMap((line, index) =>
      lineViolations(line).map((rule) => `${fileLabel}:${index + 1} ${rule}`),
    );
}

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('ui-guard: apps/web/src segue as convenções da interface', () => {
  it('nenhum arquivo viola as regras (valor arbitrário, style, HTML cru, storage, cookie, @supabase, hex, espaçamento)', () => {
    const files = listSourceFiles(SRC_DIR);
    const violations = files.flatMap((file) =>
      findViolations(relative(SRC_DIR, file).replaceAll('\\', '/'), readFileSync(file, 'utf8')),
    );

    expect(files.length).toBeGreaterThan(10);
    expect(violations).toEqual([]);
  });
});

describe('ui-guard: as regras pegam o que devem pegar', () => {
  it.each([
    ['<div className="p-[13px]">', 'classe com valor arbitrário entre colchetes'],
    ["const c = 'text-[#333]';", 'classe com valor arbitrário entre colchetes'],
    ['<div style={{ color: "red" }}>', 'atributo style em JSX'],
    ['<div dangerouslySetInnerHTML={{ __html: x }} />', 'inserção de HTML cru do React'],
    ["localStorage.setItem('t', token);", 'acesso a localStorage/sessionStorage'],
    ['sessionStorage.clear();', 'acesso a localStorage/sessionStorage'],
    ['const all = document.cookie;', 'acesso a document.cookie'],
    ["import { createClient } from '@supabase/supabase-js';", 'import de @supabase'],
    ['<p className="text-text #ff0000">', 'cor hexadecimal em className'],
    ['<div className="flex p-5">', 'espaçamento fora da escala (p-5)'],
    ['<div className="md:mt-7 gap-x-10">', 'espaçamento fora da escala (mt-7)'],
  ])('%s → %s', (line, rule) => {
    expect(findViolations('x.tsx', line)).toContain(`x.tsx:1 ${rule}`);
  });

  it('aceita classes da escala, palavras-chave e texto de comentário', () => {
    const ok = [
      '<div className="mx-auto p-4 md:p-6 gap-2 -mt-1 pb-safe min-h-11 size-11">',
      '// nunca use localStorage aqui',
      ' * o front não lê document.cookie',
      "const path = 'm9 12 2 2 4-4';",
    ].join('\n');

    expect(findViolations('ok.tsx', ok)).toEqual([]);
  });

  it('offScaleSpacing lista só o que está fora da escala', () => {
    expect(offScaleSpacing('p-4 px-5 gap-y-24 top-11')).toEqual(['px-5', 'top-11']);
  });

  it('stringLiterals e stripComment isolam strings e tiram comentários', () => {
    expect(stringLiterals(`a('x') + "y" + \`z\``)).toEqual(['x', 'y', 'z']);
    expect(stripComment("const u = 'https://x'; // localStorage")).toBe("const u = 'https://x';");
  });
});
