import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// FUND-02 (D-10) e ameaças T-01-14/T-01-15: a CI é a última barreira contra regressão, então a
// forma dela também é testada. O YAML é lido como texto (sem dependência nova de parser).
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WORKFLOW_PATH = join(REPO_ROOT, '.github', 'workflows', 'ci.yml');
const REQUIRED_JOBS = ['lint', 'typecheck', 'test', 'secrets', 'database', 'site'];
// A versão e o SHA-256 ficam uma vez no `env:` do topo; os jobs montam o nome do arquivo com
// GITLEAKS_VERSION e este sufixo.
const GITLEAKS_ARCHIVE_SUFFIX = '_linux_x64.tar.gz';
// Ação de terceiro fixada pelo SHA de 40 hex do commit, com a tag legível no comentário.
const PINNED_USES = /^\s*(?:-\s+)?uses:\s+[\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/;
const JOB_HEADER = /^ {2}([\w-]+):\s*$/;

function readWorkflow(): string {
  if (!existsSync(WORKFLOW_PATH)) throw new Error(`workflow ausente: ${WORKFLOW_PATH}`);
  return readFileSync(WORKFLOW_PATH, 'utf8').replaceAll('\r\n', '\n');
}

/** Linhas de um bloco de nível 0 (`on:`, `permissions:`), sem a linha do próprio cabeçalho. */
function topLevelBlock(workflow: string, key: string): string[] {
  const lines = workflow.split('\n');
  const start = lines.indexOf(`${key}:`);
  if (start === -1) throw new Error(`chave de topo "${key}:" ausente no workflow`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^\S/.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).filter((line) => line.trim() !== '');
}

/** Texto de cada job, indexado pelo nome, a partir do bloco `jobs:`. */
function splitJobs(workflow: string): Map<string, string> {
  const jobs = new Map<string, string>();
  let current: string | null = null;
  for (const line of topLevelBlock(workflow, 'jobs')) {
    const header = JOB_HEADER.exec(line);
    if (header?.[1]) current = header[1];
    if (current !== null) jobs.set(current, `${jobs.get(current) ?? ''}${line}\n`);
  }
  return jobs;
}

function jobText(name: string): string {
  const text = splitJobs(readWorkflow()).get(name);
  if (text === undefined) throw new Error(`job "${name}" ausente; esperado em jobs:`);
  return text;
}

function usesLines(workflow: string): string[] {
  return workflow.split('\n').filter((line) => /^\s*(?:-\s+)?uses:/.test(line));
}

/** Prova a ordem de dois comandos dentro de um job (ex.: conferir o SHA antes de rodar). */
function expectInOrder(text: string, first: string, second: string): void {
  const firstIndex = text.indexOf(first);
  expect(firstIndex, `"${first}" ausente`).toBeGreaterThan(-1);
  expect(text.indexOf(second, firstIndex), `"${second}" depois de "${first}"`).toBeGreaterThan(-1);
}

describe('CI do GitHub Actions (FUND-02)', () => {
  it('dispara em push e pull_request para development e main', () => {
    const trigger = topLevelBlock(readWorkflow(), 'on').join('\n');
    for (const event of ['push', 'pull_request']) {
      const pattern = new RegExp(`${event}:\\n\\s+branches: \\[development, main\\]`);
      expect(trigger, event).toMatch(pattern);
    }
  });

  it('o token do workflow só lê o conteúdo do repositório', () => {
    expect(topLevelBlock(readWorkflow(), 'permissions')).toEqual(['  contents: read']);
  });

  it('cancela a execução anterior da mesma ref', () => {
    expect(topLevelBlock(readWorkflow(), 'concurrency')).toContain('  cancel-in-progress: true');
  });

  it.each(REQUIRED_JOBS)('tem o job %s com timeout-minutes', (name) => {
    expect(jobText(name)).toMatch(/^ {4}timeout-minutes: \d+$/m);
  });

  it('fixa toda linha uses: pelo SHA de 40 caracteres com a tag no comentário', () => {
    const lines = usesLines(readWorkflow());
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((line) => !PINNED_USES.test(line))).toEqual([]);
  });

  it('todo checkout desliga persist-credentials', () => {
    const workflow = readWorkflow();
    const checkouts = workflow.match(/uses: actions\/checkout@/g) ?? [];
    const disabled = workflow.match(/persist-credentials: false/g) ?? [];
    expect(disabled.length).toBe(checkouts.length);
  });

  it('não usa segredos nem o gatilho de PR com o token do repositório de destino', () => {
    const workflow = readWorkflow();
    expect(workflow).not.toContain('pull_request_target');
    expect(workflow).not.toMatch(/secrets\./);
  });

  it('fixa o gitleaks 8.30.1 e o SHA-256 do binário linux_x64 no env do workflow', () => {
    const env = topLevelBlock(readWorkflow(), 'env');
    expect(env).toContain('  GITLEAKS_VERSION: 8.30.1');
    expect(env.some((line) => /^ {2}GITLEAKS_SHA256: [0-9a-f]{64}$/.test(line))).toBe(true);
  });

  it('o job secrets confere o SHA-256 do gitleaks 8.30.1 antes de rodar', () => {
    const secrets = jobText('secrets');
    expect(secrets).toContain('fetch-depth: 0');
    expectInOrder(secrets, 'GITLEAKS_VERSION', GITLEAKS_ARCHIVE_SUFFIX);
    expectInOrder(secrets, GITLEAKS_ARCHIVE_SUFFIX, 'sha256sum -c');
    expectInOrder(secrets, 'sha256sum -c', 'gitleaks git --redact -v --config .gitleaks.toml');
  });

  it('o job test põe o gitleaks conferido no PATH antes do pnpm test (teste do hook)', () => {
    const test = jobText('test');
    expectInOrder(test, 'sha256sum -c', 'GITHUB_PATH');
    expectInOrder(test, 'GITHUB_PATH', 'pnpm test');
  });

  it('o job database sobe o Supabase local e roda o teste de isolamento', () => {
    expectInOrder(jobText('database'), 'pnpm db:start', 'pnpm test:db');
  });

  it('o job site gera o build, confere a CSP, o dist e o Lighthouse', () => {
    const site = jobText('site');
    expectInOrder(
      site,
      'pnpm --filter @audry/site build',
      'node scripts/csp-lint.mjs apps/site/dist',
    );
    expect(site).toContain('pnpm --filter @audry/site test:dist');
    expect(site).toContain('pnpm --filter @audry/site lhci');
  });

  it.each([
    ['lint', 'pnpm lint'],
    ['lint', 'pnpm check:deps'],
    ['typecheck', 'pnpm typecheck'],
  ])('o job %s roda %s', (name, command) => {
    expect(jobText(name)).toContain(command);
  });
});
