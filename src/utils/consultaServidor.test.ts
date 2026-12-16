import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _retomarNoTeste, consultar } from './consultaServidor';

const CIFRA = '/cifras/a/b';
const depois = () => {};
const responder = (status: number, corpo: unknown = {}) =>
  vi.fn(async (..._args: [string, RequestInit]) => new Response(JSON.stringify(corpo), { status }));

beforeEach(_retomarNoTeste);
afterEach(() => vi.unstubAllGlobals());

describe('consultar', () => {
  it('sem chave não pergunta nada', async () => {
    const pedir = responder(200);
    vi.stubGlobal('fetch', pedir);
    expect(await consultar(CIFRA, undefined, depois)).toEqual({ tipo: 'semResposta' });
    expect(pedir).not.toHaveBeenCalled();
  });

  it('identifica o site e devolve o conteúdo', async () => {
    const pedir = responder(200, { title: 'B' });
    vi.stubGlobal('fetch', pedir);
    expect((await consultar(CIFRA, 'chave', depois)).tipo).toBe('achou');
    expect(pedir.mock.calls[0][1].headers).toMatchObject({ 'X-Viola-Site': 'chave' });
  });

  it('404 e artista sem músicas são inexistentes', async () => {
    vi.stubGlobal('fetch', responder(404));
    expect((await consultar(CIFRA, 'chave', depois)).tipo).toBe('inexistente');
    vi.stubGlobal('fetch', responder(200, []));
    expect((await consultar('/cifras/a', 'chave', depois)).tipo).toBe('inexistente');
  });

  it('falha nunca vira inexistente, e faz uma pausa antes de perguntar de novo', async () => {
    for (const status of [403, 429, 500, 502, 503]) {
      _retomarNoTeste();
      const pedir = responder(status);
      vi.stubGlobal('fetch', pedir);
      expect((await consultar(CIFRA, 'chave', depois)).tipo, String(status)).toBe('semResposta');
      await consultar(CIFRA, 'chave', depois);
      expect(pedir).toHaveBeenCalledTimes(1);
    }
  });
});
