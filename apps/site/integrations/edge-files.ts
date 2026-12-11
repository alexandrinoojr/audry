import { writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';
import type { SiteBuildEnv } from '../src/build-env.ts';

// CSP da landing: tudo de arquivo próprio, sem 'unsafe-inline' (SITE-04, ameaça T-01-12).
// img-src mantém data: (mesma política do app); com assetsInlineLimit 0 o build não gera data:.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const SECURITY_HEADER_LINES: readonly string[] = [
  `Content-Security-Policy: ${CONTENT_SECURITY_POLICY}`,
  'Strict-Transport-Security: max-age=31536000; includeSubDomains',
  'X-Content-Type-Options: nosniff',
  'X-Frame-Options: DENY',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy: same-origin',
];

/**
 * Conteúdo do `_headers` (Cloudflare Static Assets) para o ambiente do build.
 * Fora de produção, o site leva `X-Robots-Tag: noindex` (ameaça T-01-13).
 *
 * @example
 * buildHeadersFile({ siteEnv: 'dev', siteUrl, appUrl }); // contém "X-Robots-Tag: noindex, nofollow"
 */
export function buildHeadersFile(env: SiteBuildEnv): string {
  const pageHeaders = [...SECURITY_HEADER_LINES];
  if (env.siteEnv !== 'production') {
    pageHeaders.push('X-Robots-Tag: noindex, nofollow');
  }
  const lines = [
    '/*',
    ...pageHeaders.map((line) => `  ${line}`),
    '/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
  ];
  return `${lines.join('\n')}\n`;
}

/**
 * Conteúdo do `robots.txt`: só produção é indexável e aponta o sitemap.
 *
 * @example
 * buildRobotsFile({ siteEnv: 'production', siteUrl: 'https://audry.com.br', appUrl }); // "...Sitemap: https://audry.com.br/sitemap-index.xml"
 */
export function buildRobotsFile(env: SiteBuildEnv): string {
  if (env.siteEnv !== 'production') {
    return 'User-agent: *\nDisallow: /\n';
  }
  return `User-agent: *\nAllow: /\n\nSitemap: ${env.siteUrl}/sitemap-index.xml\n`;
}

/**
 * Integração do Astro que grava `_headers` e `robots.txt` no `dist` ao fim do build.
 * Arquivos com `_` em `src/pages` são ignorados pelo Astro; por isso a geração acontece aqui.
 *
 * @example
 * integrations: [sitemap(), edgeFiles(parseSiteBuildEnv(process.env))]
 */
export function edgeFiles(env: SiteBuildEnv): AstroIntegration {
  return {
    name: 'audry-edge-files',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        await writeFile(new URL('_headers', dir), buildHeadersFile(env), 'utf8');
        await writeFile(new URL('robots.txt', dir), buildRobotsFile(env), 'utf8');
      },
    },
  };
}
