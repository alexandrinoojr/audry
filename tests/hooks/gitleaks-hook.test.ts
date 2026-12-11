import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

// Prova o hook de pré-commit (FUND-03, T-01-06) num repositório git temporário. O "segredo" é
// gerado em tempo de execução: nenhum literal de credencial existe neste arquivo.
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOOK_PATH = join(REPO_ROOT, 'scripts', 'hooks', 'pre-commit');
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const tempDirs: string[] = [];

function randomChars(alphabet: string, length: number): string {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('');
}

/** Par de credenciais AWS falsas, no formato que a regra padrão do gitleaks reconhece. */
function buildFakeAwsCredentials(): string {
  const accessKeyId = `AKIA${randomChars(BASE32, 16)}`;
  const secretKey = randomChars(BASE64, 40);
  return `[default]\naws_access_key_id = ${accessKeyId}\naws_secret_access_key = ${secretKey}\n`;
}

/** sh do Git for Windows (a partir de `git --exec-path`) ou o sh do sistema. */
function resolveShell(): string {
  if (process.platform !== 'win32') return 'sh';
  const execPath = spawnSync('git', ['--exec-path'], { encoding: 'utf8' }).stdout.trim();
  return join(execPath, '..', '..', '..', 'bin', 'sh.exe');
}

function isGitleaksInstalled(): boolean {
  return spawnSync('gitleaks', ['version'], { encoding: 'utf8' }).status === 0;
}

function git(cwd: string, args: string[]): void {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} falhou: ${result.stderr}`);
}

/** Repositório temporário com um arquivo no stage e a config padrão do gitleaks. */
function createRepoWithStagedFile(fileName: string, content: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'audry-hook-'));
  tempDirs.push(dir);
  git(dir, ['init', '--quiet']);
  writeFileSync(join(dir, '.gitleaks.toml'), '[extend]\nuseDefault = true\n');
  writeFileSync(join(dir, fileName), content);
  git(dir, ['add', fileName]);
  return dir;
}

function runHook(cwd: string, env: NodeJS.ProcessEnv = process.env): SpawnSyncReturns<string> {
  return spawnSync(resolveShell(), [HOOK_PATH], { cwd, env, encoding: 'utf8' });
}

/** PATH só com o diretório do sh: o hook não acha o gitleaks e precisa falhar fechado. */
function envWithoutGitleaks(): NodeJS.ProcessEnv {
  const shellDir = process.platform === 'win32' ? dirname(resolveShell()) : '/usr/bin';
  const minimalPath = [shellDir, process.platform === 'win32' ? '' : '/bin'].filter(Boolean);
  // No Windows a chave é "Path"; remove qualquer grafia para não ficar com duas.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.toUpperCase() !== 'PATH'),
  );
  return { ...env, PATH: minimalPath.join(delimiter) };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const gitleaksInstalled = isGitleaksInstalled();

describe('hook de pré-commit do gitleaks', () => {
  if (!gitleaksInstalled && process.env.CI) {
    it('gitleaks é obrigatório na CI', () => {
      throw new Error('gitleaks não está no PATH da CI; esperado gitleaks 8.30.1 instalado.');
    });
  }
  if (!gitleaksInstalled && !process.env.CI) {
    console.warn(
      'AVISO: gitleaks ausente; testes do hook pulados. winget install Gitleaks.Gitleaks',
    );
  }

  it.skipIf(!gitleaksInstalled)('arquivo sem segredo passa pelo hook com código 0', () => {
    const repo = createRepoWithStagedFile('notas.txt', 'cardapio do dia: marmita fit\n');

    expect(runHook(repo).status).toBe(0);
  });

  it.skipIf(!gitleaksInstalled)('credencial AWS falsa no stage faz o hook sair com erro', () => {
    const repo = createRepoWithStagedFile('credentials', buildFakeAwsCredentials());
    const result = runHook(repo);

    expect(result.status).not.toBe(0);
    expect(result.status).not.toBe(127);
  });

  it('sem gitleaks no PATH o hook falha fechado com a instrução do winget', () => {
    const repo = createRepoWithStagedFile('notas.txt', 'sem segredo\n');
    const result = runHook(repo, envWithoutGitleaks());

    expect(result.status).toBe(1);
    expect(`${result.stdout}${result.stderr}`).toContain('winget install Gitleaks.Gitleaks');
  });
});
