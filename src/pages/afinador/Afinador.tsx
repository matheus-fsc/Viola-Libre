import { useRef, useState } from 'react';
import { InstrumentSelector } from '../../components/InstrumentSelector';
import { MicrophoneControl } from '../../components/MicrophoneControl';
import { midiToNoteName } from '../../engine/chordCalculator';
import { AudioEngine } from '../../engine/AudioEngine';
import {
  chaveDaAfinacao, frequenciaAlvo, gravarReferencia, lerReferencia, LA_PADRAO, maisPerto, notasDaOrdem, paraPadrao, type Referencia,
} from '../../engine/alvosDoAfinador';
import { frequencyToMidi } from '../../engine/pitchDetect';
import { createPitchSmoother, type SmoothedPitch } from '../../engine/pitchSmoothing';
import type { Instrument, Tuning } from '../../engine/types';
import { criarHistorico, type NotaEscutada } from '../../engine/historicoDoAfinador';
import { useLocalPitch } from '../../hooks/useLocalPitch';
import { useIdioma, useT } from '../../i18n';
import { LinhaDoTempo } from './LinhaDoTempo';
import { ModoSimples } from './ModoSimples';
import { ReferenciaDoAfinador } from './ReferenciaDoAfinador';

type Modo = 'simples' | 'avancado';
const CHAVE_MODO = 'viola_afinador_modo';
/** Quanto tempo a corda precisa ficar no ponto para ganhar o visto. */
const ESTAVEL_MS = 500;
/** Duração da nota de referência, e a sobra até o aparelho calar de vez. */
const SOM_S = 1.6;
const SOBRA_MS = 350;

