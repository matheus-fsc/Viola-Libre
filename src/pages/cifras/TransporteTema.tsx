/*
 * O rodapé da cifra com a rolagem ligada, no telefone com tema. É um player: progresso em cima,
 * cinco controles embaixo com o pausar no meio, e o que é de ensaio (loop, melodia, pulsos,
 * sincronia) atrás da engrenagem. A altura é sempre a mesma, com ou sem sincronia.
 */
import { useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight, AudioLines, CircleCheck, Flag, Hand, Minus, Pause, Plus, RotateCcw, RotateCw, Settings, SkipBack, X } from 'lucide-react';
import { Desdobra } from '../../components/Desdobra';
import { useRotuloDaConferencia } from '../../hooks/useConferencia';
import { useToqueFora } from '../../hooks/useToqueFora';
import { useT } from '../../i18n';
import type { TransporteProps } from './MobileCifraBar';

const PASSO_S = 5;
const MIN = 0.5;
const MAX = 2;

interface Props extends Omit<TransporteProps, 'melodia'> {
  /** Barra com as seções da música, quando há sincronia. Sem ela, um controle simples. */
  linha?: ReactNode;
  onIrPara(segundos: number): void;
  /** Voz e violão, só as partes que a gravação tem. */
  melodias: { id: string; rotulo: string; ativa: boolean; onToggle(): void }[];
  /** Trecho só de instrumento: quanto falta para a letra. */
  letraEm: string | null;
  /** Onde o loop começa e termina, em segundos. */
  loopTempos: { a?: number; b?: number };
}

function Linha({ rotulo, children }: { rotulo: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 border-b border-[var(--pele-risco)] py-1 last:border-b-0">
      <span className="min-w-0 text-sm font-bold text-[var(--pele-letra)]">{rotulo}</span>
      <span className="flex shrink-0 items-center gap-1.5">{children}</span>
    </div>
  );
}

function Chave({ rotulo, ligada, disabled, onClick }: { rotulo: string; ligada: boolean; disabled?: boolean; onClick(): void }) {
  return (
    <Linha rotulo={rotulo}>
      {/* A pílula vem de pele.css, a mesma das Preferências. */}
      <button type="button" role="switch" aria-checked={ligada} aria-label={rotulo} disabled={disabled} onClick={onClick}
        className={`relative shrink-0 cursor-pointer disabled:opacity-40 ${ligada ? 'bg-[var(--pele-acento)]' : 'bg-[var(--pele-borda)]'}`}>
        <span className="absolute" /><span className="absolute" />
      </button>
    </Linha>
  );
}

