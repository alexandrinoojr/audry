// Contexto entregue a cada fluxo do smoke (scripts/smoke/flows/NOME.mjs).
// Um fluxo exporta `needsSupabase` (boolean) e `run(context)`, e usa só o que está aqui.

/** Lança erro com a mensagem quando a condição é falsa. Uso: assertSmoke(res.ok, 'esperado 200') */
export function assertSmoke(condition, message) {
  if (!condition) throw new Error(message);
}

/** Registra o resultado de uma checagem nomeada sem interromper as próximas. */
function createCheck(failures) {
  return async function check(name, fn) {
    try {
      await fn();
      console.log(`OK      ${name}`);
    } catch (error) {
      failures.push(name);
      console.log(`FALHOU  ${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
}

/** Guarda `nome=valor` de cada Set-Cookie; Max-Age=0 apaga o cookie do pote. */
function storeSetCookies(cookieJar, response) {
  for (const header of response.headers.getSetCookie()) {
    const [pair = '', ...attributes] = header.split(';');
    const separator = pair.indexOf('=');
    const name = pair.slice(0, separator).trim();
    const expired = attributes.some((attr) => /^\s*max-age=0\s*$/i.test(attr));
    if (expired) cookieJar.delete(name);
    else cookieJar.set(name, pair.slice(separator + 1).trim());
  }
}

/** fetch que envia e atualiza o pote de cookies, sem seguir redirecionamento. */
function createFetchWithCookies(baseUrl, cookieJar) {
  return async function fetchWithCookies(path, init = {}) {
    const headers = new Headers(init.headers);
    const cookie = [...cookieJar].map(([name, value]) => `${name}=${value}`).join('; ');
    if (cookie.length > 0) headers.set('cookie', cookie);
    const response = await fetch(new URL(path, baseUrl), { ...init, headers, redirect: 'manual' });
    storeSetCookies(cookieJar, response);
    return response;
  };
}

/**
 * Cria o contexto do smoke para uma URL base.
 * Uso: const context = createSmokeContext('http://127.0.0.1:8787'); await context.check('x', fn)
 */
export function createSmokeContext(baseUrl, extras = {}) {
  const failures = [];
  const cookieJar = new Map();
  return {
    baseUrl,
    failures,
    cookieJar,
    check: createCheck(failures),
    fetchWithCookies: createFetchWithCookies(baseUrl, cookieJar),
    ...extras,
  };
}
