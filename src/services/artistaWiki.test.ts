import { describe, expect, it } from 'vitest';
import { iniciaisDoArtista, lerArtistaWiki, lerFotoDaLista, miniaturaDaFoto } from './artistaWiki';

const completo = {
  qid: 'Q333856',
  resumo: 'Poeta e compositor brasileiro.',
  resumo_url: 'https://pt.wikipedia.org/wiki/Vinicius_de_Moraes',
  resumo_licenca: 'CC BY-SA 4.0',
  imagem_url: '/api/artistas/vinicius-de-moraes/wiki/foto',
  imagem_autor: 'Fulano',
  imagem_licenca: 'CC BY 4.0',
  imagem_licenca_url: 'https://creativecommons.org/licenses/by/4.0/',
  imagem_pagina_url: 'https://commons.wikimedia.org/wiki/File:X.jpg',
  nascimento_ou_formacao: '1913',
  origem: 'Rio de Janeiro',
  generos: ['Bossa nova'],
  integrantes: null,
  links: [{ rotulo: 'Site oficial', url: 'https://example.org' }],
};

describe('lerArtistaWiki', () => {
  it('lê o registro completo e resolve a foto contra a base da API', () => {
    const w = lerArtistaWiki(completo, 'https://api.exemplo');
    expect(w?.foto?.url).toBe('https://api.exemplo/api/artistas/vinicius-de-moraes/wiki/foto');
    expect(w?.resumo?.licenca).toBe('CC BY-SA 4.0');
    expect(w?.integrantes).toEqual([]);
    expect(w?.wikidataUrl).toBe('https://www.wikidata.org/wiki/Q333856');
  });

  it.each(['imagem_autor', 'imagem_licenca', 'imagem_pagina_url'])('descarta a foto sem %s', campo => {
    expect(lerArtistaWiki({ ...completo, [campo]: null })?.foto).toBeNull();
  });

  it('descarta foto servida por terceiro', () => {
    expect(lerArtistaWiki({ ...completo, imagem_url: 'https://upload.wikimedia.org/x.jpg' })?.foto).toBeNull();
  });

  it('descarta o resumo sem link ou sem licença', () => {
    expect(lerArtistaWiki({ ...completo, resumo_url: '' })?.resumo).toBeNull();
    expect(lerArtistaWiki({ ...completo, resumo_licenca: null })?.resumo).toBeNull();
  });

  it('não deixa passar link que não seja https', () => {
    const w = lerArtistaWiki({ ...completo, links: [{ rotulo: 'x', url: 'javascript:alert(1)' }] });
    expect(w?.links).toEqual([]);
  });

  it('um campo malformado não derruba os outros', () => {
    const w = lerArtistaWiki({ ...completo, generos: 'Bossa nova', links: 3 });
    expect(w?.generos).toEqual([]);
    expect(w?.resumo).not.toBeNull();
  });

  it('devolve null quando não sobra nada', () => {
    expect(lerArtistaWiki({ qid: 'Q1' })).toBeNull();
    expect(lerArtistaWiki('<html>')).toBeNull();
  });
});

describe('iniciaisDoArtista', () => {
  it.each([
    ['Vinicius de Moraes', 'VM'], ['João Bosco & Vinícius', 'JV'], ['Djavan', 'D'],
    ['Ângela Maria', 'ÂM'], ['!!!', '?'],
  ])('%s → %s', (nome, esperado) => expect(iniciaisDoArtista(nome)).toBe(esperado));
});

describe('lerFotoDaLista', () => {
  const foto = { imagem_url: '/api/artistas/x/wiki/foto', imagem_autor: 'Fulana', imagem_licenca: 'CC BY 4.0' };

  it('monta a URL na nossa API', () => {
    expect(lerFotoDaLista(foto, 'https://api.exemplo')?.url).toBe('https://api.exemplo/api/artistas/x/wiki/foto');
  });

  it('não mostra foto sem crédito nem hospedada fora', () => {
    expect(lerFotoDaLista({})).toBeNull();
    expect(lerFotoDaLista({ ...foto, imagem_autor: null })).toBeNull();
    expect(lerFotoDaLista({ ...foto, imagem_licenca: null })).toBeNull();
    expect(lerFotoDaLista({ ...foto, imagem_url: 'https://upload.wikimedia.org/x.jpg' })).toBeNull();
  });
});

describe('miniaturaDaFoto', () => {
  it('troca a foto grande pela de 128 px e não mexe na que já é pequena', () => {
    expect(miniaturaDaFoto('https://api.exemplo/api/artistas/x/wiki/foto')).toBe('https://api.exemplo/api/artistas/x/wiki/foto/128');
    expect(miniaturaDaFoto('https://api.exemplo/api/artistas/x/wiki/foto/128')).toBe('https://api.exemplo/api/artistas/x/wiki/foto/128');
  });
});
