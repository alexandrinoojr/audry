import type { LogFields, Logger } from '../../src/shared/logger';

export type RecordedLogEntry = {
  readonly level: 'info' | 'warn' | 'error';
  readonly event: string;
  readonly fields: LogFields;
};

/**
 * Logger falso que só guarda as linhas, para o teste conferir o que foi (e o que não foi) logado.
 * Exemplo: const logger = new RecordingLogger(); createApp({ configLoader, logger })
 */
export class RecordingLogger implements Logger {
  readonly entries: RecordedLogEntry[] = [];

  info(event: string, fields: LogFields): void {
    this.entries.push({ level: 'info', event, fields });
  }

  warn(event: string, fields: LogFields): void {
    this.entries.push({ level: 'warn', event, fields });
  }

  error(event: string, fields: LogFields): void {
    this.entries.push({ level: 'error', event, fields });
  }

  /** Tudo o que foi logado, serializado: útil para provar que nenhum valor secreto vazou. */
  serialized(): string {
    return JSON.stringify(this.entries);
  }
}
