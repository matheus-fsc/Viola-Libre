import { describe, expect, it } from 'vitest';
import { agruparGeneros, generosParecidos } from './familiasDeGenero';

describe('agruparGeneros', () => {
  it('não perde nem repete gênero, e o desconhecido cai em outros', () => {
    const entrada = ['Samba', 'Pop', 'Gênero Inventado', 'Rock', 'MPB', 'Infantil'];
    const grupos = agruparGeneros(entrada);
    expect(grupos.flatMap(g => g.generos).sort()).toEqual([...entrada].sort());
    expect(grupos.at(-1)).toEqual({ familia: 'outros', generos: ['Infantil', 'Gênero Inventado'] });
  });

  it('não mostra família vazia', () => {
    expect(agruparGeneros(['Samba']).map(g => g.familia)).toEqual(['brasil']);
    expect(agruparGeneros([])).toEqual([]);
  });
});

describe('generosParecidos', () => {
  it('traz só os vizinhos que existem no acervo', () => {
    expect(generosParecidos('Samba', ['Samba', 'Pagode', 'Pop'])).toEqual(['Pagode']);
  });
  it('em outros ninguém é parecido com ninguém', () => {
    expect(generosParecidos('Infantil', ['Infantil', 'Clássico'])).toEqual([]);
  });
});
