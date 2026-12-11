import { describe, expect, it } from 'vitest';
import { buildHeadersFile, buildRobotsFile, edgeFiles } from '../integrations/edge-files.ts';
import type { SiteBuildEnv } from '../src/build-env.ts';

function hostedEnv(siteEnv: SiteBuildEnv['siteEnv']): SiteBuildEnv {
  return { siteEnv, siteUrl: 'https://audry.example', appUrl: 'https://app.audry.example' };
}

describe('buildHeadersFile', () => {
  it('em dev leva X-Robots-Tag noindex e a CSP sem unsafe-inline', () => {
    const headers = buildHeadersFile(hostedEnv('dev'));
    expect(headers).toContain('X-Robots-Tag: noindex, nofollow');
    expect(headers).toContain(
      "Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'",
    );
    expect(headers).not.toContain('unsafe-inline');
  });

  it('em production não leva X-Robots-Tag', () => {
    expect(buildHeadersFile(hostedEnv('production'))).not.toContain('X-Robots-Tag');
  });

  it('cacheia só /_astro/* como imutável', () => {
    const headers = buildHeadersFile(hostedEnv('production'));
    expect(headers).toMatch(
      /\/_astro\/\*\n {2}Cache-Control: public, max-age=31536000, immutable\n$/,
    );
    expect(headers.match(/Cache-Control/g)).toHaveLength(1);
  });
});

describe('buildRobotsFile', () => {
  it('em production libera e aponta o sitemap', () => {
    const robots = buildRobotsFile(hostedEnv('production'));
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Sitemap: https://audry.example/sitemap-index.xml');
  });

  it('em dev e local bloqueia tudo', () => {
    expect(buildRobotsFile(hostedEnv('dev'))).toBe('User-agent: *\nDisallow: /\n');
    expect(buildRobotsFile(hostedEnv('local'))).toContain('Disallow: /');
  });
});

describe('edgeFiles', () => {
  it('registra a geração no fim do build', () => {
    const integration = edgeFiles(hostedEnv('dev'));
    expect(integration.name).toBe('audry-edge-files');
    expect(integration.hooks['astro:build:done']).toBeTypeOf('function');
  });
});
