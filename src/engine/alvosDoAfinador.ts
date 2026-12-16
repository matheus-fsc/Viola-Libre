/*
 * O que cada corda do afinador deve soar: as ordens duplas de alguns instrumentos, o Lá de
 * referência e o desvio que a pessoa escolheu para uma corda. Tudo em nota MIDI fracionária.
 */
import { midiToFrequency } from './pitchDetect';

export const LA_PADRAO = 440;
export const LA_MIN = 415;
export const LA_MAX = 466;
/** Além disto a corda já soaria como a nota vizinha. */
export const DESVIO_MAX = 45;

/**
 * A segunda corda de cada ordem, em semitons sobre a primeira, da ordem mais grave para a mais
 * aguda: 12 é a oitava acima, 0 o uníssono. Instrumento fora da lista tem cordas simples.
 */
const ORDENS_DUPLAS: Record<string, readonly number[]> = {
  viola: [12, 12, 12, 0, 0],
  bandolim: [0, 0, 0, 0],
  'guitarra-portuguesa': [12, 12, 12, 0, 0, 0],
  charango: [0, 0, -12, 0, 0],
};

/** Semitons entre as duas cordas da ordem, ou null quando a corda é simples. */
export function segundaCorda(instrumento: string, indice: number): number | null {
  return ORDENS_DUPLAS[instrumento]?.[indice] ?? null;
}

/** As notas distintas que a ordem pede: uma, ou duas quando ela é oitavada. A primeira é a da afinação. */
export function notasDaOrdem(instrumento: string, indice: number, midi: number): number[] {
  const segunda = segundaCorda(instrumento, indice);
  return segunda ? [midi, midi + segunda] : [midi];
}

/** A nota da ordem mais perto do que está soando, para saber qual das duas cordas foi tocada. */
export function maisPerto(notas: readonly number[], soando: number): number {
  return notas.reduce((melhor, n) => (Math.abs(soando - n) < Math.abs(soando - melhor) ? n : melhor));
}

/** A frequência como se o Lá fosse 440: assim o resto do afinador não precisa saber da referência. */
export function paraPadrao(frequencia: number, la: number): number {
  return (frequencia * LA_PADRAO) / la;
}

/** Quantos Hz a nota deve ter com este Lá e este desvio. */
export function frequenciaAlvo(midi: number, la: number, desvioCents = 0): number {
  return (midiToFrequency(midi + desvioCents / 100) * la) / LA_PADRAO;
}

export interface Referencia {
  la: number;
  /** Desvio em cents de cada corda, por instrumento e afinação. */
  desvios: Record<string, number[]>;
}

export const REFERENCIA_PADRAO: Referencia = { la: LA_PADRAO, desvios: {} };
const CHAVE = 'viola_afinador_referencia';

export function chaveDaAfinacao(instrumento: string, cordas: readonly number[]): string {
  return `${instrumento}:${cordas.join(',')}`;
}

const entre = (valor: unknown, min: number, max: number, padrao: number) =>
  typeof valor === 'number' && Number.isFinite(valor) ? Math.min(max, Math.max(min, valor)) : padrao;

export function lerReferencia(): Referencia {
  try {
    const bruto: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (!bruto || typeof bruto !== 'object') return REFERENCIA_PADRAO;
    const { la, desvios } = bruto as { la?: unknown; desvios?: unknown };
    const limpos: Record<string, number[]> = {};
    for (const [chave, lista] of Object.entries(desvios && typeof desvios === 'object' ? desvios : {})) {
      if (Array.isArray(lista)) limpos[chave] = lista.map(v => entre(v, -DESVIO_MAX, DESVIO_MAX, 0));
    }
    return { la: entre(la, LA_MIN, LA_MAX, LA_PADRAO), desvios: limpos };
  } catch {
    return REFERENCIA_PADRAO;
  }
}

export function gravarReferencia(referencia: Referencia): void {
  try { localStorage.setItem(CHAVE, JSON.stringify(referencia)); } catch { /* vale só na sessão */ }
}
