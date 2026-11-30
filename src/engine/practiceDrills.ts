import { notesToTab } from './melody';
import { pitchClass, PRACTICE_FRETS } from './scalePractice';
import type { Tuning } from './types';
import type { TimingMelody } from '../services/timingApi';

/** Largura de uma posição: cinco casas cabem na mão sem deslocar e na tela do celular. */
export const POSITION_SPAN = 4;

export interface BoardCell { stringIndex: number; fret: number; midi: number }

export interface ScalePosition {
  /** Primeira e última casa do bloco (inclusive). */
  from: number;
  to: number;
  /** Notas da escala dentro do bloco, do grave para o agudo, sem repetir altura. */
  notes: number[];
}

/**
 * Divide o braço em blocos de cinco casas ancorados na tônica das cordas graves, como as
 * "posições" de escala dos métodos: cada bloco se toca sem mover a mão e cabe no celular.
 */
export function scalePositions(strings: readonly number[], tonic: number, intervals: readonly number[]): ScalePosition[] {
  const degrees = new Set(intervals.map(interval => pitchClass(tonic + interval)));
  const byPitch = strings.map((open, index) => ({ open, index })).sort((a, b) => a.open - b.open);
  const anchors = new Set<number>([0]);
  for (const { open } of byPitch.slice(0, 2)) {
    for (let fret = 0; fret <= PRACTICE_FRETS; fret++) {
      if (pitchClass(open + fret) === pitchClass(tonic)) anchors.add(Math.max(0, fret - 1));
    }
  }
  const starts: number[] = [];
  for (const start of [...anchors].sort((a, b) => a - b)) {
    const clamped = Math.min(start, PRACTICE_FRETS - POSITION_SPAN);
    if (starts.length && clamped - starts[starts.length - 1] < 2) continue;
    starts.push(clamped);
  }
  return starts.map(from => {
    const to = from + POSITION_SPAN;
    const notes = new Set<number>();
    for (const open of strings) {
      for (let fret = from; fret <= to; fret++) if (degrees.has(pitchClass(open + fret))) notes.add(open + fret);
    }
    return { from, to, notes: [...notes].sort((a, b) => a - b) };
  }).filter(position => position.notes.length >= 5);
}

export interface MelodyPhrase {
  id: string;
  kind: 'voz' | 'solo';
  label?: string;
  /** Início no vídeo, em segundos. */
  start: number;
  notes: number[];
  /** Quantas vezes a mesma sequência aparece na música (refrão, gancho). */
  repeats: number;
  cells: BoardCell[];
  from: number;
  to: number;
}

const MIN_CONF = 0.5;
const MIN_NOTES = 3;
const MAX_NOTES = 12;
const MIN_IN_SCALE = 0.7;
const MAX_PHRASES = 20;

function collapse(notes: readonly { midi: number; conf: number }[]): number[] {
  const result: number[] = [];
  for (const note of notes) {
    if (note.conf < MIN_CONF) continue;
    // Sílabas na mesma nota viram uma nota só: o exercício é a linha melódica.
    if (result[result.length - 1] !== note.midi) result.push(note.midi);
  }
  return result;
}

/**
 * Deslocamento (em semitons) que melhor encaixa a melodia da gravação na escala da cifra,
 * pesado pela duração das notas. Cobre transposição escolhida, capotraste e gravação em
 * outro tom sem depender de metadado.
 */
export function melodyKeyShift(melody: TimingMelody, scaleClasses: ReadonlySet<number>): number {
  const weights = new Array(12).fill(0);
  const all = [...melody.vocal, ...melody.instrumental.flatMap(section => section.notes)];
  for (const note of all) if (note.conf >= MIN_CONF) weights[pitchClass(note.midi)] += note.end - note.start;
  let best = 0;
  let bestScore = -1;
  for (const shift of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
    let score = 0;
    weights.forEach((weight, pc) => { if (scaleClasses.has(pitchClass(pc + shift))) score += weight; });
    if (score > bestScore + 1e-9) { best = shift; bestScore = score; }
  }
  return best;
}

