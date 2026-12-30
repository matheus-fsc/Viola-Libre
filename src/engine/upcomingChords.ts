import { chordIdentity } from './chordIdentity';
import { isChordLine, parseChordLine } from '../services/cifraUtils';
import type { ScrollSegment } from './scrollTimeline';
import type { TimingChordTime } from '../services/timingApi';

export function segmentChords(segment: ScrollSegment, lines: readonly string[]): string[] {
  if (segment.endLine < segment.lineIndex) return [];
  if (!Number.isInteger(segment.lineIndex) || segment.lineIndex < 0 || segment.lineIndex >= lines.length) return [];
  const chordsAt = (index: number) => isChordLine(lines[index] ?? '')
    ? parseChordLine(lines[index]).map(chord => chord.text) : [];
  if (segment.instrumental || segment.endLine > segment.lineIndex) {
    return lines.slice(segment.lineIndex, segment.endLine + 1)
      .flatMap((_, index) => chordsAt(segment.lineIndex + index));
  }
  if (isChordLine(lines[segment.lineIndex] ?? '')) return chordsAt(segment.lineIndex);
  // Só a linha de acordes acima pertence à frase; buscar além de outra letra roubaria sua harmonia.
  for (let index = segment.lineIndex - 1; index >= 0; index--) {
    if (!lines[index].trim()) continue;
    return chordsAt(index);
  }
  return [];
}

export function upcomingChords(timeline: readonly ScrollSegment[], lines: readonly string[], time: number, count: number): {
  lineIndex: number; chords: string[]; startsIn: number;
}[] {
  if (!Number.isFinite(time) || !Number.isFinite(count) || count <= 0) return [];
  // Não deduplica índices: cada volta do refrão é uma ocorrência diferente no transporte.
  return timeline.filter(segment => segment.kind !== 'hold' && segment.endLine >= segment.lineIndex && segment.startTime > time)
    .slice(0, Math.floor(count)).map(segment => ({ lineIndex: segment.lineIndex,
      chords: segmentChords(segment, lines), startsIn: segment.startTime - time }));
}

export interface TimedChord {
  name: string;
  startTime: number;
  lineIndex?: number;
  chordIndex?: number;
  occurrenceStart?: number;
}

/** Última linha da cifra que o trecho cobre; a primeira é a de acordes, logo acima da letra. */
function lastLineOf(segment: ScrollSegment): number {
  return segment.instrumental ? Math.max(segment.endLine, segment.lineIndex) : segment.lineIndex;
}

/**
 * Acordes tocados entre dois versos, escritos numa linha sem letra embaixo. Nenhum trecho cobre
 * essa linha, então só o tempo ouvido na gravação diz quando eles soam.
 */
function looseChords(segments: readonly ScrollSegment[], lines: readonly string[], chordTimes: readonly TimingChordTime[]): (TimingChordTime & { name: string })[] {
  const covered = segments.filter(segment => segment.kind !== 'hold');
  return chordTimes.flatMap(chord => {
    if (covered.some(s => chord.lineIndex >= s.lineIndex - 1 && chord.lineIndex <= lastLineOf(s))) return [];
    const line = lines[chord.lineIndex];
    const parsed = line && isChordLine(line) ? parseChordLine(line)[chord.chordIndex] : undefined;
    return parsed ? [{ ...chord, name: parsed.text }] : [];
  });
}

