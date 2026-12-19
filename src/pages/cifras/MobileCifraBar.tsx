/*
 * Barra única do mobile: 4 destinos no alcance do polegar.
 *
 * No telefone o painel de controles não existe — tudo o que ele tinha entra por aqui, em
 * folhas que sobem de baixo. A regra que organiza os destinos é quanto o músico mexe no
 * controle *durante* a música: Tom e Rolagem viram destino próprio, o resto se agrupa.
 *
 * "Rolagem" é o único que não abre folha: ele liga a rolagem e a própria barra vira o
 * transporte. Duas barras empilhadas seria o pior dos mundos numa tela de 360px.
 *
 * Este arquivo é só a moldura (barra, folha, backdrop). O conteúdo de cada destino vem
 * pronto da CifraViewer, que é quem tem o estado.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '../../i18n';
import { Desdobra } from '../../components/Desdobra';
import { useToqueFora } from '../../hooks/useToqueFora';
import { useDragSheet } from '../../hooks/useDragSheet';
import { Activity, ArrowLeftRight, Check, ChevronDown, ChevronRight, CircleCheck, FastForward, Flag, Gauge, Hand, Pause, Repeat, Rewind, RotateCcw, Settings, SkipBack, X } from 'lucide-react';

/** Abre uma folha com o conteúdo dado. */
export interface DestinoFolha {
  id: string;
  tipo: 'folha';
  icone: ReactNode;
  rotulo: string;
  /** Usado na barra quando `rotulo` não cabe nos ~66px de um quarto de tela estreita. */
  rotuloCurto?: string;
  /** O valor corrente, sob o rótulo — é o que evita abrir a folha só para conferir. */
  valor?: string;
  conteudo: ReactNode;
}

/** Age direto, sem folha (hoje só a Rolagem). */
export interface DestinoAcao {
  id: string;
  tipo: 'acao';
  icone: ReactNode;
  rotulo: string;
  ativo: boolean;
  onClick(): void;
}

export type Destino = DestinoFolha | DestinoAcao;

interface Props {
  destinos: Destino[];
  /** id da folha aberta, ou null. Controlado de fora para a rolagem poder fechá-la. */
  aberto: string | null;
  onAbrir(id: string | null): void;
  /** Enquanto true, a barra troca os destinos pelo transporte. */
  rolando: boolean;
  transporte: ReactNode;
  timeline?: ReactNode;
}

