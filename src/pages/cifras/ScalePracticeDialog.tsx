import { useEffect, useId, useRef, useState } from 'react';
import { MicrophoneControl } from '../../components/MicrophoneControl';
import { midiToNoteName } from '../../engine/chordCalculator';
import { midiToFrequency } from '../../engine/pitchDetect';
import { createPitchSmoother } from '../../engine/pitchSmoothing';
import {
  keyUsesFlats, matchesPracticeNote, pitchClass, PITCH_HOLD_MS, PRACTICE_FRETS, practiceSequence,
  scaleIntervals, type ScaleDirection,
} from '../../engine/scalePractice';
import type { Tuning } from '../../engine/types';
import { useLocalPitch } from '../../hooks/useLocalPitch';
import { useVisualizationStore } from '../../stores/useVisualizationStore';
import { useT } from '../../i18n';

interface Props {
  tonic: number;
  keyName: string;
  minor: boolean;
  tuning: Tuning;
  onClose: () => void;
}

const frets = Array.from({ length: PRACTICE_FRETS + 1 }, (_, fret) => fret);
const button = 'bevel-out min-h-9 border border-gray-400 bg-[#ece9d8] px-3 py-1 text-xs font-bold hover:bg-white disabled:opacity-60';

export function ScalePracticeDialog({ tonic, keyName, minor, tuning, onClose }: Props) {
  const t = useT();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [direction, setDirection] = useState<ScaleDirection>('ascending');
  const [pentatonic, setPentatonic] = useState(false);
  const [sequence, setSequence] = useState(() =>
    practiceSequence(tuning.strings, tonic, scaleIntervals(minor, false), 'ascending'));
  const [step, setStep] = useState(0);
  const [hits, setHits] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  // Ordem própria do braço: inverter aqui não mexe nos diagramas de acorde da cifra.
  const bracoOrder = useVisualizationStore(state => state.bracoOrder);
  const setBracoOrder = useVisualizationStore(state => state.setBracoOrder);
  const rows = tuning.strings.map((open, index) => ({ open, index }));
  if (bracoOrder === 'inverted') rows.reverse();
  const stable = useRef<{ since: number; last: number; note: number } | null>(null);

  const finished = step >= sequence.length;
  const target = sequence[step];
  const degrees = new Set(scaleIntervals(minor, pentatonic).map(interval => pitchClass(tonic + interval)));
  const useFlats = keyUsesFlats(tonic, minor, keyName);
  const noteName = (midi: number) => midiToNoteName(midi, useFlats);
  const noteWithOctave = (midi: number) => `${noteName(midi)}${Math.floor(midi / 12) - 1}`;

  const advance = (verified: boolean, time: number) => {
    const start = startedAt ?? time;
    if (startedAt === null) setStartedAt(start);
    if (verified) setHits(hits + 1);
    setStep(step + 1);
    const finishedRound = step + 1 === sequence.length;
    if (finishedRound) setElapsed(Math.floor((time - start) / 1000));
    return finishedRound;
  };

  // Mesma votação do afinador, com janela menor para o exercício responder rápido.
  const smoother = useRef(createPitchSmoother({ windowMs: 300 }));
  const microphone = useLocalPitch((frequency, time) => {
    const reading = smoother.current.push(frequency, time);
    if (!reading || reading.held || finished || !matchesPracticeNote(reading.note + reading.cents / 100, target)) {
      stable.current = null;
      return;
    }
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
      if (advance(true, time)) return 'stop';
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

  const restart = (nextDirection: ScaleDirection, nextPentatonic: boolean) => {
    setDirection(nextDirection);
    setPentatonic(nextPentatonic);
    setSequence(practiceSequence(tuning.strings, tonic, scaleIntervals(minor, nextPentatonic), nextDirection));
    setStep(0);
    setHits(0);
    setStartedAt(null);
    setElapsed(0);
    stable.current = null;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => event.stopPropagation()}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto rounded-t-lg border-[3px] border-[#0058e6] bg-[#ece9d8] text-black shadow-2xl backdrop:bg-black/60"
    >
      <div className="winxp-gradient-blue flex items-center justify-between gap-2 px-2 py-1 text-white">
        <h2 id={titleId} className="font-mono text-sm font-bold">{t('treinoEscala.titulo')}</h2>
        <button type="button" autoFocus onClick={onClose} aria-label={t('comum.fechar')} className="min-h-8 min-w-8 rounded border border-white bg-[#b32e17] font-bold">
          ×
        </button>
      </div>
      <div className="grid min-w-0 gap-3 p-2 sm:p-4">
        <p className="text-sm font-bold">{t('treinoEscala.tomAfinacao', { tom: keyName, afinacao: tuning.name })}</p>
        <div className="grid grid-cols-2 gap-2 text-xs font-bold">
          <label className="grid min-w-0 gap-1">
            {t('treinos.tipoDeEscala')}
            <select className="bevel-in min-h-9 w-full bg-white px-1" value={String(pentatonic)}
              onChange={event => restart(direction, event.target.value === 'true')}>
              <option value="false">{t(minor ? 'treinoEscala.menor' : 'treinoEscala.maior')}</option>
              <option value="true">{t('treinoEscala.pentatonica')}</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1">
            {t('treinoEscala.ordem')}
            <select className="bevel-in min-h-9 w-full bg-white px-1" value={direction}
              onChange={event => restart(event.target.value as ScaleDirection, pentatonic)}>
              <option value="ascending">{t('treinoEscala.ascending')}</option>
              <option value="descending">{t('treinoEscala.descending')}</option>
              <option value="random">{t('treinoEscala.random')}</option>
            </select>
          </label>
        </div>

        <div role="status" className="text-sm font-bold text-[#002fa7]">
          {finished ? t('treinoEscala.concluido') : t('treinoEscala.alvo', {
            nota: noteWithOctave(target), atual: step + 1, total: sequence.length,
          })}
        </div>

        <table aria-label={t('treinoEscala.braco')} className="w-full table-fixed border-collapse text-center font-mono text-[10px] sm:text-xs">
          <thead>
            <tr className="text-gray-700">
              {frets.map(fret => <th key={fret} scope="col" className="pb-1">{fret}</th>)}
            </tr>
          </thead>
          <tbody className="bg-[#8b5a2b]">
            {rows.map(({ open, index }) => (
              <tr key={index}>
                {frets.map(fret => {
                  const midi = open + fret;
                  const inScale = degrees.has(pitchClass(midi));
                  const isTarget = midi === target;
                  return (
                    <td key={fret} className={`relative h-7 border-r border-[#c5a37f] sm:h-8 ${fret === 0 ? 'border-r-2' : ''}`}>
                      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-[#e0bd8f]" />
                      {inScale && (
                        <span className={`relative inline-flex h-5 w-full max-w-7 items-center justify-center rounded-full ${isTarget ? 'bg-[#0058e6] font-bold text-white ring-1 ring-inset ring-white' : 'bg-[#fff7df] text-[#382210]'}`}>
                          <span className="sr-only">{isTarget && t('treinoEscala.alvoBraco')}{t('treinoEscala.cordaBraco', { numero: tuning.strings.length - index })}</span>
                          {noteName(midi)}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <p className="text-xs font-bold tabular-nums">
          {t('treinoEscala.placar', { acertos: hits, tempo: elapsed })}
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
          {!finished && (
            <>
              <button type="button" className={button} onClick={() => microphone.playReference(midiToFrequency(target))}>
                {t('microfone.ouvir')}
              </button>
              <button type="button" className={button} disabled={microphone.status === 'listening' || microphone.status === 'requesting'}
                onClick={() => { if (advance(false, performance.now())) microphone.stop(); }}>
                {t('treinoEscala.proxima')}
              </button>
            </>
          )}
          <button type="button" className={button} onClick={() => restart(direction, pentatonic)}>{t('treinoEscala.reiniciar')}</button>
          <button type="button" className={button} aria-pressed={bracoOrder === 'inverted'} title={t('treinoEscala.inverterBracoDica')}
            onClick={() => setBracoOrder(bracoOrder === 'inverted' ? 'standard' : 'inverted')}>{t('treinoEscala.inverterBraco')}</button>
        </div>
      </div>
    </dialog>
  );
}
