import { beforeEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn();
const post = vi.fn();
vi.mock('./api', () => ({
  default: { get: (...args: unknown[]) => get(...args), post: (...args: unknown[]) => post(...args) },
  cabecalhoChavePublica: () => ({ 'X-API-Key': 'teste' }),
  getUserHash: () => '0'.repeat(32),
}));

const { avaliacaoLocal, avaliarMashup, lerAvaliacao } = await import('./mashupAvaliacao');

const A = 'belchior/sujeito-de-sorte';
const B = 'vanessa-rangel/palpite';

beforeEach(() => {
  const dados = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => { dados.set(k, v); },
  });
  get.mockReset();
  post.mockReset();
});

describe('avaliação de mashup', () => {
  it('guarda o voto no navegador mesmo quando a API falha', async () => {
    post.mockRejectedValue(new Error('404'));
    expect(await avaliarMashup(A, B, { casa: true, nota: 4 }, 0.914)).toMatchObject({ local: true, votos: 1 });
    expect(avaliacaoLocal(A, B)).toEqual({ casa: true, nota: 4 });
  });

  it('manda o voto no formato da rota, com a nota do motor', async () => {
    post.mockResolvedValue({ data: { votos: 3, casa: 1, media: null, minha: { casa: false } } });
    expect(await avaliarMashup(A, B, { casa: false }, 0.5)).toMatchObject({ votos: 3, casa: 1, local: false });
    expect(post.mock.calls[0][1]).toEqual({
      a: A, b: B, casa: false, nota_motor: 0.5, versao_motor: 'mashup-2', user_hash: '0'.repeat(32),
    });
  });

  it('o par é ordenado: trocar a base é outro mashup', async () => {
    post.mockResolvedValue({ data: {} });
    await avaliarMashup(A, B, { casa: true });
    expect(avaliacaoLocal(B, A)).toBeUndefined();
  });

  it('sem a rota, o resumo vem só deste navegador', async () => {
    get.mockRejectedValue(new Error('404'));
    post.mockRejectedValue(new Error('404'));
    await avaliarMashup(A, B, { casa: true, nota: 5 });
    expect(await lerAvaliacao(A, B)).toEqual({ votos: 1, casa: 1, media: 5, minha: { casa: true, nota: 5 }, local: true });
  });

  it('com a rota, vale a contagem coletiva', async () => {
    get.mockResolvedValue({ data: { votos: 12, casa: 10, media: 4.2 } });
    expect(await lerAvaliacao(A, B)).toMatchObject({ votos: 12, casa: 10, media: 4.2, local: false });
  });

  it('ignora nota fora de 1 a 5 guardada à mão', () => {
    localStorage.setItem('viola:mashup-avaliacoes', JSON.stringify({ [`${A}||${B}`]: { casa: true, nota: 9 } }));
    expect(avaliacaoLocal(A, B)).toEqual({ casa: true });
  });
});