/** Usa ocorrências do transporte, pois a mesma linha pode voltar em cada refrão. */
export function buildChordTimeline(segments: readonly ScrollSegment[], lines: readonly string[], chordTimes: readonly TimingChordTime[] = []): TimedChord[] {
  const events: TimedChord[] = [];
  for (const segment of segments) {
    const duration = segment.endTime - segment.startTime;
    if (segment.kind === 'hold' || !Number.isFinite(segment.startTime) || !Number.isFinite(duration) || duration <= 0) continue;
    if (segment.instrumental) {
      const aligned = chordTimes.flatMap(chord => {
        if (chord.time < segment.startTime || chord.time >= segment.endTime
          || chord.lineIndex < segment.lineIndex || chord.lineIndex > segment.endLine) return [];
        const line = lines[chord.lineIndex];
        const parsed = line && isChordLine(line) ? parseChordLine(line)[chord.chordIndex] : undefined;
        // O índice preserva a transposição exibida; o nome vindo do áudio está no tom original.
        return parsed ? [{ name: parsed.text, startTime: chord.time, lineIndex: chord.lineIndex, chordIndex: chord.chordIndex }] : [];
      });
      if (aligned.length) {
        events.push(...aligned.map(chord => ({ ...chord, occurrenceStart: segment.startTime })));
        continue;
      }
      const chords = segmentChords(segment, lines);
      chords.forEach((name, index) => events.push({ name, startTime: segment.startTime + index / chords.length * duration, occurrenceStart: segment.startTime }));
      continue;
    }
    const lyric = lines[segment.lineIndex];
    if (lyric === undefined) continue;
    const chordLine = isChordLine(lyric) ? lyric : lines[segment.lineIndex - 1];
    // Não atravessa letras ou linhas vazias: só a harmonia escrita logo acima é desta frase.
    if (chordLine === undefined || !isChordLine(chordLine)) continue;
    const length = Math.max(lyric.length, chordLine.length, 1);
    for (const chord of parseChordLine(chordLine)) {
      events.push({ name: chord.text, startTime: segment.startTime + chord.col / length * duration, occurrenceStart: segment.startTime });
    }
  }
  events.push(...looseChords(segments, lines, chordTimes).map(chord => ({ name: chord.name, startTime: chord.time,
    lineIndex: chord.lineIndex, chordIndex: chord.chordIndex })));
  const sorted = events.sort((a, b) => a.startTime - b.startTime);
  // A volta da letra precisa continuar anunciada mesmo quando repete o acorde anterior à pausa.
  return sorted.filter((chord, index) => index === 0 || chord.lineIndex !== undefined
    || chordIdentity(chord.name) !== chordIdentity(sorted[index - 1].name)
    || segments.some(segment => segment.instrumental && segment.endLine < segment.lineIndex
      && segment.startTime > sorted[index - 1].startTime && segment.endTime <= chord.startTime));
}

/** Um acorde escrito na cifra, no tempo: a linha e a posição dele nela, para destacá-lo. */
export interface ChordSlot {
  startTime: number;
  lineIndex: number;
  chordIndex: number;
}

/** Distância máxima, em segundos, entre um acorde e o verso a que ele pertence. */
const MAX_CHORD_DISTANCE = 8;

/**
 * Entrega cada acorde à ocorrência mais próxima da linha dele. O acorde costuma soar antes de a
 * voz entrar, ainda dentro do instrumental ou do verso anterior, e exigir que ele caísse dentro
 * do verso o fazia sumir.
 */
function chordsOfSegments(segments: readonly ScrollSegment[], chordTimes: readonly TimingChordTime[]): Map<ScrollSegment, TimingChordTime[]> {
  const own = new Map<ScrollSegment, TimingChordTime[]>();
  for (const chord of chordTimes) {
    let nearest: ScrollSegment | null = null;
    let distance = MAX_CHORD_DISTANCE;
    for (const segment of segments) {
      // A linha de acordes de uma frase com letra fica logo acima dela.
      if (chord.lineIndex < segment.lineIndex - 1 || chord.lineIndex > lastLineOf(segment)) continue;
      const away = chord.time < segment.startTime ? segment.startTime - chord.time
        : chord.time >= segment.endTime ? chord.time - segment.endTime : -1;
      if (away < distance) { nearest = segment; distance = away; }
    }
    if (nearest) own.set(nearest, [...(own.get(nearest) ?? []), chord]);
  }
  return own;
}

/**
 * Todas as ocorrências de acorde no tempo, inclusive repetidas, com a linha e a posição.
 *
 * O buildChordTimeline junta acordes repetidos (serve ao painel "acorde agora"); o destaque
 * do acorde na cifra precisa de cada um, para andar compasso a compasso. Usa o tempo exato
 * do timing (chordTimes) quando há; senão, a coluna do acorde sobre a letra.
 */