export function TransporteTema(p: Props) {
  const t = useT();
  const rotuloDaConferencia = useRotuloDaConferencia();
  const [painel, setPainel] = useState<'velocidade' | 'ajustes' | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  useToqueFora(raiz, painel !== null, () => setPainel(null));
  const alternar = (qual: 'velocidade' | 'ajustes') => setPainel(atual => (atual === qual ? null : qual));
  const vezes = `${p.mult.toFixed(1)}×`;
  const alterado = Math.abs(p.mult - 1) > 0.001;
  const mudar = (passo: number) => p.onMult(Math.min(MAX, Math.max(MIN, Math.round((p.mult + passo) * 10) / 10)));

  const lado = 'flex h-12 min-w-0 cursor-pointer items-center justify-center rounded-[14px] text-white active:bg-white/20';
  const claro = 'flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--pele-claro)] px-3 text-sm font-bold text-[var(--pele-azul)] active:bg-[var(--pele-claro)] disabled:opacity-40';
  const marca = (ligada: boolean) => `flex h-11 w-12 cursor-pointer items-center justify-center rounded-full text-base font-bold ${ligada ? 'bg-[var(--pele-azul)] text-white' : 'bg-[var(--pele-claro)] text-[var(--pele-azul)]'}`;
  const onde = [p.secao, p.letraEm, p.repeatLabel].filter(Boolean).join(' · ');
  const pausar = p.userSeeking ? t('cifra.barraAjustando') : t('cifra.barraPausarAria');
  const pct = (s: number) => `${p.total > 0 ? Math.min(100, (s / p.total) * 100) : 0}%`;

  return (
    <div ref={raiz} className="flex flex-col text-white">
      <Desdobra>{painel && (
        <section aria-label={t(painel === 'velocidade' ? 'cifra.velocidadeRolagem' : 'cifra.barraAjustes')}
          className="mx-2 mt-2 max-h-[46vh] overflow-y-auto rounded-[18px] bg-white px-4 py-2 text-[var(--pele-letra)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 text-base font-bold text-[var(--pele-azul)]">{t(painel === 'velocidade' ? 'cifra.velocidadeRolagem' : 'cifra.barraAjustes')}</h2>
            <button type="button" onClick={() => setPainel(null)} aria-label={t('cifra.barraFecharAjustes')} className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--pele-azul)] active:bg-[var(--pele-claro)]">
              <X size={20} aria-hidden />
            </button>
          </div>

          {painel === 'velocidade' ? (
            <div className="pb-2">
              <div className="flex items-center gap-3">
                <button type="button" className={claro} onClick={() => mudar(-0.1)} disabled={p.mult <= MIN} aria-label="−0,1"><Minus size={18} aria-hidden /></button>
                <input type="range" min={MIN} max={MAX} step={0.1} value={p.mult} onChange={e => p.onMult(Number(e.target.value))}
                  aria-label={t('cifra.velocidadeRolagem')} aria-valuetext={vezes} className="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--pele-acento)]" />
                <button type="button" className={claro} onClick={() => mudar(0.1)} disabled={p.mult >= MAX} aria-label="+0,1"><Plus size={18} aria-hidden /></button>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <strong className="text-xl tabular-nums text-[var(--pele-azul)]">{vezes}</strong>
                <button type="button" className={claro} onClick={() => p.onMult(1)} disabled={!alterado}>{t('cifra.barraVelocidadeNormalAria')}</button>
              </div>
            </div>
          ) : (
            <div>
              <Linha rotulo={t('cifra.barraInicioAria')}>
                <button type="button" onClick={p.onRestart} className={claro} aria-label={t('cifra.barraInicioAria')}><SkipBack size={18} aria-hidden /></button>
              </Linha>
              <Linha rotulo={t('cifra.loop')}>
                {(p.loopA !== null || p.loopB !== null) && <button type="button" onClick={p.onLoopLimpar} className={claro} aria-label={t('cifra.barraLoopLimpar')}><X size={18} aria-hidden /></button>}
                <button type="button" onClick={p.onLoopA} aria-pressed={p.loopA !== null} aria-label={t('cifra.barraLoopInicio')} className={marca(p.loopA !== null)}>A</button>
                <button type="button" onClick={p.onLoopB} aria-pressed={p.loopB !== null} aria-label={t('cifra.barraLoopFim')} className={marca(p.loopB !== null)}>B</button>
              </Linha>
              {p.melodias.map(m => <Chave key={m.id} rotulo={m.rotulo} ligada={m.ativa} onClick={m.onToggle} />)}
              {p.pulsos && <Chave rotulo={t('cifra.pulsos')} ligada={p.pulsos.ativo} onClick={p.pulsos.onToggle} />}
              <Chave rotulo={t('cifra.folhaTabs')} ligada={p.showTabs} disabled={p.tabsForcedHidden} onClick={p.onToggleTabs} />
              {p.syncLabel && (
                <div className="py-2">
                  <p className={`m-0 flex items-center gap-1.5 text-sm font-bold ${p.syncAutomatica ? 'text-[var(--pele-azul)]' : 'text-[#1c5f1e]'}`}>
                    {p.syncAutomatica ? <AudioLines size={17} className="shrink-0" aria-hidden /> : <CircleCheck size={17} className="shrink-0" aria-hidden />}{p.syncLabel}{p.measuredBpm ? ` · ${p.measuredBpm}` : ''}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {p.conferir && <button type="button" onClick={p.conferir.onAbrir} className={`${claro} !bg-[#fff4d6] !text-[#7a4300]`}>{rotuloDaConferencia(p.conferir.faltam)}</button>}
                    <button type="button" onClick={p.onSwitchTiming} className={claro}><ArrowLeftRight size={16} aria-hidden />{t('cifra.rolagemTrocarTiming')}</button>
                    {p.onReportTiming && <button type="button" onClick={p.onReportTiming} className={claro}><Flag size={16} aria-hidden />{t('cifra.reportarTiming')}</button>}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}</Desdobra>

      <div className="px-4 pt-2.5">
        {onde && <p role="status" className="m-0 mb-1 truncate text-center text-[13px] font-bold text-[#ffd479]">{onde}</p>}
        <div className="flex empty:hidden justify-center gap-2">{p.extrasPulso}</div>
        {p.total > 0 && (
          <div className="flex items-center gap-2.5 text-[13px] font-bold tabular-nums">
            <span className="shrink-0">{p.fmtTime(p.elapsed)}</span>
            <div className="relative flex min-w-0 flex-1 items-center">
              {p.linha ?? (
                <input type="range" min={0} max={p.total} step={0.5} value={Math.min(p.elapsed, p.total)} onChange={e => p.onIrPara(Number(e.target.value))}
                  aria-label={t('cifra.rolagemTimeline')} aria-valuetext={p.fmtTime(p.elapsed)} className="h-8 w-full min-w-0 cursor-pointer accent-[#ffd479]" />
              )}
              {([['A', p.loopTempos.a], ['B', p.loopTempos.b]] as const).map(([letra, s]) => s !== undefined && (
                <span key={letra} aria-hidden className="pointer-events-none absolute -top-1.5 -translate-x-1/2 rounded-full bg-[#ffd479] px-1 text-[11px] leading-[14px] text-[var(--vb)]" style={{ left: pct(s) }}>{letra}</span>
              ))}
            </div>
            <span className="shrink-0">{p.fmtTime(p.total)}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 items-center px-2 pb-2 pt-1">
        <button type="button" onClick={() => alternar('velocidade')} aria-expanded={painel === 'velocidade'} aria-label={`${t('cifra.velocidadeRolagem')}: ${vezes}`}
          className={`${lado} text-base font-bold tabular-nums ${painel === 'velocidade' ? 'bg-white/20' : ''} ${alterado ? '!text-[#ffd479]' : ''}`}>{vezes}</button>
        <button type="button" onClick={() => p.onSeek(-PASSO_S)} aria-label={t('cifra.barraVoltarSegundosAria', { s: PASSO_S })} className={lado}>
          <span className="relative flex items-center justify-center"><RotateCcw size={30} strokeWidth={1.8} aria-hidden /><span aria-hidden className="absolute text-[11px] font-bold">{PASSO_S}</span></span>
        </button>
        <button type="button" onClick={p.onToggle} aria-label={pausar} title={pausar}
          className="mx-auto flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-white text-[var(--vb)] active:bg-[var(--pele-claro)]">
          {p.userSeeking ? <Hand size={26} aria-hidden /> : <Pause size={26} fill="currentColor" strokeWidth={1.5} aria-hidden />}
        </button>
        <button type="button" onClick={() => p.onSeek(PASSO_S)} aria-label={t('cifra.barraAvancarSegundosAria', { s: PASSO_S })} className={lado}>
          <span className="relative flex items-center justify-center"><RotateCw size={30} strokeWidth={1.8} aria-hidden /><span aria-hidden className="absolute text-[11px] font-bold">{PASSO_S}</span></span>
        </button>
        <button type="button" onClick={() => alternar('ajustes')} aria-expanded={painel === 'ajustes'} aria-label={t('cifra.barraAjustes')}
          className={`${lado} ${painel === 'ajustes' ? 'bg-white/20' : ''}`}><Settings size={24} aria-hidden /></button>
      </div>
    </div>
  );
}
