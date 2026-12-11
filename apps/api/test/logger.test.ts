import { describe, expect, it } from 'vitest';
import { createJsonLogger, formatLogLine, type LogFields } from '../src/shared/logger';

describe('createJsonLogger', () => {
  it('escreve uma linha JSON por evento com nível e campos', () => {
    const lines: string[] = [];
    createJsonLogger((line) => lines.push(line)).error('config_invalid', {
      traceId: 't-1',
      invalidKeys: ['APP_ENV'],
    });

    expect(lines.map((line) => JSON.parse(line))).toEqual([
      { level: 'error', event: 'config_invalid', traceId: 't-1', invalidKeys: ['APP_ENV'] },
    ]);
  });

  it('info e warn usam o próprio nível', () => {
    const lines: string[] = [];
    const logger = createJsonLogger((line) => lines.push(line));
    logger.info('a', {});
    logger.warn('b', {});

    expect(lines.map((line) => JSON.parse(line).level)).toEqual(['info', 'warn']);
  });
});

describe('formatLogLine', () => {
  it('descarta campo fora da allowlist mesmo vindo de variável com tipo mais largo', () => {
    const withExtra = { traceId: 't', authorization: 'Bearer segredo' };
    const fields: LogFields = withExtra;

    expect(formatLogLine('info', 'e', fields)).not.toContain('segredo');
  });
});
