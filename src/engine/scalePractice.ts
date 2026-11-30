import { SCALE_FORMULAS } from './tunings';

export const PRACTICE_FRETS = 12;
export const PITCH_HOLD_MS = 150;
export const PITCH_TOLERANCE_CENTS = 40;

export type ScaleDirection = 'ascending' | 'descending' | 'random';

export function scaleIntervals(minor: boolean, pentatonic: boolean): readonly number[] {
  const index = (pentatonic ? 4 : 0) + Number(minor);
  return SCALE_FORMULAS[index].intervals;
}

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

export function practiceSequence(
  strings: readonly number[],
  tonic: number,
  intervals: readonly number[],
  direction: ScaleDirection,
): number[] {
  const lowest = Math.min(...strings);
  const root = lowest + pitchClass(tonic - lowest);
  const highest = Math.max(...strings) + PRACTICE_FRETS;
  // Em braços de alcance curto, use o registro disponível que contém todos os graus.
  const start = Math.min(root, highest - 11);
  const sequence = intervals.map(interval => start + pitchClass(tonic + interval - start))
    .sort((a, b) => a - b);
  if (direction === 'random') {
    for (let i = sequence.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sequence[i], sequence[j]] = [sequence[j], sequence[i]];
    }
    return sequence;
  }
  if (root + 12 <= highest) sequence.push(root + 12);
  return direction === 'descending' ? sequence.reverse() : sequence;
}

export function matchesPracticeNote(midi: number, target: number): boolean {
  const nearest = Math.round(midi);
  return pitchClass(nearest) === pitchClass(target) &&
    Math.abs(midi - nearest) * 100 <= PITCH_TOLERANCE_CENTS;
}
