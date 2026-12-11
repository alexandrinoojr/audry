#!/usr/bin/env node
// Varre o HTML gerado (dist) atrás de tudo que a CSP sem 'unsafe-inline' bloquearia (SITE-04,
// ameaça T-01-12): <style>, atributo style=, handler on*=, <script> sem src, javascript: e
// <link>/<script> apontando para outra origem. Sem dependências: expressões regulares sobre o
// HTML estático do Astro, que não gera atributos dinâmicos.
// Uso: node scripts/csp-lint.mjs DIST_DIR   (saída 1 listando "arquivo: problema")
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Links absolutos aceitos: só os que não carregam recurso (SEO), nunca stylesheet/preload/icon.
const METADATA_LINK_RELS = new Set(['canonical', 'alternate', 'sitemap']);
const CROSS_ORIGIN_URL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;

/** @typedef {{ test: (html: string) => string[] }} CspRule */

/** @param {RegExp} pattern @param {string} message @returns {CspRule} */
function patternRule(pattern, message) {
  return { test: (html) => (pattern.test(html) ? [message] : []) };
}

/** @param {string} tag @param {string} name */
function readAttribute(tag, name) {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return match === null ? undefined : (match[1] ?? match[2] ?? match[3] ?? '');
}

/** @param {string} html */
function findInlineScripts(html) {
  const openTags = html.match(/<script\b[^>]*>/gi) ?? [];
  return openTags.some((tag) => readAttribute(tag, 'src') === undefined)
    ? ['<script> inline (sem src)']
    : [];
}

/** @param {string} html */
function findCrossOriginScripts(html) {
  const openTags = html.match(/<script\b[^>]*>/gi) ?? [];
  return openTags
    .map((tag) => readAttribute(tag, 'src'))
    .filter((src) => src !== undefined && CROSS_ORIGIN_URL.test(src))
    .map((src) => `<script> de outra origem: ${src}`);
}

/** @param {string} html */
function findCrossOriginLinks(html) {
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  return linkTags
    .filter((tag) => !METADATA_LINK_RELS.has((readAttribute(tag, 'rel') ?? '').toLowerCase()))
    .map((tag) => readAttribute(tag, 'href'))
    .filter((href) => href !== undefined && CROSS_ORIGIN_URL.test(href))
    .map((href) => `<link> de outra origem: ${href}`);
}

/** @type {CspRule[]} */
const CSP_RULES = [
  patternRule(/<style\b/i, '<style> inline'),
  patternRule(/<[a-z][^>]*\sstyle\s*=/i, 'atributo style='),
  patternRule(/<[a-z][^>]*\son[a-z]+\s*=/i, 'handler on*= inline'),
  patternRule(/javascript:/i, 'URL javascript:'),
  { test: findInlineScripts },
  { test: findCrossOriginScripts },
  { test: findCrossOriginLinks },
];

/**
 * Devolve os problemas de CSP de um HTML (lista vazia = limpo).
 * @example findCspProblems('<p style="color:red">') // ['atributo style=']
 * @param {string} html
 * @returns {string[]}
 */
export function findCspProblems(html) {
  return CSP_RULES.flatMap((rule) => rule.test(html));
}

/** @param {string} dir @returns {string[]} */
export function listHtmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

/** @param {string} distDir @returns {string[]} linhas "arquivo: problema" */
export function lintDist(distDir) {
  return listHtmlFiles(distDir).flatMap((file) =>
    findCspProblems(readFileSync(file, 'utf8')).map(
      (problem) => `${relative(distDir, file)}: ${problem}`,
    ),
  );
}

/** @param {string[]} args @returns {number} código de saída */
export function runCspLint(args) {
  const distDir = args[0];
  if (distDir === undefined || !statSync(distDir, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(
      `csp-lint: pasta inválida "${distDir ?? ''}". Uso: node scripts/csp-lint.mjs DIST_DIR`,
    );
    return 1;
  }
  const htmlCount = listHtmlFiles(distDir).length;
  if (htmlCount === 0) {
    console.error(`csp-lint: nenhum .html em ${distDir}; rode o build antes.`);
    return 1;
  }
  const problems = lintDist(distDir);
  for (const line of problems) console.error(line);
  if (problems.length > 0) return 1;
  console.log(`csp-lint: ${htmlCount} arquivo(s) HTML sem inline proibido pela CSP.`);
  return 0;
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  process.exitCode = runCspLint(process.argv.slice(2));
}
