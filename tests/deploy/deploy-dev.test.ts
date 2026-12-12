import { describe, expect, it } from 'vitest';
import { buildSteps, deploySteps, parseDeployMode } from '../../scripts/deploy-dev.mjs';

const TARGETS = {
  appOrigin: 'https://audry-dev.time-ficticio.workers.dev',
  siteOrigin: 'https://audry-site-dev.time-ficticio.workers.dev',
};

describe('parseDeployMode', () => {
  it.each([
    [[], 'deploy'],
    [['--dry-run'], 'dry-run'],
    [['--check'], 'check'],
  ])('%j → %s', (argv, mode) => {
    expect(parseDeployMode(argv)).toBe(mode);
  });

  it.each([[['--force']], [['--dry-run', '--check']]])('recusa %j', (argv) => {
    expect(() => parseDeployMode(argv)).toThrow(/argumentos inválidos/);
  });
});

describe('buildSteps', () => {
  const steps = buildSteps(TARGETS);

  it('builda o app com VITE_SITE_URL do site de dev', () => {
    expect(steps[0]?.command).toBe('pnpm --filter @audry/web build');
    expect(steps[0]?.env).toEqual({ VITE_SITE_URL: TARGETS.siteOrigin });
  });

  it('builda o site em modo dev com as duas URLs públicas e passa o csp-lint', () => {
    expect(steps[1]?.env).toEqual({
      PUBLIC_SITE_ENV: 'dev',
      PUBLIC_SITE_URL: TARGETS.siteOrigin,
      PUBLIC_APP_URL: TARGETS.appOrigin,
    });
    expect(steps[2]?.command).toBe('node scripts/csp-lint.mjs apps/site/dist');
  });
});

describe('deploySteps', () => {
  it('deploy real: wrangler deploy --env dev nos dois pacotes, sem dry-run', () => {
    const steps = deploySteps(null);

    expect(steps).toHaveLength(2);
    for (const step of steps) {
      expect(step.args.slice(1)).toEqual(['deploy', '--env', 'dev']);
    }
    expect(steps[0]?.cwd).toMatch(/apps[\\/]api$/);
    expect(steps[1]?.cwd).toMatch(/apps[\\/]site$/);
  });

  it('dry-run: acrescenta --dry-run --outdir com uma subpasta por Worker', () => {
    const steps = deploySteps('/tmp/saida');

    expect(steps[0]?.args.slice(4)).toEqual([
      '--dry-run',
      '--outdir',
      expect.stringMatching(/api$/),
    ]);
    expect(steps[1]?.args.slice(4)).toEqual([
      '--dry-run',
      '--outdir',
      expect.stringMatching(/site$/),
    ]);
  });
});
