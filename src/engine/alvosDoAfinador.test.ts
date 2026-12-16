import { beforeEach, describe, expect, it } from 'vitest';
import { frequenciaAlvo, gravarReferencia, lerReferencia, maisPerto, notasDaOrdem, paraPadrao, REFERENCIA_PADRAO, segundaCorda } from './alvosDoAfinador';
import { frequencyToMidi } from './pitchDetect';
import { PRESET_INSTRUMENTS } from './tunings';

describe('alvos do afinador', () => {
  const guardado = new Map<string, string>();
  beforeEach(() => {
    guardado.clear();
    globalThis.localStorage = {
      getItem: (k: string) => guardado.get(k) ?? null,
      setItem: (k: string, v: string) => { guardado.set(k, v); },
    } as Storage;
  });

  it('a viola tem três ordens oitavadas e duas em uníssono', () => {
    const cebolao = [45, 50, 54, 57, 62];
    expect(cebolao.map((m, i) => notasDaOrdem('viola', i, m))).toEqual([[45, 57], [50, 62], [54, 66], [57], [62]]);
    expect(segundaCorda('viola', 4)).toBe(0);
    expect(segundaCorda('violao', 0)).toBeNull();
  });

  it('cada instrumento de ordens duplas descreve todas as suas cordas', () => {
    for (const id of ['viola', 'bandolim', 'guitarra-portuguesa', 'charango']) {
      const inst = PRESET_INSTRUMENTS.find(i => i.id === id)!;
      for (const afinacao of inst.tunings) afinacao.strings.forEach((_, i) => expect(segundaCorda(id, i)).not.toBeNull());
    }
  });

  it('descobre qual corda da ordem foi tocada', () => {
    expect(maisPerto([45, 57], 56.7)).toBe(57);
    expect(maisPerto([45, 57], 44.2)).toBe(45);
  });

  it('com o Lá em 432, um Lá de 432 Hz está afinado', () => {
    expect(frequenciaAlvo(69, 432)).toBeCloseTo(432);
    expect(frequencyToMidi(paraPadrao(432, 432))).toBeCloseTo(69);
  });

  it('o desvio da corda entra na frequência pedida', () => {
    expect(frequenciaAlvo(54, 440, -14)).toBeCloseTo(184.997 * 2 ** (-14 / 1200), 2);
  });

  it('guarda a referência e recusa valor estragado', () => {
    gravarReferencia({ la: 432, desvios: { 'viola:45,50': [0, -14] } });
    expect(lerReferencia()).toEqual({ la: 432, desvios: { 'viola:45,50': [0, -14] } });
    localStorage.setItem('viola_afinador_referencia', '{"la":9000,"desvios":{"x":["a",99]}}');
    expect(lerReferencia()).toEqual({ la: 466, desvios: { x: [0, 45] } });
    localStorage.setItem('viola_afinador_referencia', '{quebrado');
    expect(lerReferencia()).toEqual(REFERENCIA_PADRAO);
  });
});
