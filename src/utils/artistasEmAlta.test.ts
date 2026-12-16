import { describe, expect, it } from 'vitest';
import type { GlobalSearchResult } from '../services/api';
import { artistasEmAlta } from './artistasEmAlta';

const m = (artista: string, titulo: string): GlobalSearchResult => ({ id: 0, title: titulo, slug: titulo, artist_name: artista.toUpperCase(), artist_slug: artista });

describe('artistasEmAlta', () => {
  it('várias músicas bem colocadas passam um sucesso isolado', () => {
    const lista = [m('a', '1'), m('b', '2'), m('b', '3'), m('c', '4')];
    expect(artistasEmAlta([lista], 10).map(x => x.slug)).toEqual(['b', 'a', 'c']);
  });

  it('versões da mesma música contam uma vez', () => {
    const lista = [m('a', 'x'), m('b', 'Y'), m('b', 'y'), m('b', 'y')];
    expect(artistasEmAlta([lista], 10).map(x => x.slug)).toEqual(['a', 'b']);
  });

  it('soma as listas, respeita o limite e aceita lista vazia', () => {
    expect(artistasEmAlta([[m('a', '1')], [m('b', '2'), m('c', '3')], []], 1)).toEqual([{ slug: 'b', nome: 'B' }]);
    expect(artistasEmAlta([], 5)).toEqual([]);
  });
});
