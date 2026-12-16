import { frequencyToMidi } from './pitchDetect';
import type { SmoothedPitch } from './pitchSmoothing';

/** Uma leitura do microfone: o que chegou (`bruta`) e o que o afinador concluiu (`nota`, `cents`). */
export interface Amostra {
  tempo: number;
  /** Nota MIDI fracionária da leitura crua, ou null quando não houve altura. */
  bruta: number | null;
  nota: number | null;
  cents: number;
}

export interface NotaEscutada {
  id: number;
  nota: number;
  inicio: number;
  fim: number;
  /** Desvio médio em cents enquanto a nota soou. */
  cents: number;
  leituras: number;
}

/** Quanto do passado fica guardado para rever. */
export const HISTORICO_MS = 60_000;
/** A mesma nota volta a ser a mesma entrada se o silêncio foi menor que isto. */
const EMENDA_MS = 600;
/** Menos leituras que isto (200 ms) é esbarrão, não nota tocada. */
const MIN_LEITURAS = 5;
const MAX_NOTAS = 30;

/** Guarda o que o afinador ouviu: as leituras do último minuto e a lista de notas tocadas. */
export function criarHistorico() {
  let amostras: Amostra[] = [];
  let notas: NotaEscutada[] = [];
  let atual: NotaEscutada | null = null;
  let proximoId = 1;

  return {
    /** Devolve true quando a lista de notas mudou. */
    anotar(frequencia: number | null, suave: SmoothedPitch | null, tempo: number): boolean {
      // Leitura mantida depois do som é enfeite do mostrador: no histórico entra como silêncio.
      const valida = suave && !suave.held ? suave : null;
      amostras.push({
        tempo,
        bruta: frequencia === null ? null : frequencyToMidi(frequencia),
        nota: valida?.note ?? null,
        cents: valida?.cents ?? 0,
      });
      const corte = amostras.findIndex(a => tempo - a.tempo <= HISTORICO_MS);
      if (corte > 0) amostras = amostras.slice(corte);
      if (!valida) return false;

      if (atual && atual.nota === valida.note && tempo - atual.fim <= EMENDA_MS) {
        const leituras: number = atual.leituras + 1;
        atual = { ...atual, fim: tempo, leituras, cents: atual.cents + (valida.cents - atual.cents) / leituras };
      } else {
        atual = { id: proximoId++, nota: valida.note, inicio: tempo, fim: tempo, cents: valida.cents, leituras: 1 };
      }
      if (atual.leituras < MIN_LEITURAS) return false;
      const { id } = atual;
      notas = [...notas.filter(n => n.id !== id), atual].slice(-MAX_NOTAS);
      return true;
    },
    amostras: () => amostras,
    notas: () => notas,
    limpar() {
      amostras = [];
      notas = [];
      atual = null;
    },
  };
}

export type Historico = ReturnType<typeof criarHistorico>;
