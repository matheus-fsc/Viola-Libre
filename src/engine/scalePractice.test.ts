import { describe, expect, it } from 'vitest';
import {
  keyUsesFlats, matchesPracticeNote, pitchClass, PRACTICE_FRETS, practiceSequence, scaleIntervals,
} from './scalePractice';
import { PRESET_INSTRUMENTS } from './tunings';

describe('treino de escala', () => {
  it('gera uma oitava em ordem ascendente, descendente ou aleatória', () => {
    const strings = [40, 45, 50, 55, 59, 64];
    const intervals = scaleIntervals(true, true);
    const ascending = practiceSequence(strings, 9, intervals, 'ascending');
    expect(ascending).toEqual([45, 48, 50, 52, 55, 57]);
    expect(practiceSequence(strings, 9, intervals, 'descending')).toEqual([...ascending].reverse());
    expect(practiceSequence(strings, 9, intervals, 'random').sort((a, b) => a - b))
      .toEqual(ascending.slice(0, -1));
  });

  it.each(PRESET_INSTRUMENTS.map(inst => [inst.name, inst.tunings] as const))(
    'mantém todos os alvos até a casa 12 em %s',
    (_, tunings) => {
      for (const { strings } of tunings) {
        for (let tonic = 0; tonic < 12; tonic++) {
          const intervals = scaleIntervals(false, false);
          const targets = practiceSequence(strings, tonic, intervals, 'ascending');
          expect(new Set(targets.map(pitchClass))).toEqual(new Set(intervals.map(interval => pitchClass(tonic + interval))));
          expect(targets).toEqual([...targets].sort((a, b) => a - b));
          for (const target of targets) {
            expect(strings.some(open => target >= open && target <= open + PRACTICE_FRETS)).toBe(true);
          }
        }
      }
    },
  );

  it('aceita outras oitavas dentro da tolerância e rejeita outra classe ou nota desafinada', () => {
    expect(matchesPracticeNote(45.39, 57)).toBe(true);
    expect(matchesPracticeNote(69.59, 57)).toBe(false);
    expect(matchesPracticeNote(58, 57)).toBe(false);
  });
});

describe('keyUsesFlats', () => {
  it.each([
    [2, true, 'Dm', true], [5, false, 'F', true], [10, false, 'Bb', true], [7, true, 'Gm', true],
    [9, true, 'Am', false], [7, false, 'G', false], [1, false, 'C#', false], [1, false, 'Db', true], [6, true, 'F#m', false],
  ])('tônica %i, menor %s (%s) usa bemol: %s', (tonic, minor, name, expected) => {
    expect(keyUsesFlats(tonic, minor, name)).toBe(expected);
  });
});

