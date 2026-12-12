// Alvos do ambiente hospedado de dev (plan 01-15), lidos do `env.dev` de apps/api/wrangler.jsonc.
// É a trava contra deploy para alvo errado (ameaça T-01-55): enquanto SUBDOMINIO, REF ou o id
// zerado do Hyperdrive estiverem no arquivo, `readDevTargets` lança erro ANTES de qualquer rede.
// Sem dependências: o JSONC do wrangler só tem comentários (nada de vírgula sobrando).

export const ZERO_HYPERDRIVE_ID = '0'.repeat(32);

const APP_ORIGIN_SHAPE = /^https:\/\/audry-dev\.[a-z0-9-]+\.workers\.dev$/;
const SUPABASE_URL_SHAPE = /^https:\/\/[a-z0-9]{16,40}\.supabase\.co$/;
const HYPERDRIVE_ID_SHAPE = /^[0-9a-f]{32}$/;

/** @typedef {{ appOrigin: string, siteOrigin: string, supabaseUrl: string, hyperdriveId: string, allowedOrigins: string }} DevTargets */

/** Avança `index` até o fim do comentário que começa nele; devolve o índice seguinte. */
function skipComment(text, index) {
  if (text.startsWith('//', index)) {
    const end = text.indexOf('\n', index);
    return end === -1 ? text.length : end;
  }
  const end = text.indexOf('*/', index + 2);
  if (end === -1) throw new Error(`comentário /* sem fechamento a partir do índice ${index}`);
  return end + 2;
}

/**
 * Remove comentários `//` e `/* *\/` fora de strings (as URLs com `//` ficam intactas).
 * Uso: JSON.parse(stripJsonComments('{ "a": "https://x" // nota\n}'))
 */
export function stripJsonComments(text) {
  let output = '';
  let index = 0;
  while (index < text.length) {
    const startsComment = text.startsWith('//', index) || text.startsWith('/*', index);
    if (startsComment) {
      index = skipComment(text, index);
      continue;
    }
    if (text[index] === '"') {
      const end = findStringEnd(text, index);
      output += text.slice(index, end);
      index = end;
      continue;
    }
    output += text[index];
    index += 1;
  }
  return output;
}

/** Índice logo depois da aspa que fecha a string iniciada em `start` (respeita `\"`). */
function findStringEnd(text, start) {
  let index = start + 1;
  while (index < text.length && text[index] !== '"') {
    index += text[index] === '\\' ? 2 : 1;
  }
  if (index >= text.length) throw new Error(`string sem aspa de fechamento no índice ${start}`);
  return index + 1;
}

/** Lê um JSONC do wrangler. Uso: parseJsonc(readFileSync('apps/api/wrangler.jsonc', 'utf8')) */
export function parseJsonc(text) {
  return JSON.parse(stripJsonComments(text));
}

/** O site de dev mora no mesmo subdomínio do app: audry-dev.X → audry-site-dev.X. */
export function deriveSiteOrigin(appOrigin) {
  return appOrigin.replace('://audry-dev.', '://audry-site-dev.');
}

/** Extrai os alvos do `env.dev` já parseado, sem validar. Lança se o `env.dev` não existir. */
export function extractDevTargets(apiConfig) {
  const devEnv = apiConfig?.env?.dev;
  if (devEnv === undefined)
    throw new Error('apps/api/wrangler.jsonc sem "env.dev"; esperado o ambiente de dev');
  const vars = devEnv.vars ?? {};
  const appOrigin = String(vars.APP_ORIGIN ?? '');
  return {
    appOrigin,
    siteOrigin: deriveSiteOrigin(appOrigin),
    supabaseUrl: String(vars.SUPABASE_URL ?? ''),
    allowedOrigins: String(vars.ALLOWED_ORIGINS ?? ''),
    hyperdriveId: String(devEnv.hyperdrive?.[0]?.id ?? ''),
  };
}

// Uma regra por alvo: como reconhecer o valor de exemplo e qual o formato de um valor real.
const TARGET_RULES = [
  {
    field: 'APP_ORIGIN',
    key: 'appOrigin',
    isExample: (value) => value.includes('SUBDOMINIO'),
    exampleLabel: 'ainda com SUBDOMINIO',
    shape: APP_ORIGIN_SHAPE,
    expected: 'https://audry-dev.<subdominio>.workers.dev',
  },
  {
    field: 'SUPABASE_URL',
    key: 'supabaseUrl',
    isExample: (value) => value.includes('://REF.'),
    exampleLabel: 'ainda com REF',
    shape: SUPABASE_URL_SHAPE,
    expected: 'https://<ref>.supabase.co',
  },
  {
    field: 'id do Hyperdrive',
    key: 'hyperdriveId',
    isExample: (value) => value === ZERO_HYPERDRIVE_ID,
    exampleLabel: 'ainda zerado',
    shape: HYPERDRIVE_ID_SHAPE,
    expected: '32 caracteres hexadecimais',
  },
];

/** Lista os alvos que ainda têm o valor de exemplo (o dono informa na tarefa 2 da plan 01-15). */
export function findExampleValues(targets) {
  return TARGET_RULES.filter((rule) => rule.isExample(targets[rule.key])).map(
    (rule) => `${rule.field} ${rule.exampleLabel}: "${targets[rule.key]}"`,
  );
}

/** Confere o formato dos alvos que já não são exemplo. Devolve uma mensagem por problema. */
export function findMalformedValues(targets) {
  const problems = TARGET_RULES.filter((rule) => {
    const value = targets[rule.key];
    return !rule.isExample(value) && !rule.shape.test(value);
  }).map((rule) => `${rule.field} mal formado: "${targets[rule.key]}"; esperado ${rule.expected}`);
  if (targets.allowedOrigins !== targets.appOrigin) {
    problems.push(
      `ALLOWED_ORIGINS "${targets.allowedOrigins}" diferente do APP_ORIGIN "${targets.appOrigin}"`,
    );
  }
  return problems;
}

/**
 * Lê e valida os alvos do `env.dev`. Sem `allowExamples`, recusa os valores de exemplo; com ele
 * (só no `--dry-run`, que não publica nada), aceita os exemplos mas ainda confere o resto.
 *
 * @example
 * const targets = readDevTargets(readFileSync('apps/api/wrangler.jsonc', 'utf8'));
 * // { appOrigin: 'https://audry-dev.sub.workers.dev', siteOrigin: 'https://audry-site-dev.sub.workers.dev', ... }
 */
export function readDevTargets(apiConfigText, { allowExamples = false } = {}) {
  const targets = extractDevTargets(parseJsonc(apiConfigText));
  const problems = [
    ...(allowExamples ? [] : findExampleValues(targets)),
    ...findMalformedValues(targets),
  ];
  if (problems.length > 0) {
    throw new Error(
      `env.dev de apps/api/wrangler.jsonc não está pronto:\n- ${problems.join('\n- ')}`,
    );
  }
  return targets;
}
