import { useRef, useState } from 'react';
import { InstrumentSelector } from '../../components/InstrumentSelector';
import { MicrophoneControl } from '../../components/MicrophoneControl';
import { midiToNoteName } from '../../engine/chordCalculator';
import { frequencyToMidi, midiToFrequency } from '../../engine/pitchDetect';
import { createPitchSmoother, type SmoothedPitch } from '../../engine/pitchSmoothing';
import type { Instrument, Tuning } from '../../engine/types';
import { useLocalPitch } from '../../hooks/useLocalPitch';
import { useIdioma, useT } from '../../i18n';

interface Props {
  selectedInstrument: Instrument;
  selectedTuning: Tuning;
  onInstrumentChange: (instrument: Instrument) => void;
  onTuningChange: (tuning: Tuning) => void;
  onCustomTuningChange: (strings: number[]) => void;
}

export function Afinador(props: Props) {
  const t = useT();
  const locale = useIdioma();
  const { strings } = props.selectedTuning;
  const [reading, setReading] = useState<SmoothedPitch | null>(null);
  const [manualString, setManualString] = useState<number | null>(null);
  // Como nos afinadores de celular: a nota que mais apareceu no último meio segundo.
  const smoother = useRef(createPitchSmoother());
  const pitch = useLocalPitch((value, time) => setReading(smoother.current.push(value, time)));
  const microphone = { ...pitch, start: () => { smoother.current.reset(); setReading(null); return pitch.start(); } };
  // Com o microfone parado não sobra leitura velha na tela.
  const shown = pitch.status === 'listening' ? reading : null;

  const frequency = shown?.frequency ?? null;
  const midi = frequency === null ? null : frequencyToMidi(frequency);
  const note = shown?.note ?? null;
  const nearest = midi === null ? null : strings.reduce((best, open, index) =>
    Math.abs(midi - open) < Math.abs(midi - strings[best]) ? index : best, 0);
  // Longe de qualquer corda, nenhuma é destacada e o desvio vale para a nota tocada.
  const closest = nearest !== null && midi !== null && Math.abs(midi - strings[nearest]) <= 1 ? nearest : null;
  const target = manualString ?? closest;
  const reference = manualString !== null ? strings[manualString] : note;
  const cents = midi === null || reference === null ? null : Math.round((midi - reference) * 100);
  const position = cents === null ? 50 : Math.min(100, Math.max(0, 50 + cents));
  const noteWithOctave = (pitch: number) => `${midiToNoteName(pitch, false)}${Math.floor(pitch / 12) - 1}`;
  const stringLabel = (index: number) => t('afinador.corda', {
    numero: strings.length - index, nota: noteWithOctave(strings[index]),
  });

  return (
    <div className="grid min-w-0 gap-4 p-2 sm:p-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <InstrumentSelector
        {...props}
        onInstrumentChange={instrument => { setManualString(null); props.onInstrumentChange(instrument); }}
        onTuningChange={tuning => { setManualString(null); props.onTuningChange(tuning); }}
      />
      <section className="bevel-out order-first grid min-w-0 gap-4 bg-[#ece9d8] p-3 sm:p-4 lg:order-none">
        <MicrophoneControl {...microphone} />
        <div className="bevel-in grid min-w-0 gap-2 bg-white p-3 text-center">
          <p className="text-xs text-gray-700">{t('afinador.toqueUmaCorda')}</p>
          <p className="min-h-9 text-3xl font-bold tabular-nums">{note === null ? '…' : noteWithOctave(note)}</p>
          <p className="min-h-5 text-sm tabular-nums">
            {frequency !== null && t('afinador.hertz', { valor: frequency.toLocaleString(locale, { maximumFractionDigits: 2 }) })}
          </p>
          <div aria-hidden="true" className="relative mx-2 h-5 border-b-2 border-[#808080]">
            <span className="absolute inset-y-0 left-1/2 w-px bg-[#808080]" />
            {cents !== null && (
              <span
                style={{ left: `${position}%` }}
                className={`absolute inset-y-0 w-1 -translate-x-1/2 transition-[left] duration-150 ease-out motion-reduce:transition-none ${shown?.held ? 'opacity-50 ' : ''}${Math.abs(cents) <= 5 ? 'bg-[#227524]' : 'bg-[#316ac5]'}`}
              />
            )}
          </div>
          <div aria-hidden="true" className="flex justify-between text-xs tabular-nums"><span>−50</span><span>0</span><span>+50</span></div>
          <p className="min-h-5 text-sm font-bold tabular-nums">
            {cents !== null && t('afinador.cents', { valor: cents.toLocaleString(locale, { signDisplay: 'exceptZero' }) })}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {strings.map((_, index) => (
            <span key={index} className={`border px-2 py-1 text-xs ${index === closest ? 'border-[#316ac5] bg-[#316ac5] font-bold text-white' : 'border-gray-400 bg-white'}`}>
              {stringLabel(index)}
            </span>
          ))}
        </div>
        {closest !== null && <p className="sr-only">{t('afinador.maisProxima', { corda: stringLabel(closest) })}</p>}
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-0 flex-col gap-1 text-xs font-bold">
            {t('afinador.cordaAlvo')}
            <select
              className="bevel-in min-h-9 max-w-full bg-white px-2"
              value={manualString ?? ''}
              onChange={event => setManualString(event.target.value === '' ? null : Number(event.target.value))}
            >
              <option value="">{t('afinador.automatica')}</option>
              {strings.map((_, index) => <option key={index} value={index}>{stringLabel(index)}</option>)}
            </select>
          </label>
          <button
            type="button"
            disabled={target === null}
            onClick={() => { if (target !== null) microphone.playReference(midiToFrequency(strings[target])); }}
            className="bevel-out min-h-9 border border-gray-400 bg-[#ece9d8] px-3 py-1 text-xs font-bold hover:bg-white disabled:opacity-60"
          >
            {t('microfone.ouvir')}
          </button>
        </div>
      </section>
    </div>
  );
}
