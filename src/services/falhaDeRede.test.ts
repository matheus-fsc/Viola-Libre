import { describe, expect, it, vi } from 'vitest';
import { comRepeticao, ehTransitoria, naoExiste } from './falhaDeRede';

const http = (status: number, data?: unknown) => ({ response: { status, data } });

describe('falhaDeRede', () => {
  it('só o 404 quer dizer que a cifra não existe', () => {
    expect(naoExiste(http(404))).toBe(true);
    for (const erro of [http(429), http(500), http(503), new Error('Network Error'), undefined]) {
      expect(naoExiste(erro)).toBe(false);
    }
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