export function buildChordSlots(segments: readonly ScrollSegment[], lines: readonly string[], chordTimes: readonly TimingChordTime[] = []): ChordSlot[] {
  const slots: ChordSlot[] = [];
  const timed = segments.filter(s => s.kind !== 'hold' && Number.isFinite(s.startTime) && s.endTime > s.startTime && Number.isFinite(s.endTime));
  const own = chordsOfSegments(timed, chordTimes);
  for (const segment of timed) {
    const duration = segment.endTime - segment.startTime;
    const inside = own.get(segment);
    if (inside) {
      slots.push(...inside.map(c => ({ startTime: c.time, lineIndex: c.lineIndex, chordIndex: c.chordIndex })));
      continue;
    }
    if (segment.instrumental) continue;  // sem tempo dos acordes, o bloco acende inteiro
    const lyric = lines[segment.lineIndex];
    if (lyric === undefined) continue;
    const chordLineIndex = isChordLine(lyric) ? segment.lineIndex : segment.lineIndex - 1;
    const chordLine = lines[chordLineIndex];
    if (chordLine === undefined || !isChordLine(chordLine)) continue;
    const length = Math.max(lyric.length, chordLine.length, 1);
    parseChordLine(chordLine).forEach((chord, k) => slots.push({
      startTime: segment.startTime + chord.col / length * duration, lineIndex: chordLineIndex, chordIndex: k,
    }));
  }
  slots.push(...looseChords(timed, lines, chordTimes).map(c => ({ startTime: c.time, lineIndex: c.lineIndex, chordIndex: c.chordIndex })));
  return slots.sort((a, b) => a.startTime - b.startTime);
}

/** O último acorde que começou até `time`, ou null antes do primeiro. */
export function chordSlotAtTime(slots: readonly ChordSlot[], time: number): ChordSlot | null {
  let found: ChordSlot | null = null;
  for (const slot of slots) {
    if (slot.startTime > time) break;
    found = slot;
  }
  return found;
}

/** A busca independe do histórico, então voltar no vídeo restaura a harmonia correta. */
export function chordStripAtTime(timeline: readonly TimedChord[], time: number): {
  previous: TimedChord | null; current: TimedChord | null; next: TimedChord | null; startsIn: number | null;
  /** O que vem depois do próximo: dá a duração do próximo. */
  afterNext: TimedChord | null;
} {
  let low = 0;
  let high = timeline.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (timeline[mid].startTime <= time) low = mid + 1;
    else high = mid;
  }
  const next = timeline[low] ?? null;
  return { previous: timeline[low - 2] ?? null, current: timeline[low - 1] ?? null,
    next, startsIn: next ? next.startTime - time : null, afterNext: timeline[low + 1] ?? null };
}

/** Abaixo disto a barra fica cheia e parada: encher e zerar várias vezes por segundo pisca e enjoa. */
export const CHORD_PROGRESS_MIN_SECONDS = 0.6;

/**
 * Quanto do acorde atual já passou, de 0 a 1, até a entrada do próximo. Antes do primeiro
 * acorde, conta a introdução: do começo da música (0) até ele. Com `steps`, a barra enche em
 * blocos inteiros, um por tempo: o bloco aceso é o tempo em que a música está, como contar
 * "1, 2, 3, 4". `null` quando não há troca à frente.
 */
export function chordProgress(current: TimedChord | null, next: TimedChord | null, time: number, steps = 0): number | null {
  if (!next) return null;
  const start = current?.startTime ?? 0;
  const span = next.startTime - start;
  if (!(span >= CHORD_PROGRESS_MIN_SECONDS)) return 1;
  const p = Math.max(0, Math.min(1, (time - start) / span));
  return steps > 0 ? Math.ceil(p * steps) / steps : p;
}

/** Duração do acorde atual (ou da introdução, antes do primeiro), em segundos. */
export function currentChordSeconds(current: TimedChord | null, next: TimedChord | null): number | null {
  return next ? next.startTime - (current?.startTime ?? 0) : null;
}
