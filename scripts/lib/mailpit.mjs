// Leitura do e-mail de login no Mailpit do Supabase local (porta 54324, [local_smtp] do config.toml).
// Só para o smoke e testes locais: nunca aponte para um servidor de e-mail real.
// API: GET /api/v1/search?query=... (lista, mais novo primeiro) e GET /api/v1/message/{ID}.

const MAILPIT_URL = 'http://127.0.0.1:54324';
const POLL_INTERVAL_MS = 500;
const DEFAULT_TIMEOUT_MS = 15_000;
// O relógio do contêiner do Mailpit pode diferir um pouco do da máquina.
const CLOCK_SKEW_MS = 5_000;

/**
 * Código de 6 dígitos do texto do e-mail (template "Ou digite o código: *123456*"), ou null.
 * Uso: extractEmailCode(message.Text) === '123456'
 */
export function extractEmailCode(text) {
  return text.match(/c[oó]digo\D{0,40}(\d{6})(?!\d)/i)?.[1] ?? null;
}

/**
 * `token_hash` do link /entrar/confirmar do mesmo e-mail, ou null.
 * Uso: extractTokenHash(message.Text) === 'pkce_abc...'
 */
export function extractTokenHash(text) {
  return text.match(/[?&]token_hash=([A-Za-z0-9_-]+)/)?.[1] ?? null;
}

/** Mensagens cujo `Created` não é anterior a `since` (com folga para o relógio do contêiner). */
export function selectMessagesSince(messages, since) {
  const threshold = since.getTime() - CLOCK_SKEW_MS;
  return messages.filter((message) => Date.parse(message.Created) >= threshold);
}

async function fetchMailpitJson(path) {
  const response = await fetch(`${MAILPIT_URL}${path}`);
  if (!response.ok) throw new Error(`Mailpit ${path} respondeu ${response.status}, esperado 200`);
  return response.json();
}

async function findNewestMessageId(email, since) {
  const query = encodeURIComponent(`to:"${email}"`);
  const search = await fetchMailpitJson(`/api/v1/search?query=${query}`);
  return selectMessagesSince(search.messages ?? [], since)[0]?.ID ?? null;
}

async function waitForMessageText(email, { since, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const id = await findNewestMessageId(email, since);
    if (id !== null) return (await fetchMailpitJson(`/api/v1/message/${id}`)).Text ?? '';
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error(`nenhum e-mail para o endereço do smoke em ${timeoutMs} ms no Mailpit`);
}

/**
 * Espera o e-mail de login mais novo do endereço (enviado a partir de `since`) e devolve o código.
 * Uso: const code = await waitForEmailCode(email, { since: new Date() });
 */
export async function waitForEmailCode(email, options) {
  const code = extractEmailCode(await waitForMessageText(email, options));
  if (code === null) throw new Error('e-mail de login sem código de 6 dígitos');
  return code;
}

/**
 * Igual a waitForEmailCode, mas devolve o `token_hash` do link do mesmo e-mail.
 * Uso: const tokenHash = await waitForTokenHash(email, { since });
 */
export async function waitForTokenHash(email, options) {
  const tokenHash = extractTokenHash(await waitForMessageText(email, options));
  if (tokenHash === null) throw new Error('e-mail de login sem token_hash no link');
  return tokenHash;
}
