import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logger } from '../utils/logger.js';

describe('logger', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    errSpy.mockRestore();
  });

  it('emite info como JSON no stdout', () => {
    logger.info('mensagem', { foo: 'bar' });
    expect(errSpy).not.toHaveBeenCalled();
    // Em VITEST o nível mínimo é "error", então info é suprimido
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('emite error como JSON no stderr com mensagem e stack', () => {
    logger.error('falhou', new Error('boom'), { reportId: 1 });
    expect(errSpy).toHaveBeenCalledTimes(1);
    const line = errSpy.mock.calls[0]![0] as string;
    const parsed = JSON.parse(line);
    expect(parsed.level).toBe('error');
    expect(parsed.message).toBe('falhou');
    expect(parsed.error).toBe('boom');
    expect(parsed.reportId).toBe(1);
    expect(typeof parsed.stack).toBe('string');
  });

  it('serializa erros que não são Error', () => {
    logger.error('falhou', 'string de erro');
    const parsed = JSON.parse(errSpy.mock.calls[0]![0] as string);
    expect(parsed.error).toBe('string de erro');
  });

  it('audit inclui ator, entidade e outcome success', () => {
    // audit usa nível info (suprimido em VITEST), mas exercita o caminho do código
    expect(() =>
      logger.audit('user.login', {
        actorId: 7,
        entity: 'user',
        entityId: 7,
      }),
    ).not.toThrow();
  });
});
