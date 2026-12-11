/**
 * Campos permitidos no log (allowlist por tipo). Não existe campo para headers, corpo, cookie,
 * token ou valor de configuração: o compilador recusa logar o que não está aqui (T-01-03).
 */
export type LogFields = {
  readonly traceId?: string;
  readonly route?: string;
  readonly status?: number;
  readonly code?: string;
  readonly invalidKeys?: readonly string[];
  readonly durationMs?: number;
};

export type LogLevel = 'info' | 'warn' | 'error';

export interface Logger {
  info(event: string, fields: LogFields): void;
  warn(event: string, fields: LogFields): void;
  error(event: string, fields: LogFields): void;
}

/** Destino de uma linha já serializada (no Worker, o console vira o Workers Logs). */
export type LogLineWriter = (line: string) => void;

const writeToConsole: LogLineWriter = (line) => {
  console.log(line);
};

/**
 * Monta a linha JSON com nível, evento e só os campos da allowlist. Copia campo a campo (sem
 * spread) porque o TypeScript aceita objeto com propriedade a mais vindo de uma variável.
 */
export function formatLogLine(level: LogLevel, event: string, fields: LogFields): string {
  const { traceId, route, status, code, invalidKeys, durationMs } = fields;
  return JSON.stringify({ level, event, traceId, route, status, code, invalidKeys, durationMs });
}

/**
 * Logger JSON estruturado, uma linha por evento.
 * Exemplo: createJsonLogger().error('config_invalid', { traceId, invalidKeys: ['APP_ENV'] })
 */
export function createJsonLogger(write: LogLineWriter = writeToConsole): Logger {
  return {
    info: (event, fields) => write(formatLogLine('info', event, fields)),
    warn: (event, fields) => write(formatLogLine('warn', event, fields)),
    error: (event, fields) => write(formatLogLine('error', event, fields)),
  };
}
