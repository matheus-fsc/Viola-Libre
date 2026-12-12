import { beatProgress } from '../../engine/scrollTimeline';
import type { Tuning, Voicing } from '../../engine/types';
import { chordProgress, currentChordSeconds, type chordStripAtTime } from '../../engine/upcomingChords';
import { noteValueForDuration } from '../../engine/noteValue';
import { NoteValueIcon } from '../../components/NoteValueIcon';
import { useAnimacoesDesligadas } from '../../stores/useDesempenhoStore';
import { MiniFretboard } from '../../components/MiniFretboard';
import { useT } from '../../i18n';
import { useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from 'react';
import { ChevronsUp } from 'lucide-react';
import { chordNameFit } from '../../engine/chordNameFit';
import { usePainelColante } from '../../hooks/usePainelColante';

/** Blocos da barra sem BPM para contar tempos. Com BPM, é um bloco por tempo do acorde. */
const PROGRESS_STEPS = 10;
const MAX_BEAT_BLOCKS = 16;

export function SyncedChordsPanel({ visible, onToggle, strip, tuning, voicings, bpm, degreeOf, frameRef, beats = [], mostrarAcordes = true, rodape }: {
  /** Falso com a rolagem parada: a coluna fica só com o player fixado. */
  mostrarAcordes?: boolean;
  /** Player fixado pelo pin, encaixado embaixo dos acordes. */
  rodape?: ReactNode;
  beats?: readonly number[];
  visible: boolean;
  onToggle(): void;
  strip: ReturnType<typeof chordStripAtTime>;
  tuning: Tuning;
  voicings: Record<string, Voicing | null>;
  /** Para desenhar a figura rítmica de cada acorde. Sem BPM, não há figura. */
  bpm: number | null;
  /** Com a preferência de graus: o grau do acorde no tom da tela. O nome segue pequeno embaixo. */
  degreeOf?: (name: string) => string | null;
  /** Preenchido pelo painel: o laço da rolagem chama a cada quadro, logo depois de mover a página, com o tempo da música. */
  frameRef?: MutableRefObject<((time: number) => void) | null>;
}) {
  const t = useT();
  const reduced = useAnimacoesDesligadas();
  // Cola no topo como o painel esquerdo. Colar mais abaixo (15% da tela) não cabia com
  // acordes, vídeo e reprodutor juntos, e cada troca de acorde que mudava a altura
  // recalculava o topo: a coluna saltava no meio da música.
  const { ref: slotRef, top: topColante } = usePainelColante<HTMLElement>();
  const barRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<(time: number) => void>(() => {});
  // Direção da troca: avançar desliza da direita, voltar (busca para trás) desliza da esquerda.
  const chordKey = strip.current?.startTime ?? -1;
  const [shown, setShown] = useState({ key: chordKey, direction: 0 });
  if (shown.key !== chordKey) setShown({ key: chordKey, direction: chordKey > shown.key ? 1 : -1 });
  // Coluna colante por CSS (sticky), como o painel esquerdo: o navegador a move no mesmo
  // quadro da rolagem. Antes um translateY escrito no evento de scroll chegava um quadro
  // atrasado e a coluna andava aos trancos. O laço da rolagem só pede a barra de progresso.
  useLayoutEffect(() => {
    const frame = (time: number) => progressRef.current(time);
    if (frameRef) frameRef.current = frame;
    return () => { if (frameRef?.current === frame) frameRef.current = null; };
  }, [frameRef]);

  const { previous, current, next, afterNext, startsIn } = strip;
  const remainingBeats = next && startsIn !== null && beats.length > 1
    ? Math.max(0, Math.ceil(beatProgress(next.startTime, beats) - beatProgress(next.startTime - startsIn, beats))) : null;
  const waitLabel = startsIn === null ? '' : t('cifra.acordesEmSegundos', { s: Math.ceil(startsIn) });
  const beatLabel = remainingBeats === null ? '' : t('cifra.acordesEmTempos', { n: remainingBeats });
  const currentSeconds = currentChordSeconds(current, next);
  const figures = [
    previous && current ? noteValueForDuration(current.startTime - previous.startTime, bpm) : null,
    currentSeconds === null ? null : noteValueForDuration(currentSeconds, bpm),
    next && afterNext ? noteValueForDuration(afterNext.startTime - next.startTime, bpm) : null,
  ];
  // Antes do primeiro acorde, o lugar do atual mostra a introdução, com figura e barra até o primeiro.
  const intro = !current && next !== null && next.startTime > 0;
  const beatBlocks = figures[1] ? Math.min(MAX_BEAT_BLOCKS, Math.max(1, Math.round(figures[1].beats))) : PROGRESS_STEPS;
  // A barra é escrita direto no DOM a cada quadro, no relógio do laço: um re-render por quadro pesaria,
  // e o tique de 250 ms do relógio faria a barra andar aos trancos.
  useLayoutEffect(() => {
    let applied = -1;
    const apply = (time: number) => {
      const bar = barRef.current;
      const p = chordProgress(current, next, time, reduced ? beatBlocks : 0);
      if (!bar || p === null || p === applied) return;
      applied = p;
      bar.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
    };
    progressRef.current = apply;
    // Parado (pausa, busca), o quadro não vem: o tempo sai do que o render já sabe.
    if (next && startsIn !== null) apply(next.startTime - startsIn);
  }, [current, next, startsIn, reduced, visible, beatBlocks]);
  const largo = (visible && mostrarAcordes) || !!rodape;
  return (
    <aside ref={slotRef} style={{ top: topColante }} className={`synced-chords-panel sticky self-start shrink-0 min-w-0 ${largo ? 'w-64' : 'w-36'}`}>
      <div className="flex flex-col gap-2">
        {mostrarAcordes && (
          <section className="overflow-hidden rounded-t-[4px] shadow-[0_1px_0_#fff]">
            {/* Cabeçalho de painel de tarefas, igual ao da esquerda: recolher fica no botão redondo. */}
            <button type="button" onClick={onToggle} aria-expanded={visible}
              title={t(visible ? 'cifra.acordesPainelOcultar' : 'cifra.acordesPainelMostrar')}
              className="group flex w-full items-center gap-1 bg-[linear-gradient(to_right,#ffffff_0%,#c6d3f7_100%)] py-1 pl-2 pr-1 text-left">
              <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-[#215dc6] group-hover:text-[#428eff]">{t('cifra.acordesPainelTitulo')}</span>
              <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full border border-[#8daae8] bg-white text-[#215dc6] shadow-[inset_0_-2px_2px_rgba(141,170,232,0.45)] group-hover:text-[#428eff]">
                <ChevronsUp size={10} strokeWidth={3} aria-hidden className={`transition-transform duration-200 motion-reduce:transition-none ${visible ? '' : 'rotate-180'}`} />
              </span>
            </button>
            {visible && (
              <div className="overflow-hidden border-x border-b border-white bg-[#d6dff7] p-2">
                <div key={shown.key}
                  className={`grid grid-cols-[1fr_1.25fr_1fr] gap-1.5 items-start ${shown.direction > 0 ? 'synced-chords-forward' : shown.direction < 0 ? 'synced-chords-back' : ''}`}>
                  {([['cifra.acordesAnterior', strip.previous], ['cifra.acordesAtual', strip.current],
                    ['cifra.acordesProximo', strip.next]] as const).map(([label, chord], index) => {
                    const voicing = chord ? voicings[chord.name] : null;
                    const atual = index === 1;
                    return (
                      <div key={label} style={{ containerType: 'inline-size' }}
                        className={`synced-chords-slot min-w-0 text-center rounded-[3px] px-1 pb-1 pt-0.5 ${atual
                          ? 'bg-white border border-[#8daae8] shadow-[0_1px_3px_rgba(33,93,198,0.3)]'
                          : 'opacity-50'}`}>
                        <h3 className={`text-[9px] font-bold uppercase tracking-wide ${atual ? 'text-[#215dc6]' : 'text-[#4a5f8c]'}`}>{t(label)}</h3>
                        {atual && intro && (
                          <div className="font-mono text-sm font-bold text-[#002fa7] break-words min-h-7">{t('cifra.acordesIntro')}</div>
                        )}
                        {chord && (
                          <>
                            <div className={`font-mono text-[#002fa7] min-h-7 ${atual ? 'font-bold' : ''}`}
                              style={chordNameFit(degreeOf?.(chord.name) ?? chord.name, atual ? 18 : 14)}>
                              {degreeOf?.(chord.name) ?? chord.name}
                            </div>
                            {degreeOf?.(chord.name) && (
                              <div className="font-mono text-gray-600 -mt-1" style={chordNameFit(chord.name, 10)}>{chord.name}</div>
                            )}
                            {voicing && (
                              <div className="w-full [&>svg]:w-full [&>svg]:h-auto">
                                <MiniFretboard voicing={voicing} tuning={tuning} />
                              </div>
                            )}
                          </>
                        )}
                        {figures[index] && (chord || (atual && intro)) && (
                          <NoteValueIcon value={figures[index]} className="mt-1 text-gray-800" />
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* Fora da fileira que desliza: a barra não anda de lado junto com os acordes. */}
                {/* Vai do atual ao próximo, embaixo dos dois: o que enche é a espera pela troca. */}
                {next && startsIn !== null && (
                  <div className="grid grid-cols-[1fr_1.25fr_1fr] gap-1.5 mt-2">
                    <div className="col-start-2 col-span-2 min-w-0">
                      <div role="progressbar" aria-label={t('cifra.acordesBarraRotulo')}
                        aria-valuetext={[waitLabel, beatLabel].filter(Boolean).join(", ")}
                        className="bevel-in relative h-3.5 bg-white border border-gray-400 p-px">
                        <div ref={barRef} className="synced-chords-progress h-full"
                          style={{ clipPath: 'inset(0 100% 0 0)', '--beats': beatBlocks } as CSSProperties} />
                        {/* Os quadrados tracejados aparecem antes de encher: o olho conta quantos tempos o acorde dura.
                            Sem figura (sem BPM) não há tempos de verdade para desenhar. */}
                        {figures[1] && (
                          <div aria-hidden className="absolute inset-px flex pointer-events-none">
                            {Array.from({ length: beatBlocks }, (_, i) => (
                              <div key={i} className={`flex-1 border border-dashed border-black/60 ${i ? '-ml-px' : ''}`} />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-[#33415c] mt-0.5 text-right truncate">
                        {waitLabel}{beatLabel && ` (${beatLabel})`} {' '}{t('cifra.acordesAte', { acorde: degreeOf?.(next.name) ?? next.name })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
        {rodape}
      </div>
    </aside>
  );
}