export function MobileCifraBar({ destinos, aberto, onAbrir, rolando, transporte, timeline }: Props) {
  // A folha fica montada enquanto desce: `aberto` vira null no começo da saída, e quem
  // segura o id até a mola terminar é `saindo`. O ajuste é durante o render (e não num
  // efeito) para não haver um frame com a folha já desmontada.
  const [saindo, setSaindo] = useState<string | null>(null);
  const [anterior, setAnterior] = useState(aberto);
  if (aberto !== anterior) {
    setAnterior(aberto);
    setSaindo(aberto === null ? anterior : null);
  }
  const idVisivel = aberto ?? saindo;
  const folha = destinos.find((d): d is DestinoFolha => d.tipo === 'folha' && d.id === idVisivel);

  return (
    <>
      {folha && (
        <Folha
          key={folha.id}
          folha={folha}
          aberta={aberto === folha.id}
          onFechar={() => onAbrir(null)}
          onSaiu={() => setSaindo(null)}
        />
      )}

      {/* A barra some quando a folha está aberta: a folha já ocupa o alcance do polegar,
          e as duas juntas empilhariam dois níveis de controle no mesmo canto. */}
      {!folha && (
        <div data-barra-fixa className={`fixed inset-x-2 bottom-2 z-50 md:hidden bevel-out bg-[var(--color-winxp-panel)] border border-gray-500 shadow-xl mb-[env(safe-area-inset-bottom)] pele:inset-x-0 pele:bottom-0 pele:mb-0 pele:rounded-b-none! pele:rounded-t-[22px]! pele:border-0! pele:pb-[env(safe-area-inset-bottom)] pele:overflow-hidden pele:bg-[var(--vb)] ${rolando ? '' : 'pele:px-2'}`}>
          {rolando && timeline}
          {rolando ? (
            transporte
          ) : (
            <div className="flex items-stretch">
              {destinos.map(d => {
                const ativo = d.tipo === 'acao' && d.ativo;
                return (
                  <button
                    key={d.id}
                    onClick={() => (d.tipo === 'acao' ? d.onClick() : onAbrir(d.id))}
                    aria-expanded={d.tipo === 'folha' ? aberto === d.id : undefined}
                    className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-1 py-2 min-h-[56px] border-r border-gray-400 last:border-r-0 pele:border-r-0 pele:rounded-2xl pele:active:bg-white/15 cursor-pointer ${
                      ativo ? 'bg-[#316ac5] text-white' : 'text-black hover:bg-white pele:text-white pele:hover:bg-white/10'
                    }`}
                  >
                    <span className="text-base leading-none">{d.icone}</span>
                    <span className="text-[11px] pele:text-xs font-bold leading-none pele:leading-tight truncate max-w-full">
                      {(d.tipo === 'folha' && d.rotuloCurto) || d.rotulo}
                    </span>
                    {d.tipo === 'folha' && d.valor && (
                      <span className="text-[10px] pele:text-xs font-bold leading-none pele:leading-tight text-[#002fa7] pele:text-[#ffd479] truncate max-w-full">{d.valor}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Folha({ folha, aberta, onFechar, onSaiu }: {
  folha: DestinoFolha;
  aberta: boolean;
  onFechar(): void;
  onSaiu(): void;
}) {
  const t = useT();
  const { folhaRef, fundoRef, alca } = useDragSheet({ aberta, onFechar, onSaiu });

  // Esc fecha — teclado físico existe em tablet e é o que o usuário tenta primeiro.
  useEffect(() => {
    if (!aberta) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberta, onFechar]);

  return (
    <>
      <div
        ref={fundoRef}
        onClick={onFechar}
        className={`fixed inset-0 z-40 bg-black/40 md:hidden opacity-0 ${aberta ? '' : 'pointer-events-none'}`}
        aria-hidden
      />
      <div
        ref={folhaRef}
        data-folha
        role="dialog"
        aria-modal="true"
        aria-label={folha.rotulo}
        className="fixed inset-x-0 bottom-0 z-50 md:hidden bevel-out bg-[var(--color-winxp-panel)] border-t-2 border-white max-h-[75vh] flex flex-col pb-[env(safe-area-inset-bottom)] will-change-transform"
      >
        {/* Alça e cabeçalho arrastam; `touch-none` impede o navegador de tomar o gesto
            como rolagem e cancelar o ponteiro no meio. */}
        <button
          {...alca}
          onClick={onFechar}
          className="shrink-0 py-2 flex justify-center cursor-grab active:cursor-grabbing touch-none"
          aria-label={t('comum.fechar')}
        >
          <span className="block w-10 h-1 bg-[#808080] rounded-full" />
        </button>

        <div {...alca} className="shrink-0 winxp-gradient-blue text-white px-3 py-1.5 flex items-center justify-between select-none touch-none pele:bg-none pele:text-[var(--pele-azul)] pele:pt-0">
          <span className="font-bold text-xs pele:text-lg">{folha.rotulo}</span>
          <button
            onClick={onFechar}
            className="inline-flex items-center justify-center bg-red-600 border border-white border-r-gray-600 border-b-gray-600 px-1.5 py-0.5 text-white pele:w-10 pele:h-10 pele:rounded-full pele:border-0 pele:bg-[var(--pele-claro)] pele:text-[var(--pele-azul)]"
            aria-label={t('comum.fechar')}
          >
            <X size={14} strokeWidth={3} aria-hidden />
          </button>
        </div>

        <div className="overflow-y-auto retro-scrollbar p-2 flex flex-col gap-2">
          {folha.conteudo}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Peças das folhas — o padrão rótulo à esquerda, controle à direita.
// ---------------------------------------------------------------------------

export function GrupoAjustes({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <div className="bevel-in bg-white">
      {titulo && (
        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 border-b border-[#d4d0c8]">
          {titulo}
        </div>
      )}
      {children}
    </div>
  );
}

export function LinhaAjuste({ rotulo, dica, children }: {
  rotulo: string;
  dica?: string;
  children: ReactNode;
}) {
  // Quebra em vez de truncar: com o controle do lado sobram ~110px para o rótulo, e
  // "Transposição / Meio tom por vez" virava "Transpo... / Meio tom p...".
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2.5 border-b border-[#d4d0c8] last:border-b-0">
      <div className="min-w-[45%] flex-1">
        <div className="text-xs font-bold text-black">{rotulo}</div>
        {dica && <div className="text-[10px] text-gray-500">{dica}</div>}
      </div>
      <div className="shrink-0 flex items-center gap-1">{children}</div>
    </div>
  );
}

/** −/valor/+ com alvos de toque de 36px. */
export function Stepper({ onMenos, onMais, children, rotuloMenos = '−', rotuloMais = '+', nome }: {
  onMenos(): void;
  onMais(): void;
  children: ReactNode;
  rotuloMenos?: string;
  rotuloMais?: string;
  /**
   * O que este stepper ajusta ("BPM", "tom da música"). Vira o nome acessível dos
   * dois botões.
   *
   * Sem ele o leitor de tela lê só o glifo — "−½", "◀" — que fora do contexto visual
   * da linha não diz o que muda nem em que direção. Quem enxerga resolve pelo rótulo
   * ao lado; quem navega por leitor de tela ouve os botões isolados.
   */
  nome?: string;
}) {
  const btn = 'bevel-out bg-[var(--color-winxp-panel)] px-2.5 py-1.5 text-xs font-bold min-w-[36px] active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';
  return (
    <div className="flex items-center gap-1">
      <button onClick={onMenos} className={btn} aria-label={nome ? `Diminuir ${nome}` : undefined}>{rotuloMenos}</button>
      <span className="font-mono text-xs font-bold min-w-[52px] text-center">{children}</span>
      <button onClick={onMais} className={btn} aria-label={nome ? `Aumentar ${nome}` : undefined}>{rotuloMais}</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Transporte — o que a barra vira enquanto a rolagem está ligada.
// ---------------------------------------------------------------------------

export interface TransporteProps {
  /** Menu da melodia (já no modo `cheio`), quando a música tem melodia. */
  melodia?: ReactNode;
  /** Botão de pulsos, quando há batidas usáveis. */
  pulsos?: { ativo: boolean; onToggle(): void };
  /** Mostrador de pulso e contagem de entrada, que não são botões. */
  extrasPulso?: ReactNode;
  measuredBpm?: string | null;
  userSeeking: boolean;
  onToggle(): void;
  onRestart(): void;
  onSeek(segundos: number): void;
  mult: number;
  onMult(m: number): void;
  elapsed: number;
  total: number;
  fmtTime(s: number): string;
  secao: string | null;
  syncLabel: string | null;
  repeatLabel: string | null;
  onSwitchTiming(): void;
  /** Abre o relato de timing com problema; ausente quando o timing não tem id. */
  onReportTiming?(): void;
  loopA: number | null;
  loopB: number | null;
  onLoopA(): void;
  onLoopB(): void;
  onLoopLimpar(): void;
  showTabs: boolean;
  tabsForcedHidden: boolean;
  onToggleTabs(): void;
}

const NUDGE_SEC = 5;

/**
 * Linha de cima: só o que se usa tocando — pausar, velocidade e sair.
 *
 * Seek, loop A→B e tabs ficam atrás do chevron. São coisas de ensaio, não de execução, e
 * o Viola Libre é o único que as tem — o certo é tirá-las do caminho, não jogá-las fora.
 */
export function TransporteMobile(p: TransporteProps) {
  const t = useT();
  const [expandido, setExpandido] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  useToqueFora(raiz, expandido, () => setExpandido(false));
  /** Float: 1.0000000001 nunca acontece com step 0.1, mas comparar por tolerância é barato. */
  const alterado = Math.abs(p.mult - 1) > 0.001;
  // Mesmas peças da barra do desktop: botões de transporte em bisel, chip verde do sync,
  // botões pequenos azuis quando ligados. Só os alvos de toque são maiores (36px+).
  const btn = 'bevel-out inline-flex min-h-[36px] min-w-[36px] items-center justify-center px-2 border border-gray-400 bg-[var(--color-winxp-panel)] text-[#002fa7] active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';
  // Célula da linha de botões: ocupa a fração inteira e tem 44px de altura para o polegar.
  const cel = 'bevel-out inline-flex w-full min-h-[44px] min-w-0 items-center justify-center border border-gray-400 bg-[var(--color-winxp-panel)] text-[#002fa7] active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';
  const chave = (ligado: boolean) => `inline-flex min-h-[36px] items-center justify-center gap-1 px-2.5 text-xs font-bold border leading-tight ${ligado ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] border-gray-400 text-black'}`;

  return (
    <div ref={raiz} className="flex flex-col">
      {/* Os botões numa linha só, em células de largura igual: nenhum fica sobrando numa
          linha própria, e a divisão acompanha a largura de qualquer telefone. */}
      <div className="grid grid-flow-col auto-cols-fr gap-1 px-1.5 pt-1.5">
        <button
          onClick={p.onToggle}
          className={`${cel} !bg-[#316ac5] !text-white`}
          title={p.userSeeking ? t('cifra.barraAjustando') : t('cifra.barraPausar')}
          aria-label={p.userSeeking ? t('cifra.barraAjustando') : t('cifra.barraPausarAria')}
        >
          {p.userSeeking
            ? <Hand size={17} strokeWidth={2.5} aria-hidden />
            : <Pause size={17} strokeWidth={2.5} fill="currentColor" aria-hidden />}
        </button>
        {p.melodia && <div className="flex min-w-0">{p.melodia}</div>}
        {p.pulsos && (
          <button
            type="button"
            onClick={p.pulsos.onToggle}
            aria-pressed={p.pulsos.ativo}
            className={`${cel} ${p.pulsos.ativo ? '!bg-[#316ac5] !text-white' : ''}`}
            title={t('cifra.pulsos')}
            aria-label={t('cifra.pulsos')}
          >
            <Activity size={17} strokeWidth={2.5} aria-hidden />
          </button>
        )}
        <button
          onClick={() => setExpandido(v => !v)}
          aria-expanded={expandido}
          className={`${cel} ${expandido ? '!bg-[#316ac5] !text-white' : ''}`}
          title={expandido ? t('cifra.barraFecharAjustes') : t('cifra.barraAjustes')}
          aria-label={expandido ? t('cifra.barraFecharAjustes') : t('cifra.barraAjustes')}
        >
          <Settings size={17} strokeWidth={2.25} aria-hidden />
        </button>
        <button onClick={p.onToggle} className={cel} title={t('cifra.barraParar')} aria-label={t('cifra.barraParar')}>
          <X size={18} strokeWidth={2.75} aria-hidden />
        </button>
      </div>

      {/* Velocidade contínua, na linha de baixo com a largura toda para o slider. Fora do
          1×, o velocímetro vira o botão de voltar ao normal. */}
      <div className="flex items-center gap-2 px-1.5 py-1.5">
        {alterado ? (
          <button
            onClick={() => p.onMult(1)}
            className={`${btn} shrink-0 !text-[#cc3300]`}
            title={t('cifra.barraVelocidadeNormal')}
            aria-label={t('cifra.barraVelocidadeNormalAria')}
          >
            <RotateCcw size={15} strokeWidth={2.5} aria-hidden />
          </button>
        ) : (
          <Gauge size={18} strokeWidth={2.25} className="shrink-0 text-[#002fa7]" aria-hidden />
        )}
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          value={p.mult}
          onChange={e => p.onMult(Number(e.target.value))}
          className="h-6 flex-1 min-w-[60px] accent-[#316ac5] cursor-pointer"
          aria-label={`Velocidade da rolagem: ${p.mult.toFixed(1)}×`}
        />
        <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${alterado ? 'text-[#cc3300]' : 'text-[#002fa7]'}`}>
          {p.mult.toFixed(1)}×
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-1.5 empty:hidden">{p.extrasPulso}</div>

      {/* O mesmo chip verde da barra do desktop: estado do sync, trocar e reportar juntos. */}
      {p.syncLabel && (
        <div className="flex flex-wrap items-center gap-1.5 px-1.5 pb-1.5">
          <span className="inline-flex max-w-full items-stretch border border-[#3c8a3c] bg-[#e7f5e4] text-[11px] font-bold leading-none">
            <span className="inline-flex min-w-0 items-center gap-1 px-1.5 py-1.5 text-[#1e5c1e]">
              <CircleCheck size={13} strokeWidth={2.75} className="shrink-0" aria-hidden />
              <span className="truncate">{p.syncLabel}</span>
            </span>
            <button
              type="button"
              onClick={p.onSwitchTiming}
              className="inline-flex shrink-0 items-center gap-1 border-l border-[#3c8a3c]/50 px-2 text-[#002fa7] active:bg-white"
            >
              <ArrowLeftRight size={12} strokeWidth={2.75} aria-hidden />
              {t('cifra.rolagemTrocarTiming')}
            </button>
            {p.onReportTiming && (
              <button
                type="button"
                onClick={p.onReportTiming}
                className="inline-flex shrink-0 items-center border-l border-[#3c8a3c]/50 px-2 text-[#8a2a00] active:bg-white"
                title={t('cifra.reportarTiming')}
                aria-label={t('cifra.reportarTiming')}
              >
                <Flag size={12} strokeWidth={2.75} aria-hidden />
              </button>
            )}
          </span>
          <span role="status" className="empty:sr-only whitespace-nowrap text-[11px] font-bold text-[#002fa7]">
            {p.repeatLabel}
          </span>
        </div>
      )}
      <Desdobra>{expandido && (
        <div className="mx-1.5 mb-1.5 flex flex-col gap-1.5 bevel-in bg-white/70 px-2 pb-2 pt-1">
          <span className="flex items-center gap-1 text-[11px] font-bold text-[#215dc6]">
            <Settings size={12} strokeWidth={2.5} aria-hidden /> {t('cifra.barraAjustes')}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <div role="group" aria-label={t('cifra.transporteGrupo')} className="flex items-stretch gap-0.5">
              <button onClick={p.onRestart} className={btn} title={t('cifra.inicioDica')} aria-label={t('cifra.barraInicioAria')}><SkipBack size={15} strokeWidth={2.5} aria-hidden /></button>
              <button onClick={() => p.onSeek(-NUDGE_SEC)} className={btn} title={t('cifra.barraVoltarSegundos', { s: NUDGE_SEC })} aria-label={t('cifra.barraVoltarSegundosAria', { s: NUDGE_SEC })}><Rewind size={15} strokeWidth={2.5} aria-hidden /></button>
              <button onClick={() => p.onSeek(NUDGE_SEC)} className={btn} title={t('cifra.barraAvancarSegundos', { s: NUDGE_SEC })} aria-label={t('cifra.barraAvancarSegundosAria', { s: NUDGE_SEC })}><FastForward size={15} strokeWidth={2.5} aria-hidden /></button>
            </div>
            {p.total > 0 && (
              <span className="font-mono text-[11px] font-bold text-[#002fa7] tabular-nums">
                {p.fmtTime(p.elapsed)} / {p.fmtTime(p.total)} {p.measuredBpm}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#33415c]">
              <Repeat size={13} strokeWidth={2.5} className="text-[#316ac5]" aria-hidden />
              {t('cifra.loop')}
            </span>
            <div className="flex gap-0.5">
              <button onClick={p.onLoopA} aria-pressed={p.loopA !== null} className={chave(p.loopA !== null)} title={t('cifra.barraLoopInicio')}>
                A{p.loopA !== null && <Check size={12} strokeWidth={3} aria-hidden />}
              </button>
              <button onClick={p.onLoopB} aria-pressed={p.loopB !== null} className={chave(p.loopB !== null)} title={t('cifra.barraLoopFim')}>
                B{p.loopB !== null && <Check size={12} strokeWidth={3} aria-hidden />}
              </button>
            </div>
            {(p.loopA !== null || p.loopB !== null) && (
              <button onClick={p.onLoopLimpar} className="inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-bold text-[#cc3300]" title={t('cifra.barraLoopLimpar')}>
                <X size={13} strokeWidth={3} aria-hidden /> {t('cifra.limparLoopCurto')}
              </button>
            )}
            <button
              onClick={p.onToggleTabs}
              disabled={p.tabsForcedHidden}
              aria-expanded={p.showTabs}
              className={`${chave(!p.showTabs)} ml-auto disabled:opacity-50`}
              title={p.showTabs ? t('cifra.tabsOcultarDica') : t('cifra.tabsMostrarDica')}
            >
              {t('cifra.folhaTabs')}
              {p.showTabs ? <ChevronDown size={13} strokeWidth={3} aria-hidden /> : <ChevronRight size={13} strokeWidth={3} aria-hidden />}
            </button>
          </div>
          {p.secao && (
            <span className="text-[11px] font-bold text-[#660033] truncate" title={p.secao}>{p.secao}</span>
          )}
        </div>
      )}</Desdobra>
    </div>
  );
}

export function BotaoFolha({ onClick, ativo, disabled, children, title }: {
  onClick(): void;
  ativo?: boolean;
  disabled?: boolean;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`bevel-out px-3 py-2 text-xs font-bold border border-gray-400 flex items-center justify-center gap-1.5 disabled:opacity-50 active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white ${
        ativo ? 'bg-[#316ac5] text-white' : 'bg-[var(--color-winxp-panel)] text-black hover:bg-white'
      }`}
    >
      {children}
    </button>
  );
}