/** Distância de edição entre duas sequências de classes de altura. */
function editDistance(a: readonly number[], b: readonly number[]): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1,
        previous[j - 1] + (pitchClass(a[i - 1]) === pitchClass(b[j - 1]) ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/** Mesma frase com até um quarto das notas diferente (mínimo uma). */
export function similarPhrase(a: readonly number[], b: readonly number[]): boolean {
  const longest = Math.max(a.length, b.length);
  return editDistance(a, b) <= Math.max(1, Math.floor(longest / 4));
}

/** Move a frase de oitava para caber no braço até a casa 12; null se não couber. */
function fitToInstrument(notes: number[], strings: readonly number[]): number[] | null {
  const low = Math.min(...strings);
  const high = Math.max(...strings) + PRACTICE_FRETS;
  const min = Math.min(...notes);
  const max = Math.max(...notes);
  if (max - min > high - low) return null;
  let octave = 0;
  while (min + octave < low) octave += 12;
  while (max + octave > high) octave -= 12;
  return min + octave >= low ? notes.map(note => note + octave) : null;
}

/**
 * Trechos da melodia coletada da gravação para treinar no instrumento: frases da voz (uma
 * por linha da letra) e pedaços dos solos. Sequências repetidas são contadas e sobem na
 * lista, porque o refrão e o gancho são o que a pessoa mais quer tocar.
 */
export function melodyPhrases(melody: TimingMelody | null | undefined, tuning: Tuning, scaleClasses: ReadonlySet<number>): MelodyPhrase[] {
  if (!melody) return [];
  const shift = melodyKeyShift(melody, scaleClasses);
  const raw: { kind: 'voz' | 'solo'; label?: string; start: number; notes: number[] }[] = [];

  let group: typeof melody.vocal = [];
  const flush = () => {
    const notes = collapse(group);
    if (group.length) raw.push({ kind: 'voz', start: group[0].start, notes });
    group = [];
  };
  for (const note of melody.vocal) {
    const previous = group[group.length - 1];
    const newLine = previous && (note.lineIndex !== undefined && previous.lineIndex !== undefined
      ? note.lineIndex !== previous.lineIndex : note.start - previous.end > 0.6);
    if (newLine) flush();
    group.push(note);
  }
  flush();
  for (const section of melody.instrumental) {
    const notes = collapse(section.notes);
    for (let index = 0; index < notes.length; index += MAX_NOTES) {
      raw.push({ kind: 'solo', label: section.label.trim() || undefined, start: section.start, notes: notes.slice(index, index + MAX_NOTES) });
    }
  }

  const unique: MelodyPhrase[] = [];
  for (const phrase of raw) {
    const fitted = phrase.notes.length >= MIN_NOTES
      ? fitToInstrument(phrase.notes.slice(0, MAX_NOTES).map(note => note + shift), tuning.strings) : null;
    if (!fitted) continue;
    // Fala, rap e transcrição ruim saem fora da escala: só frases que soam no tom viram treino.
    if (fitted.filter(note => scaleClasses.has(pitchClass(note))).length / fitted.length < MIN_IN_SCALE) continue;
    // A transcrição da voz varia uma nota ou outra a cada repetição do refrão: sequências
    // quase iguais (pela classe de altura, para ignorar oitava) contam como a mesma frase.
    const existing = unique.find(other => other.kind === phrase.kind && similarPhrase(other.notes, fitted));
    if (existing) { existing.repeats++; continue; }
    const tab = notesToTab(fitted.map(midi => ({ midi })), tuning, { maxFret: PRACTICE_FRETS, preferredMaxFret: PRACTICE_FRETS });
    if (tab.some(note => note.stringIndex === null)) continue;
    const cells = tab.map(note => ({ stringIndex: note.stringIndex!, fret: note.fret!, midi: note.midi }));
    const frets = cells.map(cell => cell.fret);
    const from = Math.max(0, Math.min(Math.min(...frets), PRACTICE_FRETS - POSITION_SPAN));
    const to = Math.max(from + POSITION_SPAN, Math.max(...frets));
    unique.push({ id: `${phrase.kind}-${Math.round(phrase.start * 10)}`, kind: phrase.kind, label: phrase.label,
      start: phrase.start, notes: fitted, repeats: 1, cells, from, to });
  }
  return unique.sort((a, b) => b.repeats - a.repeats || a.start - b.start).slice(0, MAX_PHRASES);
}

export interface DrillScore {
  points: number;
  combo: number;
  bestCombo: number;
  hits: number;
  misses: number;
  skipped: number;
}

export const EMPTY_SCORE: DrillScore = { points: 0, combo: 0, bestCombo: 0, hits: 0, misses: 0, skipped: 0 };

/** Acerto vale 10, mais 2 por nota de combo (até +20): tocar seguido rende mais. */
export function scoreHit(score: DrillScore): DrillScore {
  const combo = score.combo + 1;
  return { ...score, points: score.points + 10 + Math.min(20, 2 * (combo - 1)), combo,
    bestCombo: Math.max(score.bestCombo, combo), hits: score.hits + 1 };
}

export function scoreMiss(score: DrillScore): DrillScore {
  return { ...score, combo: 0, misses: score.misses + 1 };
}

export function scoreSkip(score: DrillScore): DrillScore {
  return { ...score, combo: 0, skipped: score.skipped + 1 };
}

/** 3 estrelas sem erro nem pulo; 2 com até dois deslizes; 1 por concluir. */
export function drillStars(score: DrillScore, total: number): 0 | 1 | 2 | 3 {
  if (total === 0 || score.hits === 0) return 0;
  const slips = score.misses + score.skipped;
  if (slips === 0 && score.hits === total) return 3;
  if (slips <= 2 && score.hits >= total - 1) return 2;
  return 1;
}

const STARS_KEY = 'viola_libre_treino_estrelas';

export function readStars(): Record<string, number> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STARS_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Guarda só o recorde de estrelas de cada exercício, no próprio aparelho. */
export function saveStars(id: string, stars: number): Record<string, number> {
  const all = readStars();
  if (stars > (all[id] ?? 0)) {
    all[id] = stars;
    try { localStorage.setItem(STARS_KEY, JSON.stringify(all)); } catch { /* segue sem recorde */ }
  }
  return all;
}
