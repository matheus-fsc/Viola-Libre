import { describe, expect, it, vi } from 'vitest';
import { comRepeticao, ehTransitoria, tipoDeFalha } from './falhaDeRede';

const http = (status: number, data?: unknown) => ({ response: { status, data } });

describe('falhaDeRede', () => {
  it('só o 404 quer dizer que a cifra não existe', () => {
    expect(tipoDeFalha(http(404))).toBe('inexistente');
    expect(tipoDeFalha(http(429))).toBe('limite');
    expect(tipoDeFalha(http(500))).toBe('servidor');
    expect(tipoDeFalha(http(503))).toBe('servidor');
    expect(tipoDeFalha(new Error('Network Error'))).toBe('semResposta');
    expect(tipoDeFalha(undefined)).toBe('semResposta');
  });

  it('sem internet tem aviso próprio, e não culpa o servidor', () => {
    vi.stubGlobal('navigator', { onLine: false });
    expect(tipoDeFalha(new Error('Network Error'))).toBe('semInternet');
    vi.unstubAllGlobals();
  });

  it('não refaz o pedido que nós mesmos abortamos', async () => {
    const abortado = vi.fn().mockRejectedValue(Object.assign(new Error(), { name: 'CanceledError', code: 'ERR_CANCELED' }));
    await expect(comRepeticao(abortado, [0, 0])).rejects.toThrow();
    expect(abortado).toHaveBeenCalledTimes(1);
  });

  it('cada tentativa recebe o próprio limite de tempo', async () => {
    const pedir = vi.fn().mockRejectedValue(new Error('timeout'));
    await expect(comRepeticao(pedir, [0, 0], [8, 12, 20])).rejects.toThrow();
    expect(pedir.mock.calls.map(c => c[0])).toEqual([8, 12, 20]);
  });

  it('repete limitador, 5xx e rede, mas não 404 nem manutenção', () => {
    expect(ehTransitoria(http(429))).toBe(true);
    expect(ehTransitoria(http(502))).toBe(true);
    expect(ehTransitoria(new Error('Network Error'))).toBe(true);
    expect(ehTransitoria(http(404))).toBe(false);
    expect(ehTransitoria(http(503, { status: 'maintenance' }))).toBe(false);
  });

  it('entrega a resposta que veio depois de uma falha', async () => {
    const pedir = vi.fn().mockRejectedValueOnce(http(429)).mockResolvedValue('cifra');
    await expect(comRepeticao(pedir, [0, 0])).resolves.toBe('cifra');
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  it('desiste no limite e não insiste em 404', async () => {
    const caiu = vi.fn().mockRejectedValue(http(500));
    await expect(comRepeticao(caiu, [0, 0])).rejects.toEqual(http(500));
    expect(caiu).toHaveBeenCalledTimes(3);
    const sumiu = vi.fn().mockRejectedValue(http(404));
    await expect(comRepeticao(sumiu, [0, 0])).rejects.toEqual(http(404));
    expect(sumiu).toHaveBeenCalledTimes(1);
  });
});
