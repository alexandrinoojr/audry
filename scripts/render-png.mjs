#!/usr/bin/env node
// Renderiza um HTML local em PNG com um navegador Chromium headless (imagem Open Graph da
// plan 01-07 e, na 01-14, os ícones do PWA). Sem dependências: usa o --screenshot do próprio
// navegador, com um perfil temporário para não tocar no perfil do usuário.
// Uso: node scripts/render-png.mjs HTML_PATH OUT_PATH WIDTH HEIGHT
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findChromiumBrowser } from './lib/find-browser.mjs';

// Tempo virtual para a fonte (@font-face) carregar antes da captura.
const VIRTUAL_TIME_BUDGET_MS = 3000;

/**
 * @typedef {{ htmlPath: string, outPath: string, width: number, height: number }} RenderRequest
 * @typedef {(command: string, args: string[]) => { status: number | null }} ProcessRunner
 * @typedef {{ env: Record<string, string | undefined>, fileExists: (path: string) => boolean,
 *   runProcess: ProcessRunner, userDataDir: string }} RenderDeps
 */

/** @param {string} raw @param {string} name */
function parseDimension(raw, name) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 4096) {
    throw new Error(`${name} inválido: "${raw}"; esperado inteiro de 1 a 4096 (pixels).`);
  }
  return value;
}

/**
 * Lê os argumentos da linha de comando (HTML_PATH OUT_PATH WIDTH HEIGHT).
 * @example parseRenderArgs(['og.html', 'og.png', '1200', '630']).width // 1200
 * @param {string[]} argv
 * @returns {RenderRequest}
 */
export function parseRenderArgs(argv) {
  const [htmlPath, outPath, width, height] = argv;
  if (!htmlPath || !outPath || width === undefined || height === undefined) {
    throw new Error(
      `Argumentos recebidos: ${JSON.stringify(argv)}; esperado HTML_PATH OUT_PATH WIDTH HEIGHT.`,
    );
  }
  return {
    htmlPath: resolve(htmlPath),
    outPath: resolve(outPath),
    width: parseDimension(width, 'WIDTH'),
    height: parseDimension(height, 'HEIGHT'),
  };
}

/**
 * Argumentos do navegador headless para capturar `htmlPath` no tamanho exato pedido.
 * @example buildScreenshotArgs(request, 'C:/tmp/perfil').includes('--headless=new') // true
 * @param {RenderRequest} request
 * @param {string} userDataDir
 * @returns {string[]}
 */
export function buildScreenshotArgs(request, userDataDir) {
  return [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    `--user-data-dir=${userDataDir}`,
    `--virtual-time-budget=${VIRTUAL_TIME_BUDGET_MS}`,
    `--window-size=${request.width},${request.height}`,
    `--screenshot=${request.outPath}`,
    pathToFileURL(request.htmlPath).href,
  ];
}

/**
 * Renderiza o PNG e confere que o arquivo saiu; lança erro com o motivo se algo falhar.
 * @param {RenderRequest} request
 * @param {RenderDeps} deps
 */
export function renderPng(request, deps) {
  if (!deps.fileExists(request.htmlPath)) {
    throw new Error(`HTML_PATH "${request.htmlPath}" não existe; esperado um arquivo .html.`);
  }
  const browser = findChromiumBrowser(deps.env, deps.fileExists);
  const result = deps.runProcess(browser, buildScreenshotArgs(request, deps.userDataDir));
  if (result.status !== 0) {
    throw new Error(`Navegador "${browser}" saiu com ${result.status}; esperado 0.`);
  }
  if (!deps.fileExists(request.outPath)) {
    throw new Error(`O navegador não gerou "${request.outPath}"; esperado um PNG nesse caminho.`);
  }
}

/** @type {ProcessRunner} */
function runBrowser(command, args) {
  return spawnSync(command, args, { stdio: 'inherit', timeout: 60_000 });
}

function main() {
  const userDataDir = mkdtempSync(join(tmpdir(), 'audry-render-png-'));
  try {
    const request = parseRenderArgs(process.argv.slice(2));
    const deps = { env: process.env, fileExists: existsSync, runProcess: runBrowser, userDataDir };
    renderPng(request, deps);
    process.stdout.write(`render-png: ${request.outPath} (${request.width}x${request.height})\n`);
  } catch (error) {
    process.stderr.write(`render-png: ${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 1;
  } finally {
    rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
