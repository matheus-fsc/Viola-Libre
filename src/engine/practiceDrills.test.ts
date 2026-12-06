import { describe, expect, it } from 'vitest';
import {
  drillStars, EMPTY_SCORE, melodyKeyShift, melodyPhrases, POSITION_SPAN, scalePositions, similarPhrase,
  scoreHit, scoreMiss, scoreSkip,
} from './practiceDrills';
import { pitchClass, scaleIntervals } from './scalePractice';
import { PRESET_INSTRUMENTS } from './tunings';
import type { TimingMelody } from '../services/timingApi';

const viola = PRESET_INSTRUMENTS.find(i => i.id === 'viola')!.tunings[0];
const violao = PRESET_INSTRUMENTS.find(i => i.id === 'violao')!.tunings[0];
const dMinor = new Set(scaleIntervals(true, false).map(i => pitchClass(2 + i)));

describe('scalePositions', () => {
  it.each([['viola', viola], ['violão', violao]])('divide o braço do(a) %s em blocos de cinco casas com a escala', (_, tuning) => {
    const positions = scalePositions(tuning.strings, 2, scaleIntervals(true, false));
    expect(positions.length).toBeGreaterThanOrEqual(3);
    expect(positions[0].from).toBe(0);
    for (const position of positions) {
      expect(position.to - position.from).toBe(POSITION_SPAN);
      expect(position.to).toBeLessThanOrEqual(12);
      expect(position.notes.every(note => dMinor.has(pitchClass(note)))).toBe(true);
      expect(position.notes).toEqual([...position.notes].sort((a, b) => a - b));
      // Cada nota precisa existir dentro do bloco em alguma corda.
      expect(position.notes.every(note => tuning.strings.some(open => note - open >= position.from && note - open <= position.to))).toBe(true);
    }
    const starts = positions.map(position => position.from);
    expect(new Set(starts).size).toBe(starts.length);
  });
});

const note = (start: number, midi: number, lineIndex?: number, conf = 0.9) =>
  ({ start, end: start + 0.4, midi, cents: 0, conf, lineIndex });

describe('melodyPhrases', () => {
  // Melodia gravada meio tom acima do tom da cifra (Ré menor): D# F F# G# A# ...
  const shifted = (midi: number) => midi + 1;
  const hook = [62, 64, 65, 67, 65].map(shifted);
  const melody: TimingMelody = {
    version: 1,
    vocal: [
      ...hook.map((m, i) => note(10 + i * 0.5, m, 0)),
      ...[69, 67, 65, 64, 62, 62].map((m, i) => note(20 + i * 0.5, shifted(m), 1)),
      ...hook.map((m, i) => note(40 + i * 0.5, m, 2)),
      ...[62, 64].map((m, i) => note(50 + i * 0.5, shifted(m), 3)),
      note(60, shifted(70), 4, 0.2), note(60.5, shifted(72), 4, 0.2), note(61, shifted(74), 4, 0.2),
    ],
    instrumental: [{ label: ' Solo ', start: 80, end: 90, notes: [74, 72, 69, 67].map((m, i) => ({ start: 80 + i, end: 80.5 + i, midi: shifted(m), conf: 0.9, velocity: 90 })) }],
  };

  it('encaixa a melodia no tom da cifra', () => {
    expect(melodyKeyShift(melody, dMinor)).toBe(-1);
  });

  it('agrupa por linha, junta notas repetidas, sobe o refrão e descarta o que não serve', () => {
    const phrases = melodyPhrases(melody, viola, dMinor);
    expect(phrases[0].repeats).toBe(2);
    expect(phrases[0].notes.map(pitchClass)).toEqual([2, 4, 5, 7, 5]);
    const linha = phrases.find(p => p.kind === 'voz' && p.repeats === 1)!;
    expect(linha.notes.map(pitchClass)).toEqual([9, 7, 5, 4, 2]);
    const solo = phrases.find(p => p.kind === 'solo')!;
    expect(solo.label).toBe('Solo');
    // Frase curta demais e frase de baixa confiança ficam de fora.
    expect(phrases).toHaveLength(3);
  });

  it('cada nota tem casa e corda dentro do braço até a casa 12', () => {
    for (const phrase of melodyPhrases(melody, viola, dMinor)) {
      phrase.cells.forEach((cell, i) => {
        expect(viola.strings[cell.stringIndex] + cell.fret).toBe(phrase.notes[i]);
        expect(cell.fret).toBeGreaterThanOrEqual(phrase.from);
        expect(cell.fret).toBeLessThanOrEqual(phrase.to);
        expect(cell.fret).toBeLessThanOrEqual(12);
      });
    }
  });

  it('conta como repetição a mesma frase com uma nota diferente', () => {
    expect(similarPhrase([62, 64, 65, 67, 65], [62, 64, 65, 67, 64])).toBe(true);
    expect(similarPhrase([62, 64, 65, 67, 65], [74, 76, 77, 79, 77])).toBe(true);
    expect(similarPhrase([62, 64, 65, 67, 65], [69, 67, 65, 64, 62])).toBe(false);
    const variada: TimingMelody = { ...melody, vocal: [...melody.vocal, ...[62, 64, 65, 67, 64].map((m, i) => note(70 + i * 0.5, shifted(m), 9))] };
    expect(melodyPhrases(variada, viola, dMinor)[0].repeats).toBe(3);
  });

  it('descarta frases fora da escala (fala, rap, transcrição ruim)', () => {
    const fala: TimingMelody = { version: 1, instrumental: [],
      vocal: [60, 61, 62, 63, 64, 65].map((m, i) => note(i * 0.5, m, 0)) };
    expect(melodyPhrases(fala, viola, new Set([0, 2, 4, 5, 7, 9, 11]))).toEqual([]);
  });

  it('sem melodia não há trecho', () => {
    expect(melodyPhrases(null, viola, dMinor)).toEqual([]);
  });
});

describe('pontuação', () => {
  it('combo aumenta os pontos e um erro zera o combo', () => {
    let score = scoreHit(scoreHit(scoreHit(EMPTY_SCORE)));
    expect(score.points).toBe(10 + 12 + 14);
    expect(score.bestCombo).toBe(3);
    score = scoreHit(scoreMiss(score));
    expect(score.combo).toBe(1);
    expect(score.bestCombo).toBe(3);
    expect(score.misses).toBe(1);
  });

  it('estrelas pelo desempenho', () => {
    const perfect = [1, 2, 3, 4].reduce(scoreHit, EMPTY_SCORE);
    expect(drillStars(perfect, 4)).toBe(3);
    expect(drillStars(scoreMiss(perfect), 4)).toBe(2);
    const skipped = scoreSkip(scoreSkip(scoreSkip([1, 2].reduce(scoreHit, EMPTY_SCORE))));
    expect(drillStars(skipped, 5)).toBe(1);
    expect(drillStars(EMPTY_SCORE, 4)).toBe(0);
  });
});
