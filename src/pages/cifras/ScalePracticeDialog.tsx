import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { MicrophoneControl } from '../../components/MicrophoneControl';
import { midiToNoteName } from '../../engine/chordCalculator';
import { midiToFrequency } from '../../engine/pitchDetect';
import { createPitchSmoother } from '../../engine/pitchSmoothing';
import {
  drillStars, EMPTY_SCORE, melodyPhrases, readStars, saveStars, scalePositions, scoreHit, scoreMiss, scoreSkip,
  type DrillScore,
} from '../../engine/practiceDrills';
import {
  keyUsesFlats, matchesPracticeNote, pitchClass, PITCH_HOLD_MS, PRACTICE_FRETS, practiceSequence,
  scaleIntervals, type ScaleDirection,
} from '../../engine/scalePractice';
import type { Tuning } from '../../engine/types';
import { useLocalPitch } from '../../hooks/useLocalPitch';
import type { TimingMelody } from '../../services/timingApi';
import { useVisualizationStore } from '../../stores/useVisualizationStore';
import { useT } from '../../i18n';

interface Props {
  tonic: number;
  keyName: string;
  minor: boolean;
  tuning: Tuning;
  /** Melodia coletada da gravação (timing automático), base dos trechos. */
  melody?: TimingMelody | null;
  /** Identifica a música nos recordes de estrelas. */
  songKey: string;
  onClose: () => void;
}

type Mode = 'posicoes' | 'trechos' | 'braco';
type CellState = 'target' | 'root' | 'scale' | 'done' | 'none';

const MODE_KEY = 'viola_libre_treino_modo';
// Nota errada sustentada por este tempo conta como erro e zera o combo.
const MISS_HOLD_MS = 350;
const button = 'bevel-out min-h-9 border border-gray-400 bg-[#ece9d8] px-3 py-1 text-xs font-bold hover:bg-white disabled:opacity-60';
const primaryButton = 'bevel-out min-h-9 border border-[#002fa7] bg-[#316ac5] px-3 py-1 text-xs font-bold text-white hover:bg-[#4a80d8]';

function readMode(): Mode {
  try {
    const value = localStorage.getItem(MODE_KEY);
    return value === 'trechos' || value === 'braco' ? value : 'posicoes';
  } catch {
    return 'posicoes';
  }
}

