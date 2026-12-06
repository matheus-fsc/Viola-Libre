import { describe, expect, it } from 'vitest';
import { prepararMusica, type MusicaPreparada } from './mashup';
import { montarTabelaDeRaridade, notaComRaridade, pesoDaTransicao, raridadeDoPar, transicoesDaSecao } from './grafoDoMashup';

const musica = (titulo: string, ...secoes: string[][]): MusicaPreparada =>
  prepararMusica({ titulo, secoes: secoes.map((acordes, ordem) => ({ label: `S${ordem}`, ordem, acordes })) })!;

describe('transicoesDaSecao', () => {
  it('fecha o ciclo: a volta do último acorde ao primeiro também é aresta', () => {
    expect(transicoesDaSecao(['0M', '2M', '5M'])).toEqual(['0M>2M', '2M>5M', '5M>0M']);
  });

  it('a progressão repetida conta uma vez só', () => {
    expect(transicoesDaSecao(['0M', '5M', '0M', '5M'])).toEqual(['0M>5M', '5M>0M']);
  });

  it('seção de um acorde não tem transição', () => {
    expect(transicoesDaSecao(['0M'])).toEqual([]);
  });
});

describe('raridade', () => {
  // Um acervo em que I–IV–V é batido e I–II–IV é raro.
  const batidas = Array.from({ length: 20 }, (_, i) => musica(`batida${i}`, ['C', 'F', 'G', 'C']));
  const sujeito = musica('Sujeito', ['E', 'F#7/E', 'A/E', 'E']);
  const palpite = musica('Palpite', ['E', 'F#/E', 'A2', 'E']);
  const tabela = montarTabelaDeRaridade([...batidas, sujeito, palpite]);

  it('a transição batida pesa pouco e a rara pesa muito', () => {
    expect(pesoDaTransicao(tabela, '0M>5M')).toBeLessThan(0.2);
    expect(pesoDaTransicao(tabela, '0M>2M')).toBeGreaterThan(1.9);
  });

  it('Sujeito e Palpite dividem uma passagem rara; duas batidas, não', () => {
    const rara = raridadeDoPar(sujeito, palpite, tabela);
    const comum = raridadeDoPar(batidas[0], batidas[1], tabela);
    expect(rara.emComum.map(e => e.aresta)).toEqual(expect.arrayContaining(['0M>2M', '2M>5M', '5M>0M']));
    expect(rara.raridade).toBeGreaterThan(0.6);
    expect(comum.raridade).toBeLessThan(0.1);
  });

  it('sem seção que case, não há transição em comum', () => {
    const menor = musica('Menor', ['Am', 'G', 'F', 'G']);
    expect(raridadeDoPar(sujeito, menor, tabela)).toEqual({ raridade: 0, emComum: [] });
  });

  it('muitas transições batidas não somam como uma rara', () => {
    // Duas músicas em I–IV–V dividem quatro transições comuns.
    const tres = Array.from({ length: 30 }, (_, i) => musica(`tres${i}`, ['C', 'F', 'G', 'F', 'C', 'G', 'C']));
    const acervo = montarTabelaDeRaridade([...tres, ...batidas, sujeito, palpite]);
    expect(raridadeDoPar(tres[0], tres[1], acervo).raridade).toBeLessThan(0.1);
    expect(raridadeDoPar(sujeito, palpite, acervo).raridade).toBeGreaterThan(0.6);
  });

  it('a nota do par batido cai, mas não zera', () => {
    expect(notaComRaridade(1, 0)).toBeCloseTo(0.4);
    expect(notaComRaridade(1, 1)).toBeCloseTo(1);
  });
});
