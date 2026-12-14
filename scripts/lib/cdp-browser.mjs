// Driver mínimo de navegador pelo Chrome DevTools Protocol (plan 01-09), sem dependência nova:
// WebSocket nativo do Node 26 e findChromiumBrowser da plan 01-07. Usado pelo smoke (fluxos
// web-login e skeleton) e pelos prints do manual (01-16). Só para máquina local e CI.
// Uso: const browser = await launchBrowser(); const page = await browser.openPage(url); ...; await browser.close();
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findChromiumBrowser } from './find-browser.mjs';

const LAUNCH_TIMEOUT_MS = 20_000;
const COMMAND_TIMEOUT_MS = 15_000;
const POLL_INTERVAL_MS = 100;
const DEFAULT_WAIT_MS = 15_000;
const TEXT_SELECTOR_PREFIX = 'text=';

/**
 * Argumentos do Chromium headless com porta de depuração escolhida pelo sistema e perfil novo.
 * @param {string} userDataDir
 * @returns {string[]}
 */
export function buildLaunchArgs(userDataDir) {
  return [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    'about:blank',
  ];
}

/**
 * URL `ws://` do navegador a partir do stderr ("DevTools listening on ws://..."), ou null.
 * @param {string} stderrText
 * @returns {string | null}
 */
export function parseDevToolsUrl(stderrText) {
  return stderrText.match(/DevTools listening on (ws:\/\/\S+)/)?.[1] ?? null;
}

/**
 * Expressão JS que acha um elemento: CSS comum, ou `text=Rótulo` para botão, link, título ou
 * rótulo com aquele texto exato (o smoke clica pelo texto que o dono vê).
 * @param {string} selector
 * @returns {string}
 */
export function buildFindElementExpression(selector) {
  if (!selector.startsWith(TEXT_SELECTOR_PREFIX)) {
    return `document.querySelector(${JSON.stringify(selector)})`;
  }
  const text = JSON.stringify(selector.slice(TEXT_SELECTOR_PREFIX.length));
  return `[...document.querySelectorAll('button, a, h1, h2, label')].find((el) => el.textContent.trim() === ${text}) ?? null`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForDevToolsUrl(child) {
  return new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => {
      reject(new Error(`navegador não abriu a porta de depuração em ${LAUNCH_TIMEOUT_MS} ms`));
    }, LAUNCH_TIMEOUT_MS);
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
      const url = parseDevToolsUrl(stderr);
      if (url === null) return;
      clearTimeout(timer);
      resolve(url);
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`navegador saiu com código ${code} antes de abrir a porta de depuração`));
    });
  });
}

/** Conexão CDP sobre WebSocket: `send(method, params, sessionId)` e `on(evento)`. */
async function connectCdp(wsUrl) {
  const socket = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', () => reject(new Error(`CDP: falha ao conectar em ${wsUrl}`)));
  });
  const pending = new Map();
  socket.addEventListener('message', (event) =>
    settleReply(pending, JSON.parse(String(event.data))),
  );
  let nextId = 1;
  function send(method, params = {}, sessionId = undefined) {
    const id = nextId++;
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return awaitReply(pending, id, method);
  }
  return { send, close: () => socket.close() };
}

