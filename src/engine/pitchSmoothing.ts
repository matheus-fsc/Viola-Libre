import { frequencyToMidi, midiToFrequency } from './pitchDetect';

export interface SmoothedPitch {
  /** Nota MIDI que mais apareceu na janela. */
  note: number;
  /** Mediana do desvio, em cents, das leituras dessa nota. */
  cents: number;
  frequency: number;
  /** Fração das leituras com altura que caíram nessa nota (0 a 1). */
  confidence: number;
  /** Verdadeiro enquanto a leitura é mantida depois que o som parou. */
  held: boolean;
}

interface Options {
  /** Quanto tempo de leituras entra na conta. */
  windowMs?: number;
  /** Mínimo de leituras da nota vencedora para mostrar algo. */
  minSamples?: number;
  /** Parte mínima das leituras que a nota vencedora precisa ter. */
  minShare?: number;
  /** Quanto tempo a última leitura fica na tela depois que o som some. */
  holdMs?: number;
  /** Quanto tempo sem nenhuma altura conta como fim do som; falhas menores não cortam a nota. */
  silenceMs?: number;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Estabiliza a leitura do microfone como os afinadores de celular: guarda as leituras
 * recentes, escolhe a nota que mais apareceu (a moda) e usa a mediana do desvio dessa nota.
 * Um salto de oitava, um harmônico ou um ruído isolado perdem a votação e não mexem no
 * ponteiro; a mediana ignora as leituras extremas que a média deixaria passar.
 */
export function createPitchSmoother({
  windowMs = 450, minSamples = 3, minShare = 0.5, holdMs = 700, silenceMs = 200,
}: Options = {}) {
  let readings: { time: number; midi: number | null }[] = [];
  let last: SmoothedPitch | null = null;
  let lastAt = -Infinity;
  let voicedAt = -Infinity;

  return {
    push(frequency: number | null, time: number): SmoothedPitch | null {
      readings.push({ time, midi: frequency === null ? null : frequencyToMidi(frequency) });
      if (frequency !== null) voicedAt = time;
      readings = readings.filter(reading => time - reading.time <= windowMs);

      const voiced = readings.filter(reading => reading.midi !== null).map(reading => reading.midi as number);
      const votes = new Map<number, number[]>();
      for (const midi of voiced) {
        const note = Math.round(midi);
        votes.set(note, [...(votes.get(note) ?? []), (midi - note) * 100]);
      }
      let winner: number | null = null;
      for (const [note, deviations] of votes) {
        if (winner === null || deviations.length > votes.get(winner)!.length) winner = note;
      }

      // Tempo demais sem altura: o som acabou, mesmo com votos antigos na janela.
      const silent = time - voicedAt >= silenceMs;
      const deviations = winner === null ? [] : votes.get(winner)!;
      if (winner !== null && !silent && deviations.length >= minSamples && deviations.length / voiced.length >= minShare) {
        const cents = median(deviations);
        last = {
          note: winner, cents, frequency: midiToFrequency(winner + cents / 100),
          confidence: deviations.length / voiced.length, held: false,
        };
        lastAt = time;
        return last;
      }
      if (last && time - lastAt <= holdMs) return { ...last, held: true };
      last = null;
      return null;
    },
    reset() {
      readings = [];
      last = null;
      lastAt = -Infinity;
      voicedAt = -Infinity;
    },
  };
}
