import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findChromiumBrowser } from '../../scripts/lib/find-browser.mjs';
import { buildScreenshotArgs, parseRenderArgs, renderPng } from '../../scripts/render-png.mjs';

// render-png e find-browser (plan 01-07): escolha do navegador e montagem dos argumentos.
// Nenhum navegador é aberto: o processo é o FakeProcessRunner e o disco, um conjunto em memória.

const EDGE_X86 = join('C:/PF86', 'Microsoft/Edge/Application/msedge.exe');
const CHROME_PF = join('C:/PF', 'Google/Chrome/Application/chrome.exe');
const WINDOWS_ENV = { 'ProgramFiles(x86)': 'C:/PF86', ProgramFiles: 'C:/PF' };

/** Disco falso: só existem os caminhos informados (e o que o processo "gerar"). */
class FakeFileSystem {
  readonly files: Set<string>;

  constructor(paths: string[]) {
    this.files = new Set(paths);
  }

  exists = (path: string): boolean => this.files.has(path);
}

/** Registra as chamadas e simula a saída do navegador (gera o PNG quando sai com 0). */
class FakeProcessRunner {
  readonly calls: { command: string; args: string[] }[] = [];

  constructor(
    private readonly disk: FakeFileSystem,
    private readonly status: number,
  ) {}

  run = (command: string, args: string[]): { status: number } => {
    this.calls.push({ command, args });
    const screenshot = args.find((arg) => arg.startsWith('--screenshot='));
    if (this.status === 0 && screenshot) this.disk.files.add(screenshot.slice(13));
    return { status: this.status };
  };
}

describe('findChromiumBrowser', () => {
  it('usa CHROME_PATH quando existe', () => {
    const disk = new FakeFileSystem(['/opt/chrome', EDGE_X86]);
    expect(findChromiumBrowser({ ...WINDOWS_ENV, CHROME_PATH: '/opt/chrome' }, disk.exists)).toBe(
      '/opt/chrome',
    );
  });

  it('falha com mensagem clara se CHROME_PATH não existe (não cai para os padrões)', () => {
    const disk = new FakeFileSystem([EDGE_X86]);
    expect(() => findChromiumBrowser({ CHROME_PATH: '/nada' }, disk.exists)).toThrow(/\/nada/);
  });

  it('no Windows prefere o Edge e depois o Chrome', () => {
    expect(findChromiumBrowser(WINDOWS_ENV, new FakeFileSystem([CHROME_PF, EDGE_X86]).exists)).toBe(
      EDGE_X86,
    );
    expect(findChromiumBrowser(WINDOWS_ENV, new FakeFileSystem([CHROME_PF]).exists)).toBe(
      CHROME_PF,
    );
  });

  it('no Linux acha google-chrome ou chromium', () => {
    expect(findChromiumBrowser({}, new FakeFileSystem(['/usr/bin/chromium']).exists)).toBe(
      '/usr/bin/chromium',
    );
  });

  it('sem navegador, lança erro dizendo onde procurou e como resolver', () => {
    expect(() => findChromiumBrowser(WINDOWS_ENV, new FakeFileSystem([]).exists)).toThrow(
      /Nenhum navegador Chromium.*CHROME_PATH/,
    );
  });
});

describe('render-png', () => {
  const request = parseRenderArgs(['og/card.html', 'public/og.png', '1200', '630']);

  it('lê os argumentos e recusa tamanho inválido', () => {
    expect(request.width).toBe(1200);
    expect(request.height).toBe(630);
    expect(() => parseRenderArgs(['a.html', 'b.png', '0', '630'])).toThrow(/WIDTH inválido/);
    expect(() => parseRenderArgs(['a.html'])).toThrow(/HTML_PATH OUT_PATH WIDTH HEIGHT/);
  });

  it('monta headless, tamanho da janela, saída e a URL file:// do HTML', () => {
    const args = buildScreenshotArgs(request, '/tmp/perfil');
    expect(args).toEqual(
      expect.arrayContaining([
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--user-data-dir=/tmp/perfil',
        '--window-size=1200,630',
        `--screenshot=${request.outPath}`,
      ]),
    );
    expect(args.at(-1)).toMatch(/^file:\/\/.*card\.html$/);
  });

  it('roda o navegador encontrado e confere que o PNG saiu', () => {
    const disk = new FakeFileSystem([EDGE_X86, request.htmlPath]);
    const runner = new FakeProcessRunner(disk, 0);
    const deps = { env: WINDOWS_ENV, fileExists: disk.exists, runProcess: runner.run };
    renderPng(request, { ...deps, userDataDir: '/tmp/perfil' });
    expect(runner.calls.map((call) => call.command)).toEqual([EDGE_X86]);
  });

  it('falha com mensagem clara se o navegador sai com erro', () => {
    const disk = new FakeFileSystem([EDGE_X86, request.htmlPath]);
    const runner = new FakeProcessRunner(disk, 1);
    const deps = { env: WINDOWS_ENV, fileExists: disk.exists, runProcess: runner.run };
    expect(() => renderPng(request, { ...deps, userDataDir: '/tmp/p' })).toThrow(/saiu com 1/);
  });

  it('sem navegador, não roda nada e explica', () => {
    const disk = new FakeFileSystem([request.htmlPath]);
    const runner = new FakeProcessRunner(disk, 0);
    const deps = { env: WINDOWS_ENV, fileExists: disk.exists, runProcess: runner.run };
    expect(() => renderPng(request, { ...deps, userDataDir: '/tmp/p' })).toThrow(/Nenhum/);
    expect(runner.calls).toHaveLength(0);
  });
});
