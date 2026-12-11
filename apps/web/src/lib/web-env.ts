/**
 * Ambiente público do app, lido uma vez de `import.meta.env` (só `VITE_SITE_URL`).
 * Ausente ou vazio → site local (`http://localhost:4321`), para o build do smoke e o `vite dev`.
 * Presente → precisa ser `https:` ou `http://localhost`; senão o app para com o valor na mensagem.
 *
 * @example
 * parseWebEnv({ VITE_SITE_URL: 'https://audry.com.br/' }); // { siteUrl: 'https://audry.com.br' }
 */
export interface WebEnv {
  readonly siteUrl: string;
}

export type RawWebEnv = Readonly<{ VITE_SITE_URL?: string | undefined }>;

const LOCAL_SITE_URL = 'http://localhost:4321';
const LOCAL_HOSTNAMES: ReadonlySet<string> = new Set(['localhost', '127.0.0.1']);

function isAllowedSiteUrl(url: URL): boolean {
  if (url.protocol === 'https:') return true;
  return url.protocol === 'http:' && LOCAL_HOSTNAMES.has(url.hostname);
}

export function parseWebEnv(raw: RawWebEnv): WebEnv {
  const value = raw.VITE_SITE_URL ?? '';
  if (value === '') return { siteUrl: LOCAL_SITE_URL };
  const parsed = URL.parse(value);
  if (parsed === null || !isAllowedSiteUrl(parsed)) {
    throw new Error(
      `VITE_SITE_URL inválida: "${value}". Esperado uma URL https (ex.: https://audry.com.br) ou http://localhost.`,
    );
  }
  return { siteUrl: parsed.origin };
}

export const webEnv: WebEnv = parseWebEnv(import.meta.env);
