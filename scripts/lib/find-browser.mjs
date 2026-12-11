// Acha um navegador da família Chromium para tarefas headless (render-png da plan 01-07,
// ícones da 01-14 e o driver de navegador da 01-09). Ordem: CHROME_PATH, Edge e Chrome nos
// caminhos padrão do Windows e, por fim, Chrome/Chromium nos caminhos padrão do Linux.
import { join } from 'node:path';

const LINUX_BROWSERS = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

/**
 * Caminhos candidatos no Windows, montados a partir das pastas do sistema presentes no env.
 * @param {Record<string, string | undefined>} env
 * @returns {string[]}
 */
function windowsCandidates(env) {
  const programDirs = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA];
  const relativePaths = [
    'Microsoft/Edge/Application/msedge.exe',
    'Google/Chrome/Application/chrome.exe',
  ];
  return programDirs
    .filter((dir) => typeof dir === 'string' && dir.length > 0)
    .flatMap((dir) => relativePaths.map((relativePath) => join(dir, relativePath)));
}

/**
 * Devolve o executável do primeiro navegador Chromium encontrado ou lança erro explicando onde
 * procurou. CHROME_PATH, quando definido, é obrigatório existir (não cai para os padrões).
 *
 * @example
 * findChromiumBrowser(process.env, existsSync); // 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
 * @param {Record<string, string | undefined>} env
 * @param {(path: string) => boolean} fileExists
 * @returns {string}
 */
export function findChromiumBrowser(env, fileExists) {
  if (env.CHROME_PATH) {
    if (fileExists(env.CHROME_PATH)) return env.CHROME_PATH;
    throw new Error(
      `CHROME_PATH aponta para "${env.CHROME_PATH}", que não existe; esperado o caminho de um executável Chromium (Chrome ou Edge).`,
    );
  }
  const candidates = [...windowsCandidates(env), ...LINUX_BROWSERS];
  const found = candidates.find((candidate) => fileExists(candidate));
  if (found !== undefined) return found;
  throw new Error(
    `Nenhum navegador Chromium encontrado em: ${candidates.join(', ')}. Instale Chrome ou Edge, ou defina CHROME_PATH com o caminho do executável.`,
  );
}