function awaitReply(pending, id, method) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP: ${method} sem resposta em ${COMMAND_TIMEOUT_MS} ms`));
    }, COMMAND_TIMEOUT_MS);
    pending.set(id, { resolve, reject, timer, method });
  });
}

function settleReply(pending, message) {
  const entry = pending.get(message.id);
  if (entry === undefined) return;
  pending.delete(message.id);
  clearTimeout(entry.timer);
  if (message.error)
    entry.reject(new Error(`CDP: ${entry.method} falhou: ${message.error.message}`));
  else entry.resolve(message.result);
}

/**
 * Abre o Chromium headless com perfil temporário e devolve `{ openPage, close }`.
 * @example const browser = await launchBrowser(); const page = await browser.openPage('http://localhost:8787/entrar');
 */
export async function launchBrowser(env = process.env) {
  const executable = findChromiumBrowser(env, existsSync);
  const userDataDir = await mkdtemp(join(tmpdir(), 'audry-cdp-'));
  const child = spawn(executable, buildLaunchArgs(userDataDir), {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const connection = await connectCdp(await waitForDevToolsUrl(child));
  return {
    openPage: (url) => openPage(connection, url),
    close: () => closeBrowser(connection, child, userDataDir),
  };
}

async function closeBrowser(connection, child, userDataDir) {
  await connection.send('Browser.close').catch(() => undefined);
  connection.close();
  const exited = await Promise.race([
    new Promise((resolve) => child.once('exit', () => resolve(true))),
    sleep(5_000).then(() => child.exitCode !== null),
  ]);
  if (!exited) child.kill();
  await rm(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

async function openPage(connection, url) {
  const { targetId } = await connection.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await connection.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => connection.send(method, params, sessionId);
  await send('Network.enable');
  const page = createPage(send);
  if (url !== 'about:blank') await page.navigate(url);
  return page;
}

/** Métodos de página do driver. Cada um lança erro com o seletor ou a URL envolvida. */
function createPage(send) {
  const page = {
    navigate: (url) => navigate(send, page, url),
    evaluate: (expression) => evaluate(send, expression),
    waitFor: (expression, timeoutMs, label) => waitFor(page, expression, timeoutMs, label),
    waitForSelector: (selector, timeoutMs = DEFAULT_WAIT_MS) =>
      waitFor(page, `(${buildFindElementExpression(selector)}) !== null`, timeoutMs, selector),
    typeInto: (selector, text) => typeInto(send, page, selector, text),
    click: (selector) => click(send, page, selector),
    getCookies: () => send('Network.getCookies').then((result) => result.cookies),
    setExtraHttpHeaders: (headers) => send('Network.setExtraHTTPHeaders', { headers }),
    setViewport: (width, height) =>
      send('Emulation.setDeviceMetricsOverride', buildViewportParams(width, height)),
    screenshot: (path, width, height) => screenshot(send, path, width, height),
  };
  return page;
}

async function navigate(send, page, url) {
  const result = await send('Page.navigate', { url });
  if (result.errorText) throw new Error(`não abriu ${url}: ${result.errorText}`);
  await waitFor(page, "document.readyState === 'complete'", DEFAULT_WAIT_MS, url);
}

async function evaluate(send, expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    const detail = result.exceptionDetails.exception?.description ?? result.exceptionDetails.text;
    throw new Error(`erro ao avaliar no navegador: ${detail}`);
  }
  return result.result.value;
}

async function waitFor(page, expression, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await page.evaluate(expression)) === true) return;
    await sleep(POLL_INTERVAL_MS);
  }
  throw new Error(`"${label}" não apareceu em ${timeoutMs} ms`);
}

async function typeInto(send, page, selector, text) {
  await page.waitForSelector(selector);
  const focused = await page.evaluate(
    `(() => { const el = ${buildFindElementExpression(selector)}; el.focus(); return document.activeElement === el; })()`,
  );
  if (focused !== true) throw new Error(`não consegui focar "${selector}" para digitar`);
  await send('Input.insertText', { text });
}

async function click(send, page, selector) {
  await page.waitForSelector(selector);
  const point = await page.evaluate(
    `(() => { const el = ${buildFindElementExpression(selector)}; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`,
  );
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

/**
 * Parâmetros do `Emulation.setDeviceMetricsOverride`: escala 1 e modo celular abaixo de 768 px.
 * Os prints do manual (01-16) fixam o tamanho antes de navegar, para o layout já nascer no celular.
 * @example buildViewportParams(390, 844).mobile === true
 * @param {number} width
 * @param {number} height
 */
export function buildViewportParams(width, height) {
  return { width, height, deviceScaleFactor: 1, mobile: width < 768 };
}

async function screenshot(send, path, width, height) {
  await send('Emulation.setDeviceMetricsOverride', buildViewportParams(width, height));
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path, Buffer.from(data, 'base64'));
}
