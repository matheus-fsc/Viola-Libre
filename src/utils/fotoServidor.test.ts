import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _retomarFotoNoTeste, consultarFoto, fotoDaWiki } from './fotoServidor';

const WIKI = {
  imagem_url: '/api/artistas/chico-buarque/wiki/foto',
  imagem_autor: 'Palácio do Planalto',
  imagem_licenca: 'CC BY 2.0',
  atualizado_em: '2026-12-15T20:17:59+00:00',
};
const FOTO = {
  url: 'https://api.violalibre.com.br/api/artistas/chico-buarque/wiki/cartao.jpg?v=1-2026-12-15',
  descricao: 'Foto do artista (Chico Buarque). Autoria: Palácio do Planalto. Licença: CC BY 2.0.',
};
const depois = () => {};
const responder = (status: number, corpo: unknown = {}) =>
  vi.fn(async (..._args: [string, RequestInit]) => new Response(JSON.stringify(corpo), { status }));
const pedirFoto = (caminho: string, chave: string | undefined = 'chave') =>
  consultarFoto(caminho, 'Chico Buarque', chave, depois);

beforeEach(_retomarFotoNoTeste);
afterEach(() => vi.unstubAllGlobals());

describe('foto da prévia do link', () => {
  it('a cifra e a página do artista usam a foto dele, com crédito', async () => {
    const pedir = responder(200, WIKI);
    vi.stubGlobal('fetch', pedir);
    expect(await pedirFoto('/cifras/chico-buarque/aquela-mulher'))
      .toEqual({ ...FOTO, url: FOTO.url.replace('cartao.jpg', 'cartao/aquela-mulher.jpg') });
    expect(await pedirFoto('/cifras/chico-buarque')).toEqual(FOTO);
    expect(pedir.mock.calls[0][0]).toBe('https://api.violalibre.com.br/api/artistas/chico-buarque/wiki');
    expect(pedir.mock.calls[0][1].headers).toMatchObject({ 'X-Viola-Site': 'chave' });
  });

  it('sem foto, sem autor ou sem licença fica a imagem do site', () => {
    expect(fotoDaWiki('A', { ...WIKI, imagem_url: null })).toBeNull();
    expect(fotoDaWiki('A', { ...WIKI, imagem_autor: '' })).toBeNull();
    expect(fotoDaWiki('A', { ...WIKI, imagem_licenca: undefined })).toBeNull();
    expect(fotoDaWiki('A', { ...WIKI, imagem_url: 'https://outro.site/foto.jpg' })).toBeNull();
    expect(fotoDaWiki('A', null)).toBeNull();
  });

  it('o afinador tem imagem própria, sem perguntar à API', async () => {
    const pedir = responder(200, WIKI);
    vi.stubGlobal('fetch', pedir);
    expect((await pedirFoto('/afinador', undefined))?.url).toBe('https://violalibre.com.br/og-afinador.jpg?v=1');
    expect(pedir).not.toHaveBeenCalled();
  });

  it('não pergunta sem chave nem nas telas que não são de artista', async () => {
    const pedir = responder(200, WIKI);
    vi.stubGlobal('fetch', pedir);
    expect(await consultarFoto('/cifras/chico-buarque', 'Chico Buarque', undefined, depois)).toBeNull();
    for (const caminho of ['/termos', '/cifras', '/cifras/gerar', '/cifras/mashup/todos']) {
      expect(await pedirFoto(caminho), caminho).toBeNull();
    }
    expect(pedir).not.toHaveBeenCalled();
  });

  it('artista sem wiki não pausa os outros; falha da API pausa', async () => {
    const semWiki = responder(404);
    vi.stubGlobal('fetch', semWiki);
    await pedirFoto('/cifras/a/b');
    await pedirFoto('/cifras/c/d');
    expect(semWiki).toHaveBeenCalledTimes(2);
    const fora = responder(503);
    vi.stubGlobal('fetch', fora);
    expect(await pedirFoto('/cifras/a/b')).toBeNull();
    await pedirFoto('/cifras/c/d');
    expect(fora).toHaveBeenCalledTimes(1);
  });
});
