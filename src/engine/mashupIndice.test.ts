import { describe, expect, it } from 'vitest';
import { mesmaMusica, montarIndice, nomeDoGrau, passagemDasArestas, type MusicaDoAcervo } from './mashupIndice';

const musica = (cifra: string, titulo: string, ...secoes: string[][]): MusicaDoAcervo => ({
  cifra,
  titulo,
  artista: cifra.split('/')[0],
  secoes: secoes.map((acordes, ordem) => ({ label: `S${ordem}`, ordem, acordes })),
});

describe('nomeDoGrau', () => {
  it('escreve o grau em romano, minúsculo quando a tríade é menor', () => {
    expect(['0M', '2M', '5M', '9m', '10M', '8M'].map(nomeDoGrau)).toEqual(['I', 'II', 'IV', 'vi', 'bVII', 'bVI']);
  });
});

describe('passagemDasArestas', () => {
  it('começa onde nenhuma aresta chega e segue o encadeamento', () => {
    expect(passagemDasArestas(['2M>5M', '0M>2M'])).toEqual([['0M', '2M', '5M']]);
    expect(passagemDasArestas(['2M>5M', '9m>2M'])).toEqual([['9m', '2M', '5M']]);
  });

  it('ciclo fechado começa na tônica', () => {
    expect(passagemDasArestas(['2M>5M', '0M>2M', '5M>0M'])).toEqual([['0M', '2M', '5M', '0M']]);
  });

  it('arestas que não se encadeiam viram trechos separados', () => {
    expect(passagemDasArestas(['2m>7M', '10M>5M'])).toEqual([['2m', '7M'], ['10M', '5M']]);
  });
});

describe('mesmaMusica', () => {
  it('reconhece versões pelo título', () => {
    expect(mesmaMusica(musica('a/x', 'A Bailarina'), musica('b/y', 'A Bailarina (part. Marciano)'))).toBe(true);
    expect(mesmaMusica(musica('a/x', 'Palpite'), musica('b/y', 'Sujeito de Sorte'))).toBe(false);
  });

  it('reconhece pelo vídeo', () => {
    expect(mesmaMusica({ ...musica('a/x', 'Um'), video: 'v1' }, { ...musica('b/y', 'Dois'), video: 'v1' })).toBe(true);
  });
});

describe('montarIndice', () => {
  // Um acervo em que I–IV–V é batido e I–II–IV é raro.
  const batidas = Array.from({ length: 20 }, (_, i) => musica(`batida/${i}`, `Batida ${i}`, ['C', 'F', 'G', 'C']));
  const acervo = [
    ...batidas,
    musica('belchior/sujeito-de-sorte', 'Sujeito de Sorte', ['E', 'F#7/E', 'A/E', 'E']),
    musica('vanessa-rangel/palpite', 'Palpite', ['E', 'F#/E', 'A2', 'E']),
    musica('outra/palpite', 'Palpite (ao vivo)', ['E', 'F#/E', 'A2', 'E']),
  ];
  const indice = montarIndice(acervo, new Date('2026-12-06T00:00:00Z'));
  const nome = (i: number) => indice.musicas[i][0];

  it('acha Sujeito e Palpite na família I → II → IV', () => {
    const par = indice.pares.find(p => [nome(p[0]), nome(p[1])].sort().join() === 'belchior/sujeito-de-sorte,vanessa-rangel/palpite');
    expect(par).toBeDefined();
    expect(indice.familias[par![5]].graus).toEqual(['I II IV']);
  });

  it('pares que só dividem passagem batida ficam de fora', () => {
    expect(indice.pares.some(p => nome(p[0]).startsWith('batida/') && nome(p[1]).startsWith('batida/'))).toBe(false);
  });

  it('duas versões da mesma música não viram mashup', () => {
    expect(indice.pares.some(p => [nome(p[0]), nome(p[1])].sort().join() === 'outra/palpite,vanessa-rangel/palpite')).toBe(false);
  });

  it('os pares vêm do melhor para o pior', () => {
    const notas = indice.pares.map(p => p[2]);
    expect([...notas].sort((x, y) => y - x)).toEqual(notas);
  });
});