function lerModo(): Modo {
  try { return localStorage.getItem(CHAVE_MODO) === 'avancado' ? 'avancado' : 'simples'; } catch { return 'simples'; }
}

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
  const [modo, setModo] = useState<Modo>(lerModo);
  const trocarModo = (novo: Modo) => {
    setModo(novo);
    try { localStorage.setItem(CHAVE_MODO, novo); } catch { /* vale só na sessão */ }
  };
  const [historico] = useState(criarHistorico);
  const [notas, setNotas] = useState<NotaEscutada[]>([]);
  /** A última frequência que chegou do microfone, antes da votação. */
  const [bruta, setBruta] = useState<number | null>(null);
  // Guarda a nota, e não só a corda: numa ordem oitavada a grossa e a fina ganham o visto separadas.
  const [afinadas, setAfinadas] = useState<ReadonlySet<string>>(new Set());
  const noPonto = useRef<{ qual: string; desde: number } | null>(null);
  const [referencia, setReferencia] = useState<Referencia>(lerReferencia);
  const { la } = referencia;
  const instrumento = props.selectedInstrument.id;
  const chave = chaveDaAfinacao(instrumento, strings);
  const desvios = referencia.desvios[chave] ?? [];
  const desvioDa = (corda: number) => desvios[corda] ?? 0;
  const notasDa = (corda: number) => notasDaOrdem(instrumento, corda, strings[corda]);
  /** A corda a que uma nota pertence, para o histórico medir o desvio a partir do alvo dela. */
  const cordaDaNota = (nota: number) => {
    if (manualString !== null && notasDa(manualString).includes(nota)) return manualString;
    return strings.findIndex((_, i) => notasDa(i).includes(nota));
  };
  const mudarReferencia = (nova: Referencia) => {
    setReferencia(nova);
    gravarReferencia(nova);
    setAfinadas(new Set());
  };

  const pitch = useLocalPitch((value, time) => {
    // Daqui para a frente tudo é medido como se o Lá fosse 440.
    const padrao = value === null ? null : paraPadrao(value, la);
    const suave = smoother.current.push(padrao, time);
    setReading(suave);
    setBruta(padrao);
    const corda = suave ? cordaDaNota(suave.note) : -1;
    const desvio = corda >= 0 ? desvioDa(corda) : 0;
    const mudou = historico.anotar(
      padrao === null ? null : padrao * 2 ** (-desvio / 1200),
      suave && { ...suave, cents: suave.cents - desvio },
      time,
    );
    if (mudou) setNotas(historico.notas());

    const soando = suave && !suave.held ? suave.note + suave.cents / 100 : null;
    if (manualString === null || soando === null) {
      noPonto.current = null;
      return;
    }
    const nota = maisPerto(notasDa(manualString), soando);
    const qual = `${manualString}:${nota}`;
    if (Math.abs(soando - nota - desvioDa(manualString) / 100) > 0.05) noPonto.current = null;
    else if (noPonto.current?.qual !== qual) noPonto.current = { qual, desde: time };
    else if (time - noPonto.current.desde >= ESTAVEL_MS && !afinadas.has(qual)) setAfinadas(new Set([...afinadas, qual]));
  });
  const microphone = { ...pitch, start: () => { smoother.current.reset(); setReading(null); return pitch.start(); } };
  const pedido = useRef(0);
  /** Toca a corda com o som das cifras. `par`: as duas cordas da ordem, como a mão faz. */
  const tocar = async (corda: number, nota: number, par = false) => {
    const este = ++pedido.current;
    const frequencias = (par ? notasDa(corda) : [nota]).map(n => frequenciaAlvo(n, la, desvioDa(corda)));
    const engine = AudioEngine.getInstance();
    const pronto = await engine.prepare().catch(() => false);
    // Outra corda foi tocada enquanto as amostras baixavam.
    if (este !== pedido.current) return;
    // Sem rede não há amostra: o tom puro resolve.
    if (!pronto) { pitch.playReference(frequencias[0], 1.4); return; }
    pitch.silenciar(SOM_S * 1000 + SOBRA_MS);
    frequencias.forEach((f, i) => engine.playNote(f, SOM_S, i * 0.04));
  };
  const recomecar = () => { setManualString(null); setAfinadas(new Set()); };
  const escolherCorda = (indice: number) => {
    setManualString(indice);
    // O toque é o gesto que o navegador exige para abrir o microfone e para tocar som.
    if (pitch.status !== 'listening' && pitch.status !== 'requesting') void microphone.start();
    void tocar(indice, strings[indice], true);
  };
  // Com o microfone parado não sobra leitura velha na tela.
  const shown = pitch.status === 'listening' ? reading : null;

  // O mostrador volta para os Hz de verdade; a nota fica na escala da referência.
  const frequency = shown === null ? null : shown.frequency * la / LA_PADRAO;
  const midi = shown === null ? null : frequencyToMidi(shown.frequency);
  const note = shown?.note ?? null;
  const alvoDa = (corda: number, soando: number) => maisPerto(notasDa(corda), soando) + desvioDa(corda) / 100;
  const nearest = midi === null ? null : strings.reduce((best, _, index) =>
    Math.abs(midi - alvoDa(index, midi)) < Math.abs(midi - alvoDa(best, midi)) ? index : best, 0);
  // Longe de qualquer corda, nenhuma é destacada e o desvio vale para a nota tocada.
  const closest = nearest !== null && midi !== null && Math.abs(midi - alvoDa(nearest, midi)) <= 1 ? nearest : null;
  const target = manualString ?? closest;
  // Na busca automática, uma corda com ajuste próprio vale pelo alvo dela, não pela nota cheia.
  const reference = midi === null ? null
    : manualString !== null ? alvoDa(manualString, midi)
    : closest !== null && desvioDa(closest) !== 0 && Math.abs(midi - alvoDa(closest, midi)) <= 0.5 ? alvoDa(closest, midi)
    : note;
  const cents = midi === null || reference === null ? null : Math.round((midi - reference) * 100);
  const position = cents === null ? 50 : Math.min(100, Math.max(0, 50 + cents));
  const noteWithOctave = (pitch: number) => `${midiToNoteName(pitch, false)}${Math.floor(pitch / 12) - 1}`;
  const stringLabel = (index: number) => t('afinador.corda', {
    numero: strings.length - index, nota: noteWithOctave(strings[index]),
  });

  const frequencia = (valor: number) => t('afinador.hertz', { valor: valor.toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) });
  const comCents = (valor: number) => `${noteWithOctave(Math.round(valor))} ${Math.round((valor - Math.round(valor)) * 100).toLocaleString(locale, { signDisplay: 'exceptZero' })}`;

  const abas = (
    <div role="group" aria-label={t('afinador.modo')} className="grid grid-cols-2 gap-1 pele:rounded-[14px] pele:bg-[var(--vp)] pele:p-1">
      {(['simples', 'avancado'] as const).map(m => (
        <button
          key={m}
          type="button"
          aria-pressed={modo === m}
          onClick={() => trocarModo(m)}
          className={`min-h-11 cursor-pointer border border-gray-400 text-sm font-bold pele:rounded-[10px] pele:border-0 ${modo === m ? 'bg-[#316ac5] text-white pele:bg-[var(--vm)]! pele:text-[var(--vn)]' : 'bg-[#ece9d8] text-black hover:bg-white pele:bg-transparent! pele:text-[var(--vs)]'}`}
        >
          {t(`afinador.${m}`)}
        </button>
      ))}
    </div>
  );

  if (modo === 'simples') {
    return (
      <div className="pele-toque mx-auto grid w-full min-w-0 max-w-xl gap-3 p-2 sm:p-4 pele:p-3">
        {abas}
        <ModoSimples
          instrumento={props.selectedInstrument}
          afinacao={props.selectedTuning}
          onInstrumento={i => { recomecar(); props.onInstrumentChange(i); }}
          onAfinacao={a => { recomecar(); props.onTuningChange(a); }}
          alvo={manualString}
          notaAlvo={manualString === null ? null : midi === null ? strings[manualString] : maisPerto(notasDa(manualString), midi)}
          aviso={la !== LA_PADRAO ? t('afinador.foraDoPadrao', { la }) : desvios.some(d => d !== 0) ? t('afinador.foraDoPadraoCorda') : null}
          onNota={(corda, nota) => void tocar(corda, nota)}
          cents={manualString === null ? null : cents}
          notaOuvida={note}
          afinadas={afinadas}
          semMicrofone={pitch.status === 'denied' || pitch.status === 'unavailable'}
          nomeDaNota={noteWithOctave}
          onCorda={escolherCorda}
        />
        {manualString !== null && <div className="bevel-out bg-[#ece9d8] p-3"><MicrophoneControl {...microphone} /></div>}
      </div>
    );
  }

  return (
    <div className="pele-toque grid min-w-0 gap-4 p-2 sm:p-4 pele:gap-3 pele:p-3 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <div className="order-first lg:col-span-2">{abas}</div>
      <InstrumentSelector
        {...props}
        onInstrumentChange={instrument => { recomecar(); props.onInstrumentChange(instrument); }}
        onTuningChange={tuning => { recomecar(); props.onTuningChange(tuning); }}
      />
      <section className="bevel-out order-first grid min-w-0 gap-4 bg-[#ece9d8] p-3 sm:p-4 lg:order-none">
        <MicrophoneControl {...microphone} />
        <div className="bevel-in grid min-w-0 gap-2 bg-white p-3 text-center">
          <p className="text-xs text-gray-700">{t('afinador.toqueUmaCorda')}</p>
          <p className="min-h-9 text-3xl font-bold tabular-nums pele:min-h-[72px] pele:text-[64px] pele:leading-[72px] pele:text-[var(--pele-azul)]">{note === null ? '…' : noteWithOctave(note)}</p>
          <p className="min-h-5 text-sm tabular-nums">
            {frequency !== null && t('afinador.hertz', { valor: frequency.toLocaleString(locale, { maximumFractionDigits: 2 }) })}
          </p>
          <div aria-hidden="true" className="relative mx-2 h-5 pele:h-9 border-b-2 border-[#808080]">
            <span className="absolute inset-y-0 left-1/2 w-px bg-[#808080]" />
            {cents !== null && (
              <span
                style={{ left: `${position}%` }}
                className={`absolute inset-y-0 w-1 pele:w-1.5 -translate-x-1/2 transition-[left] duration-150 ease-out motion-reduce:transition-none ${shown?.held ? 'opacity-50 ' : ''}${Math.abs(cents) <= 5 ? 'bg-[#227524]' : 'bg-[#316ac5]'}`}
              />
            )}
          </div>
          <div aria-hidden="true" className="flex justify-between text-xs tabular-nums"><span>−50</span><span>0</span><span>+50</span></div>
          <p className="min-h-5 text-sm font-bold tabular-nums">
            {cents !== null && t('afinador.cents', { valor: cents.toLocaleString(locale, { signDisplay: 'exceptZero' }) })}
          </p>
        </div>
        {/* O que chegou e o que o afinador concluiu, lado a lado: quando discordam, dá para ver por quê. */}
        <dl className="m-0 grid grid-cols-2 gap-2 text-center tabular-nums">
          <div className="bevel-in min-w-0 bg-white p-2">
            <dt className="text-xs text-gray-700">{t('afinador.agoraChegou')}</dt>
            <dd className="m-0 text-base font-bold">{bruta === null || pitch.status !== 'listening' ? t('afinador.nada') : comCents(frequencyToMidi(bruta))}</dd>
            <dd className="m-0 min-h-4 text-xs text-gray-700">{bruta !== null && pitch.status === 'listening' && frequencia(bruta * la / LA_PADRAO)}</dd>
          </div>
          <div className="bevel-in min-w-0 bg-white p-2">
            <dt className="text-xs text-gray-700">{t('afinador.agoraVale')}</dt>
            <dd className="m-0 text-base font-bold">{shown === null ? t('afinador.nada') : comCents(shown.note + shown.cents / 100)}</dd>
            <dd className="m-0 min-h-4 text-xs text-gray-700">{shown !== null && t('afinador.confianca', { pct: Math.round(shown.confidence * 100) })}</dd>
          </div>
        </dl>
        <LinhaDoTempo
          historico={historico}
          notas={notas}
          ouvindo={pitch.status === 'listening'}
          nomeDaNota={noteWithOctave}
          onLimpar={() => { historico.limpar(); setNotas([]); }}
        />
        <div className="flex flex-wrap gap-1.5 pele:grid pele:grid-cols-3">
          {strings.map((_, index) => (
            <span key={index} className={`border px-2 py-1 text-xs pele:flex pele:min-h-10 pele:items-center pele:justify-center pele:rounded-[10px] pele:text-sm ${index === closest ? 'border-[#316ac5] bg-[#316ac5] font-bold text-white' : 'border-gray-400 bg-white'}`}>
              {stringLabel(index)}
            </span>
          ))}
        </div>
        <ReferenciaDoAfinador
          la={la}
          desvios={strings.map((_, i) => desvioDa(i))}
          cordas={strings.map((midiDaCorda, i) => ({ rotulo: stringLabel(i), hertz: frequenciaAlvo(midiDaCorda, la, desvioDa(i)) }))}
          onLa={novo => mudarReferencia({ ...referencia, la: novo })}
          onDesvio={(corda, valor) => mudarReferencia({
            ...referencia,
            desvios: { ...referencia.desvios, [chave]: strings.map((_, i) => (i === corda ? valor : desvioDa(i))) },
          })}
          onRestaurar={() => mudarReferencia({ la: LA_PADRAO, desvios: Object.fromEntries(Object.entries(referencia.desvios).filter(([k]) => k !== chave)) })}
        />
        {closest !== null && <p className="sr-only">{t('afinador.maisProxima', { corda: stringLabel(closest) })}</p>}
        <div className="flex flex-wrap items-end gap-2 pele:[&>*]:flex-1">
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
            onClick={() => { if (target !== null) void tocar(target, strings[target], true); }}
            className="bevel-out min-h-9 border border-gray-400 bg-[#ece9d8] px-3 py-1 text-xs font-bold hover:bg-white disabled:opacity-60"
          >
            {t('microfone.ouvir')}
          </button>
        </div>
      </section>
    </div>
  );
}