function shuffle(values: number[]): number[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function ordered(notes: number[], direction: ScaleDirection): number[] {
  if (direction === 'random') return shuffle(notes);
  return direction === 'descending' ? [...notes].reverse() : notes;
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function Stars({ count, total = 3, className = '' }: { count: number; total?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`tracking-tight ${className}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < count ? 'text-[#e0a000]' : 'text-gray-400'}>★</span>)}
    </span>
  );
}

interface BoardProps {
  tuning: Tuning;
  inverted: boolean;
  from: number;
  to: number;
  label: string;
  cell: (stringIndex: number, fret: number, midi: number) => { state: CellState; text?: string };
  stringLabel: (number: number) => string;
  targetLabel: string;
}

/** Braço desenhado só entre as casas pedidas: o bloco inteiro cabe na tela do celular. */
function PracticeBoard({ tuning, inverted, from, to, label, cell, stringLabel, targetLabel }: BoardProps) {
  const frets = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const rows = tuning.strings.map((open, index) => ({ open, index }));
  if (inverted) rows.reverse();
  const wide = frets.length > 6;
  return (
    <table aria-label={label} className={`w-full table-fixed border-collapse text-center font-mono ${wide ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm'}`}>
      <thead>
        <tr className="text-gray-700">
          {frets.map(fret => <th key={fret} scope="col" className="pb-1 font-bold">{fret}</th>)}
        </tr>
      </thead>
      <tbody className="bg-[#8b5a2b]">
        {rows.map(({ open, index }) => (
          <tr key={index}>
            {frets.map(fret => {
              const midi = open + fret;
              const { state, text } = cell(index, fret, midi);
              const style = {
                target: 'bg-[#0058e6] font-bold text-white ring-2 ring-white scale-110',
                root: 'bg-[#fff7df] text-[#9b1c1c] font-bold ring-2 ring-inset ring-[#c0392b]',
                scale: 'bg-[#fff7df] text-[#382210]',
                done: 'bg-[#227524] text-white',
                none: '',
              }[state];
              return (
                <td key={fret} className={`relative border-r border-[#c5a37f] ${wide ? 'h-7 sm:h-8 lg:h-9' : 'h-9 sm:h-10 lg:h-11'} ${fret === 0 ? 'border-r-4 border-r-[#e8e0cf]' : ''}`}>
                  <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-[#e0bd8f]" />
                  {state !== 'none' && (
                    <span className={`relative inline-flex w-full items-center justify-center rounded-full transition-transform ${wide ? 'h-5 max-w-7 lg:h-6 lg:max-w-8' : 'h-7 max-w-9 lg:h-8 lg:max-w-10'} ${style}`}>
                      <span className="sr-only">{state === 'target' && targetLabel}{stringLabel(tuning.strings.length - index)}</span>
                      {text}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ScalePracticeDialog({ tonic, keyName, minor, tuning, melody, songKey, onClose }: Props) {
  const t = useT();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bracoOrder = useVisualizationStore(state => state.bracoOrder);
  const setBracoOrder = useVisualizationStore(state => state.setBracoOrder);

  const [mode, setModeState] = useState<Mode>(readMode);
  const [direction, setDirection] = useState<ScaleDirection>('ascending');
  const [pentatonic, setPentatonic] = useState(false);
  const [positionIndex, setPositionIndex] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [stars, setStars] = useState(readStars);

  const intervals = scaleIntervals(minor, pentatonic);
  const degrees = useMemo(() => new Set(intervals.map(interval => pitchClass(tonic + interval))), [intervals, tonic]);
  const positions = useMemo(() => scalePositions(tuning.strings, tonic, intervals), [tuning.strings, tonic, intervals]);
  const phrases = useMemo(() => melodyPhrases(melody, tuning,
    new Set(scaleIntervals(minor, false).map(interval => pitchClass(tonic + interval)))), [melody, tuning, minor, tonic]);
  const position = positions[Math.min(positionIndex, positions.length - 1)];
  const phrase = phrases[Math.min(phraseIndex, phrases.length - 1)];
  const effectiveMode: Mode = mode === 'trechos' && !phrase ? 'posicoes' : mode;

  const scaleId = `${keyName}:${tuning.id}:${pentatonic ? 'penta' : minor ? 'menor' : 'maior'}`;
  const exerciseId = effectiveMode === 'posicoes' ? `${scaleId}:casa${position?.from ?? 0}`
    : effectiveMode === 'trechos' ? `${songKey}:${tuning.id}:${phrase?.id}` : `${scaleId}:braco`;

  const buildSequence = (nextDirection = direction) => {
    if (effectiveMode === 'trechos') return phrase ? phrase.notes : [];
    if (effectiveMode === 'posicoes') return position ? ordered(position.notes, nextDirection) : [];
    return practiceSequence(tuning.strings, tonic, intervals, nextDirection);
  };

  const [sequence, setSequence] = useState<number[]>(buildSequence);
  const [sequenceFor, setSequenceFor] = useState(exerciseId);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState<DrillScore>(EMPTY_SCORE);
  const [flash, setFlash] = useState<{ id: number; text: string; good: boolean } | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const stable = useRef<{ since: number; last: number; note: number } | null>(null);
  const wrong = useRef<{ since: number; note: number } | null>(null);
  const lastMiss = useRef<number | null>(null);

  // Trocar de exercício (modo, posição, trecho, escala) recomeça a rodada.
  if (sequenceFor !== exerciseId) {
    setSequenceFor(exerciseId);
    setSequence(buildSequence());
    setStep(0);
    setScore(EMPTY_SCORE);
    setStartedAt(null);
    setElapsed(0);
    setFlash(null);
  }

  const finished = sequence.length > 0 && step >= sequence.length;
  const target = sequence[step];
  const earned = finished ? drillStars(score, sequence.length) : 0;
  const useFlats = keyUsesFlats(tonic, minor, keyName);
  const noteName = (midi: number) => midiToNoteName(midi, useFlats);
  const noteWithOctave = (midi: number) => `${noteName(midi)}${Math.floor(midi / 12) - 1}`;

  const setMode = (next: Mode) => {
    setModeState(next);
    try { localStorage.setItem(MODE_KEY, next); } catch { /* segue só na sessão */ }
  };

  const finishIfLast = (nextScore: DrillScore, time: number) => {
    const start = startedAt ?? time;
    if (startedAt === null) setStartedAt(start);
    setScore(nextScore);
    setStep(step + 1);
    const finishedRound = step + 1 === sequence.length;
    if (finishedRound) {
      setElapsed(Math.floor((time - start) / 1000));
      setStars(saveStars(exerciseId, drillStars(nextScore, sequence.length)));
    }
    return finishedRound;
  };

  const hit = (time: number) => {
    const next = scoreHit(score);
    setFlash({ id: time, text: `+${next.points - score.points}${next.combo > 1 ? ` · ${t('treinoEscala.combo', { n: next.combo })}` : ''}`, good: true });
    lastMiss.current = null;
    return finishIfLast(next, time);
  };

  // Mesma votação do afinador, com janela menor para o exercício responder rápido.
  const smoother = useRef(createPitchSmoother({ windowMs: 300 }));
  const microphone = useLocalPitch((frequency, time) => {
    const reading = smoother.current.push(frequency, time);
    if (!reading || reading.held || finished || target === undefined) {
      stable.current = null;
      wrong.current = null;
      return;
    }
    const midi = reading.note + reading.cents / 100;
    if (!matchesPracticeNote(midi, target)) {
      stable.current = null;
      // A nota anterior ainda soando não é erro; uma nota errada sustentada é.
      const previousTarget = sequence[step - 1];
      if (previousTarget !== undefined && pitchClass(reading.note) === pitchClass(previousTarget)) return;
      if (!wrong.current || wrong.current.note !== reading.note) {
        wrong.current = { since: time, note: reading.note };
      } else if (time - wrong.current.since >= MISS_HOLD_MS && lastMiss.current !== reading.note) {
        lastMiss.current = reading.note;
        setScore(scoreMiss(score));
        setFlash({ id: time, text: t('treinoEscala.errou', { nota: noteName(reading.note) }), good: false });
      }
      return;
    }
    wrong.current = null;
    const previous = stable.current;
    // Uma interrupção no áudio ou no laço de leitura quebra a estabilidade.
    if (!previous || previous.note !== reading.note || time - previous.last > 90) {
      stable.current = { since: time, last: time, note: reading.note };
      return;
    }
    previous.last = time;
    if (time - previous.since >= PITCH_HOLD_MS) {
      stable.current = null;
      // A próxima nota começa a votação do zero.
      smoother.current.reset();
      if (hit(time)) return 'stop';
    }
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (startedAt === null || finished) return;
    const timer = window.setInterval(() => setElapsed(Math.floor((performance.now() - startedAt) / 1000)), 200);
    return () => window.clearInterval(timer);
  }, [startedAt, finished]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 900);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const restart = (nextDirection = direction) => {
    setSequence(buildSequence(nextDirection));
    setStep(0);
    setScore(EMPTY_SCORE);
    setStartedAt(null);
    setElapsed(0);
    setFlash(null);
    stable.current = null;
    wrong.current = null;
    lastMiss.current = null;
  };

  const listening = microphone.status === 'listening' || microphone.status === 'requesting';
  const stringLabel = (numero: number) => t('treinoEscala.cordaBraco', { numero });

  // O que cada casa mostra em cada modo.
  const cellFor = (stringIndex: number, fret: number, midi: number): { state: CellState; text?: string } => {
    if (effectiveMode === 'trechos' && phrase) {
      const current = phrase.cells[step];
      if (current && current.stringIndex === stringIndex && current.fret === fret) return { state: 'target', text: noteName(midi) };
      const used = phrase.cells.findIndex(cell => cell.stringIndex === stringIndex && cell.fret === fret);
      if (used < 0) return { state: 'none' };
      return { state: used < step ? 'done' : 'scale', text: noteName(midi) };
    }
    if (!degrees.has(pitchClass(midi))) return { state: 'none' };
    if (midi === target) return { state: 'target', text: noteName(midi) };
    return { state: pitchClass(midi) === pitchClass(tonic) ? 'root' : 'scale', text: noteName(midi) };
  };

  const board = effectiveMode === 'braco'
    ? { from: 0, to: PRACTICE_FRETS, label: t('treinoEscala.braco') }
    : effectiveMode === 'trechos' && phrase
      ? { from: phrase.from, to: phrase.to, label: t('treinoEscala.casas', { de: phrase.from, ate: phrase.to }) }
      : { from: position?.from ?? 0, to: position?.to ?? 4, label: t('treinoEscala.casas', { de: position?.from ?? 0, ate: position?.to ?? 4 }) };

  const phraseName = (item: NonNullable<typeof phrase>, index: number) => {
    const base = item.kind === 'solo'
      ? t('treinoEscala.trechoSolo', { nome: item.label ?? t('treinoEscala.solo'), tempo: formatTime(item.start) })
      : t('treinoEscala.trechoVoz', { n: index + 1, tempo: formatTime(item.start) });
    return item.repeats > 1 ? `${base} · ${t('treinoEscala.repete', { n: item.repeats })}` : base;
  };

  const modes: { id: Mode; label: string; disabled?: boolean }[] = [
    { id: 'posicoes', label: t('treinoEscala.modoPosicoes') },
    { id: 'trechos', label: t('treinoEscala.modoTrechos'), disabled: phrases.length === 0 },
    { id: 'braco', label: t('treinoEscala.modoBraco') },
  ];

  const nextExercise = () => {
    if (effectiveMode === 'posicoes' && positions.length) setPositionIndex((positionIndex + 1) % positions.length);
    else if (effectiveMode === 'trechos' && phrases.length) setPhraseIndex((phraseIndex + 1) % phrases.length);
    else restart();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => event.stopPropagation()}
      className={`fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-0.75rem)] max-w-2xl ${effectiveMode === 'braco' ? 'lg:max-w-5xl' : 'lg:max-w-3xl'} overflow-y-auto overflow-x-hidden rounded-t-lg border-[3px] border-[#0058e6] bg-[#ece9d8] text-black shadow-2xl backdrop:bg-black/60`}
    >
      <div className="winxp-gradient-blue sticky top-0 z-10 flex items-center justify-between gap-2 px-2 py-1 text-white">
        <h2 id={titleId} className="truncate font-mono text-sm font-bold">{t('treinoEscala.titulo')} · {keyName}</h2>
        <button type="button" autoFocus onClick={onClose} aria-label={t('comum.fechar')} className="min-h-8 min-w-8 shrink-0 rounded border border-white bg-[#b32e17] font-bold">
          ×
        </button>
      </div>

      <div className="grid min-w-0 gap-3 p-2 sm:p-4">
        <div role="tablist" aria-label={t('treinoEscala.modo')} className="grid grid-cols-3 gap-px border border-[#808080] bg-[#808080]">
          {modes.map(item => (
            <button key={item.id} type="button" role="tab" aria-selected={effectiveMode === item.id} disabled={item.disabled}
              onClick={() => setMode(item.id)}
              className={`min-h-10 px-1 text-xs font-bold leading-tight disabled:opacity-50 ${effectiveMode === item.id ? 'bg-[#316ac5] text-white' : 'bg-[#ece9d8] text-[#002fa7] hover:bg-white'}`}>
              {item.label}
            </button>
          ))}
        </div>
        {phrases.length === 0 && <p className="-mt-2 text-[11px] text-gray-600">{t('treinoEscala.semTrechos')}</p>}

        {effectiveMode !== 'trechos' && (
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <label className="grid min-w-0 gap-1">
              {t('treinos.tipoDeEscala')}
              <select className="bevel-in min-h-9 w-full bg-white px-1" value={String(pentatonic)}
                onChange={event => setPentatonic(event.target.value === 'true')}>
                <option value="false">{t(minor ? 'treinoEscala.menor' : 'treinoEscala.maior')}</option>
                <option value="true">{t('treinoEscala.pentatonica')}</option>
              </select>
            </label>
            <label className="grid min-w-0 gap-1">
              {t('treinoEscala.ordem')}
              <select className="bevel-in min-h-9 w-full bg-white px-1" value={direction}
                onChange={event => { const next = event.target.value as ScaleDirection; setDirection(next); restart(next); }}>
                <option value="ascending">{t('treinoEscala.ascending')}</option>
                <option value="descending">{t('treinoEscala.descending')}</option>
                <option value="random">{t('treinoEscala.random')}</option>
              </select>
            </label>
          </div>
        )}

        {effectiveMode === 'posicoes' && position && (
          <div className="flex items-center gap-2">
            <button type="button" className={`${button} min-w-10`} aria-label={t('treinoEscala.posicaoAnterior')}
              onClick={() => setPositionIndex((positionIndex - 1 + positions.length) % positions.length)}>◀</button>
            <div className="min-w-0 flex-1 text-center text-xs font-bold leading-tight">
              <div>{t('treinoEscala.posicao', { n: positionIndex + 1, total: positions.length })}</div>
              <div className="font-normal text-gray-700">
                {t('treinoEscala.casas', { de: position.from, ate: position.to })} <Stars count={stars[exerciseId] ?? 0} />
              </div>
            </div>
            <button type="button" className={`${button} min-w-10`} aria-label={t('treinoEscala.proximaPosicao')}
              onClick={() => setPositionIndex((positionIndex + 1) % positions.length)}>▶</button>
          </div>
        )}

        {effectiveMode === 'trechos' && phrase && (
          <div className="grid gap-2">
            <label className="grid min-w-0 gap-1 text-xs font-bold">
              {t('treinoEscala.trecho')}
              <select className="bevel-in min-h-9 w-full min-w-0 bg-white px-1" value={Math.min(phraseIndex, phrases.length - 1)}
                onChange={event => setPhraseIndex(Number(event.target.value))}>
                {phrases.map((item, index) => (
                  <option key={item.id} value={index}>
                    {'★'.repeat(stars[`${songKey}:${tuning.id}:${item.id}`] ?? 0)} {phraseName(item, index)}
                  </option>
                ))}
              </select>
            </label>
            <ol aria-label={t('treinoEscala.notasDoTrecho')} className="flex flex-wrap gap-1">
              {phrase.notes.map((note, index) => (
                <li key={index} className={`min-w-9 border px-1.5 py-1 text-center font-mono text-xs font-bold ${
                  index < step ? 'border-[#227524] bg-[#227524] text-white'
                    : index === step ? 'border-[#0058e6] bg-[#0058e6] text-white'
                      : 'border-gray-400 bg-white text-[#382210]'}`}>
                  {noteName(note)}
                </li>
              ))}
            </ol>
          </div>
        )}

        {effectiveMode === 'braco' && <p className="text-[11px] text-gray-600 sm:hidden">{t('treinoEscala.bracoCelular')}</p>}

        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div role="status" className="text-sm font-bold text-[#002fa7]">
            {finished ? t('treinoEscala.concluido') : target !== undefined && t('treinoEscala.alvo', {
              nota: noteWithOctave(target), atual: step + 1, total: sequence.length,
            })}
          </div>
          <div aria-live="polite" className={`min-h-5 text-xs font-bold ${flash?.good ? 'text-[#227524]' : 'text-[#b32e17]'}`}>
            {flash?.text}
          </div>
        </div>

        <div className="relative">
          <PracticeBoard tuning={tuning} inverted={bracoOrder === 'inverted'} from={board.from} to={board.to} label={board.label}
            cell={cellFor} stringLabel={stringLabel} targetLabel={t('treinoEscala.alvoBraco')} />
          {finished && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#ece9d8]/95 p-2 text-center">
              <Stars count={earned} className="text-3xl" />
              <p className="text-sm font-bold">{t('treinoEscala.resultado', { pontos: score.points, combo: score.bestCombo })}</p>
              <p className="text-xs text-gray-700">{t('treinoEscala.resultadoDetalhe', { acertos: score.hits, erros: score.misses, pulos: score.skipped, tempo: elapsed })}</p>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <button type="button" className={button} onClick={() => restart()}>{t('treinoEscala.repetir')}</button>
                {effectiveMode !== 'braco' && (
                  <button type="button" className={primaryButton} onClick={nextExercise}>
                    {t(effectiveMode === 'trechos' ? 'treinoEscala.proximoTrecho' : 'treinoEscala.proximaPosicao')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Placar e controles presos no rodapé: em notebook com pouca altura o braço empurrava
            os botões para fora da tela e era preciso rolar o diálogo a cada nota. */}
        <div className="sticky bottom-0 z-10 -mx-2 -mb-2 grid gap-2 border-t border-gray-400 bg-[#ece9d8] p-2 sm:-mx-4 sm:-mb-4 sm:px-4 sm:py-3">
        <p className="flex flex-wrap gap-x-3 text-xs font-bold tabular-nums">
          <span>{t('treinoEscala.pontos', { n: score.points })}</span>
          <span className={score.combo > 1 ? 'text-[#227524]' : ''}>{t('treinoEscala.combo', { n: score.combo })}</span>
          <span>{t('treinoEscala.erros', { n: score.misses })}</span>
          <span>{t('treinoEscala.tempo', { n: elapsed })}</span>
        </p>

        {!finished && (
          <MicrophoneControl
            {...microphone}
            start={() => {
              if (startedAt === null) setStartedAt(performance.now());
              return microphone.start();
            }}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {!finished && target !== undefined && (
            <>
              <button type="button" className={button} onClick={() => microphone.playReference(midiToFrequency(target))}>
                {t('microfone.ouvir')}
              </button>
              {effectiveMode === 'trechos' && (
                <button type="button" className={button} onClick={() => microphone.playReference(sequence.map(midiToFrequency), 0.45)}>
                  {t('treinoEscala.ouvirTrecho')}
                </button>
              )}
              <button type="button" className={button} disabled={listening}
                onClick={() => { if (finishIfLast(scoreSkip(score), performance.now())) microphone.stop(); }}>
                {t('treinoEscala.proxima')}
              </button>
            </>
          )}
          <button type="button" className={button} onClick={() => restart()}>{t('treinoEscala.reiniciar')}</button>
          <button type="button" className={button} aria-pressed={bracoOrder === 'inverted'} title={t('treinoEscala.inverterBracoDica')}
            onClick={() => setBracoOrder(bracoOrder === 'inverted' ? 'standard' : 'inverted')}>{t('treinoEscala.inverterBraco')}</button>
        </div>
        </div>
      </div>
    </dialog>
  );
}
