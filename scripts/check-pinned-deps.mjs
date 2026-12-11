#!/usr/bin/env node
// Verifica que toda dependência do monorepo usa versão exata (T-01-01).
// Uso: node scripts/check-pinned-deps.mjs [raiz]   (saída 1 se achar versão flutuante)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEP_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];
const WORKSPACE_DIRS = ['apps', 'packages'];
// Só versão exata (1.2.3 ou 1.2.3-rc.1) e os protocolos do próprio pnpm passam.
// Isso recusa ^, ~, *, >, <, latest, next, tags e intervalos de uma vez.
const EXACT_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const PNPM_PROTOCOL = /^(catalog:[\w-]*|workspace:\*)$/;

/** @param {string} version */
export function isPinned(version) {
  return EXACT_VERSION.test(version) || PNPM_PROTOCOL.test(version);
}

/** Lista o package.json da raiz e os de apps/* e packages/*. */
export function listManifestPaths(root) {
  const paths = [join(root, 'package.json')];
  for (const dir of WORKSPACE_DIRS) {
    const base = join(root, dir);
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base, { withFileTypes: true })) {
      const manifest = join(base, entry.name, 'package.json');
      if (entry.isDirectory() && existsSync(manifest)) paths.push(manifest);
    }
  }
  return paths;
}

/** Devolve `{ pkg, field, version }` para cada dependência não fixada do manifesto. */
export function findFloatingVersions(manifest) {
  const found = [];
  for (const field of DEP_FIELDS) {
    for (const [pkg, version] of Object.entries(manifest[field] ?? {})) {
      if (!isPinned(String(version))) found.push({ pkg, field, version: String(version) });
    }
  }
  return found;
}

/** Lê o bloco `catalog:` do pnpm-workspace.yaml (linhas `nome: versão`, sem dependência de YAML). */
export function findFloatingCatalogEntries(root) {
  const file = join(root, 'pnpm-workspace.yaml');
  if (!existsSync(file)) return [];
  const found = [];
  let inCatalog = false;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (/^\S/.test(line)) inCatalog = /^catalog:\s*$/.test(line);
    const entry = inCatalog && line.match(/^\s+['"]?([^'":]+)['"]?:\s*['"]?([^'"\s#]+)/);
    if (entry && !isPinned(entry[2])) {
      found.push({ pkg: entry[1], field: 'catalog', version: entry[2] });
    }
  }
  return found;
}

/** Junta os achados de todos os manifestos e do catálogo, com o arquivo de origem. */
export function collectFindings(root) {
  const findings = [];
  for (const path of listManifestPaths(root)) {
    const manifest = JSON.parse(readFileSync(path, 'utf8'));
    for (const item of findFloatingVersions(manifest)) findings.push({ file: path, ...item });
  }
  for (const item of findFloatingCatalogEntries(root)) {
    findings.push({ file: join(root, 'pnpm-workspace.yaml'), ...item });
  }
  return findings;
}

function main() {
  const root = resolve(process.argv[2] ?? '.');
  const findings = collectFindings(root);
  for (const { file, pkg, field, version } of findings) {
    console.log(`${pkg} -> ${field} -> ${version} (${file})`);
  }
  if (findings.length > 0) {
    console.log(
      `\n${findings.length} versao(oes) nao fixada(s). Use versao exata (sem ^, ~, * ou latest).`,
    );
    process.exit(1);
  }
  console.log('OK: todas as dependencias usam versao exata, catalog: ou workspace:*.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
