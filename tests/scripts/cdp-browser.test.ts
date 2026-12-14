import { describe, expect, it } from 'vitest';
import {
  buildFindElementExpression,
  buildLaunchArgs,
  buildViewportParams,
  parseDevToolsUrl,
} from '../../scripts/lib/cdp-browser.mjs';

describe('cdp-browser: partes puras do driver', () => {
  it('buildLaunchArgs abre headless, porta escolhida pelo sistema e perfil temporário', () => {
    const args = buildLaunchArgs('C:/tmp/perfil');

    expect(args).toContain('--headless=new');
    expect(args).toContain('--remote-debugging-port=0');
    expect(args).toContain('--user-data-dir=C:/tmp/perfil');
  });

  it('parseDevToolsUrl lê a URL ws do stderr ou devolve null', () => {
    const stderr = 'algo\nDevTools listening on ws://127.0.0.1:51234/devtools/browser/abc-123\n';

    expect(parseDevToolsUrl(stderr)).toBe('ws://127.0.0.1:51234/devtools/browser/abc-123');
    expect(parseDevToolsUrl('ainda subindo')).toBeNull();
  });

  it('buildFindElementExpression usa querySelector para CSS, com o seletor escapado', () => {
    expect(buildFindElementExpression('input[name="email"]')).toBe(
      'document.querySelector("input[name=\\"email\\"]")',
    );
  });

  it('buildFindElementExpression com text= procura pelo texto exato visível', () => {
    const expression = buildFindElementExpression('text=Entrar com o código');

    expect(expression).toContain("querySelectorAll('button, a, h1, h2, label')");
    expect(expression).toContain('"Entrar com o código"');
  });

  it('buildViewportParams usa escala 1 e liga o modo celular só abaixo de 768 px', () => {
    expect(buildViewportParams(390, 844)).toEqual({
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    expect(buildViewportParams(1280, 800).mobile).toBe(false);
  });
});
