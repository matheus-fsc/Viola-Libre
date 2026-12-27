import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowLeft, RotateCcw, X } from 'lucide-react';
import {
  abrirConferencia, acaoDaTecla, alturaDaLinha, avancar, chaveDaPassagem, RESPOSTAS, trechoParaOuvir, versoAceso, versosEmVolta, voltar,
} from '../../engine/conferencia';
import type { useConferencia } from '../../hooks/useConferencia';
import { useFloatingWindow } from '../../hooks/useFloatingWindow';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useLatest } from '../../hooks/useLatest';
import { useT, type Chave } from '../../i18n';
import type { RespostaDeVerso, TimingPhrase } from '../../services/timingApi';

/** O player da página, visto pela conferência. */
export interface PlayerDaConferencia {
  /** Toca a partir do segundo dado, abrindo o player se preciso. `false` enquanto ele não está pronto. */
  tocarDe(segundos: number): boolean;
  pausar(): void;
  tempo(): number | null;
}

const ROTULOS: Record<RespostaDeVerso, { nome: Chave; curto?: Chave; dica?: Chave }> = {
  certo: { nome: 'cifra.confCerto' },
  antes: { nome: 'cifra.confAntes', curto: 'cifra.confAntesCurto', dica: 'cifra.confAntesDica' },
  depois: { nome: 'cifra.confDepois', curto: 'cifra.confDepoisCurto', dica: 'cifra.confDepoisDica' },
  nao_canta: { nome: 'cifra.confNaoCanta', curto: 'cifra.confNaoCantaCurto', dica: 'cifra.confNaoCantaDica' },
};

/** Segundo toque do mesmo dedo: não pode responder pelo verso que acabou de entrar. */
const TROCA_MS = 400;
const NOVA_TENTATIVA_MS = 300;
const TRAVADO_MS = 5000;
const LARGURA_MAX = 640;
const BARRA_DE_TAREFAS = 40;

const BOTAO = 'bevel-out inline-flex min-h-11 max-md:min-h-13 max-md:text-base min-w-0 items-center justify-center gap-1.5 border border-gray-400 px-2 text-sm font-bold active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';
const TECLA = 'font-mono text-[11px] font-normal opacity-70 pointer-coarse:hidden';

/**
 * Janela sobre a cifra, sem travar a página: o player continua ao alcance, porque em muitos
 * telefones é nele que a pessoa dá o primeiro play. No computador ela é arrastável pela barra
 * de título, como a do vídeo; no telefone ocupa a tela, com as respostas ao alcance do polegar.
 */
export function ConferenciaDeVersos({ conferencia, phrases, linhas, linha, contentRef, focoAoFechar, player, onFechar }: {
  conferencia: ReturnType<typeof useConferencia>;
  phrases: readonly TimingPhrase[];
  /** Texto da cifra, linha a linha, na numeração do timing. */
  linhas: readonly string[];
  /** Linha pela qual a pessoa abriu, ou null para começar da primeira dúvida. */
  linha: number | null;
  contentRef: RefObject<HTMLElement | null>;
  /** Recebe o foco quando a marca que abriu a janela já saiu da cifra. */
  focoAoFechar: RefObject<HTMLElement | null>;
  player: PlayerDaConferencia;
  onFechar(): void;
}) {
  const t = useT();
  const tituloId = useId();
  const paraQueId = useId();
  const mobile = useIsMobile();
  const { janelaRef: painelRef, barra } = useFloatingWindow({
    chave: mobile ? null : 'viola_conferencia_janela',
    baseOcupada: BARRA_DE_TAREFAS,
    desligado: mobile,
    inicial: () => {
      const area = contentRef.current?.getBoundingClientRect();
      const w = Math.min(LARGURA_MAX, area?.width ?? LARGURA_MAX);
      return { x: area ? area.left + (area.width - w) / 2 : 8, y: 8, w };
    },
  });
  const playerRef = useLatest(player);
  const [passos, setPassos] = useState(() => abrirConferencia(conferencia.review, conferencia.respondidas, linha));
  const { fila, atual, historico } = passos;
  const verso = atual === null ? null : fila[atual];
  const versos = useMemo(() => verso ? versosEmVolta(phrases, verso, linhas, 2) : [], [phrases, verso, linhas]);
  const alvo = versos.find(v => v.alvo);
  const trecho = alvo && trechoParaOuvir(alvo);
  const andamentoRef = useRef<HTMLSpanElement>(null);
  const [aceso, setAceso] = useState(-1);
  const [travado, setTravado] = useState(false);
  // Passagens que chegaram a tocar: resposta sem ouvir viraria palpite na contagem.
  const [ouvidas, setOuvidas] = useState<ReadonlySet<string>>(() => new Set());
  const pedidoRef = useRef<{ de: number; ate: number; em: number; tentou: number; buscou: boolean; chegou: boolean } | null>(null);
  const trocouRef = useRef(0);

  const chaveAtual = verso && chaveDaPassagem(verso);
  const dada = chaveAtual ? conferencia.respostas[chaveAtual]?.resposta : undefined;
  const podeResponder = !!chaveAtual && (ouvidas.has(chaveAtual) || dada !== undefined);

  const ouvir = () => {
    if (!alvo) return;
    const em = performance.now();
    const trecho = trechoParaOuvir(alvo);
    // Na hora do toque, para o navegador aceitar o som; se o player ainda carrega, o laço insiste.
    pedidoRef.current = { ...trecho, em, tentou: em, buscou: playerRef.current.tocarDe(trecho.de), chegou: false };
  };
  const ouvirRef = useLatest(ouvir);

  const { enviar } = conferencia;
  useEffect(() => { void enviar(); }, [enviar]);

  useEffect(() => {
    const abridor = document.activeElement;
    const reserva = focoAoFechar.current;
    painelRef.current?.focus({ preventScroll: true });
    return () => {
      const destino = abridor instanceof HTMLElement && abridor.isConnected && abridor !== document.body ? abridor : reserva;
      destino?.focus({ preventScroll: true });
    };
  }, [focoAoFechar, painelRef]);

  // No telefone a janela é a tela toda, menos a faixa do vídeo, que muda de altura ao recolher.
  useLayoutEffect(() => {
    const painel = painelRef.current;
    if (!painel || !mobile) return;
    painel.style.transform = '';
    painel.style.width = '';
    const video = document.querySelector('[data-janela-video]');
    const reservar = () => { painel.style.paddingBottom = `${video ? video.getBoundingClientRect().height + 16 : 0}px`; };
    reservar();
    const observador = new ResizeObserver(reservar);
    if (video) observador.observe(video);
    return () => { observador.disconnect(); painel.style.paddingBottom = ''; };
  }, [painelRef, mobile]);

  useEffect(() => {
    trocouRef.current = performance.now();
    if (!verso) {
      pedidoRef.current = null;
      playerRef.current.pausar();
      return;
    }
    // A linha na página vai para onde a janela não cobre, para os acordes dela seguirem à vista.
    const row = contentRef.current?.querySelector<HTMLElement>(`[data-timing-line="${verso.lineIndex}"]:not(.cifra-line-blank)`);
    if (row && painelRef.current && !mobile) {
      window.scrollBy(0, row.getBoundingClientRect().top - alturaDaLinha(painelRef.current.getBoundingClientRect(), window.innerHeight));
    }
    row?.classList.add('cifra-verso-atual');
    ouvirRef.current();
    return () => row?.classList.remove('cifra-verso-atual');
  }, [verso, contentRef, painelRef, playerRef, ouvirRef, mobile]);

  useEffect(() => {
    let quadro = 0;
    const passo = () => {
      quadro = requestAnimationFrame(passo);
      const p = pedidoRef.current;
      if (!p) return;
      const agora = performance.now();
      if (!p.buscou && agora - p.tentou > NOVA_TENTATIVA_MS) {
        p.tentou = agora;
        p.buscou = playerRef.current.tocarDe(p.de);
      }
      const tempo = p.buscou ? playerRef.current.tempo() : null;
      if (andamentoRef.current) {
        // Direto no estilo: a barra anda a cada quadro, sem render.
        const fracao = p.chegou && tempo !== null ? (tempo - p.de) / (p.ate - p.de) : 0;
        andamentoRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, fracao))})`;
      }
      // Logo após a busca o YouTube ainda devolve o tempo antigo, que encerraria o trecho.
      if (tempo !== null && !p.chegou) p.chegou = tempo > p.de + 0.1 && (tempo < p.de + 2 || agora - p.tentou > 1500);
      setTravado(!p.chegou && agora - p.em > TRAVADO_MS);
      if (!p.chegou || tempo === null) { setAceso(-1); return; }
      if (chaveAtual && alvo && tempo >= alvo.startTime) {
        setOuvidas(atuais => atuais.has(chaveAtual) ? atuais : new Set(atuais).add(chaveAtual));
      }
      if (tempo < p.ate) { setAceso(versoAceso(versos, tempo)); return; }
      pedidoRef.current = null;
      setAceso(-1);
      playerRef.current.pausar();
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [versos, alvo, chaveAtual, playerRef]);

  const seguir = () => {
    setPassos(avancar);
    // O foco sai do botão: com ele ali, o espaço repetiria a resposta em vez de ouvir.
    painelRef.current?.focus({ preventScroll: true });
  };
  const responder = (resposta: RespostaDeVerso) => {
    if (!verso || !podeResponder || performance.now() - trocouRef.current < TROCA_MS) return;
    conferencia.responder(verso, resposta);
    seguir();
  };

  const teclaRef = useLatest((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const foco = e.target instanceof HTMLElement ? e.target : null;
    const janela = foco?.closest('dialog, [role="dialog"]');
    if (janela && janela !== painelRef.current) return;
    if (foco?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    const acao = acaoDaTecla(e.key);
    if (!acao || (e.key === ' ' && foco?.closest('button, a[href]'))) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (acao.tipo === 'fechar') onFechar();
    else if (acao.tipo === 'ouvir') ouvir();
    else responder(acao.resposta);
  });
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => teclaRef.current(e);
    window.addEventListener('keydown', aoTeclar, true);
    return () => window.removeEventListener('keydown', aoTeclar, true);
  }, [teclaRef]);

  const posicao = { atual: historico.length + 1, total: fila.length };

  const botaoVoltar = (
    <button type="button" onClick={() => setPassos(voltar)} disabled={!historico.length}
      aria-label={t('cifra.confVoltar')} title={t('cifra.confVoltar')}
      className={`${BOTAO} w-11 shrink-0 bg-[var(--color-winxp-panel)] hover:bg-white disabled:opacity-40`}>
      <ArrowLeft size={16} strokeWidth={2.5} aria-hidden />
    </button>
  );

  return (
    <div
      ref={painelRef}
      role="dialog"
      aria-labelledby={tituloId}
      aria-describedby={paraQueId}
      tabIndex={-1}
      className={`fixed z-[45] flex flex-col overflow-hidden bg-[#ece9d8] text-black outline-none ${mobile ? 'inset-0'
        : 'top-0 left-0 max-h-[calc(100dvh-5rem)] rounded-t-lg border-[3px] border-[#0058e6] shadow-2xl'}`}
    >
      <header {...(mobile ? {} : barra)} title={mobile ? undefined : t('cifra.confArrastar')}
        className={`winxp-gradient-blue flex shrink-0 items-center gap-2 pl-3 text-white ${mobile ? 'pt-[env(safe-area-inset-top)]' : 'cursor-move touch-none select-none'}`}>
        <h2 id={tituloId} className="m-0 font-mono text-sm font-bold">{t('cifra.confTitulo')}</h2>
        {verso && <span className="text-xs tabular-nums">{t('cifra.confPosicao', posicao)}</span>}
        <button type="button" onClick={onFechar} aria-label={t('cifra.confFechar')} title={t('cifra.confFechar')}
          className="ml-auto inline-flex h-9 w-11 items-center justify-center hover:bg-white/20 pointer-coarse:h-11">
          <X size={18} strokeWidth={3} aria-hidden />
        </button>
      </header>

      <div aria-hidden className="h-1 shrink-0 bg-[#c9c5b2]">
        <span className="block h-full bg-[#316ac5]" style={{ width: `${100 * (verso ? historico.length : fila.length) / Math.max(1, fila.length)}%` }} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain p-3">
        <p role="status" className="sr-only">
          {alvo ? t('cifra.confAnuncio', { ...posicao, verso: alvo.texto }) : t('cifra.confFim')}
        </p>

        {verso ? (<>
          <div className="flex flex-1 flex-col justify-center gap-1 max-md:gap-2">
            {versos.map((v, i) => (
              <p key={v.startTime} aria-current={v.alvo || undefined}
                className={`m-0 rounded-md border-2 px-3 ${v.alvo ? 'py-2 text-[22px] leading-snug font-bold break-words max-md:py-3' : 'truncate py-1.5 text-base'} ${
                  !v.alvo && Math.abs(i - versos.findIndex(o => o.alvo)) > 1 ? 'max-md:[@media(max-height:719px)]:hidden' : ''} ${
                  i === aceso ? 'border-purple-700 bg-purple-700 text-white'
                    : v.alvo ? 'border-[#b45f06] bg-white text-black' : 'border-transparent text-gray-600'}`}>
                {v.texto}
              </p>
            ))}
          </div>

          {trecho && alvo && (
            <div aria-hidden title={t('cifra.confBarra')} className="relative h-2 shrink-0 overflow-hidden rounded bg-[#c9c5b2]">
              <span ref={andamentoRef} className="block h-full origin-left bg-purple-700" style={{ transform: 'scaleX(0)' }} />
              <span className="absolute inset-y-0 w-[3px] bg-[#b45f06]" style={{ left: `${100 * (alvo.startTime - trecho.de) / (trecho.ate - trecho.de)}%` }} />
            </div>
          )}

          {/* Pergunta e avisos dividem a mesma linha, para os botões não mudarem de lugar sob o dedo. */}
          <p id={paraQueId} role="status" className={`m-0 text-sm leading-snug ${travado ? 'font-bold text-[#7a4300]' : 'text-gray-800'}`}>
            {travado ? t('cifra.confTravado') : t('cifra.confPergunta')}
          </p>

          <div className="grid shrink-0 grid-cols-2 gap-1.5">
            {RESPOSTAS.map((resposta, i) => {
              const { nome, curto, dica } = ROTULOS[resposta];
              const principal = resposta === 'certo';
              return (
                <button key={resposta} type="button" onClick={() => responder(resposta)} aria-pressed={dada === resposta}
                  aria-disabled={!podeResponder}
                  title={podeResponder ? dica && t(dica) : t('cifra.confEspere')} aria-keyshortcuts={String(i + 1)}
                  className={`${BOTAO} ${principal ? 'col-span-2 bg-[#316ac5] text-white hover:bg-[#2559ad]' : 'bg-[var(--color-winxp-panel)] text-[#002fa7] hover:bg-white'} ${
                    dada === resposta ? 'outline-3 -outline-offset-4 outline-[#b45f06]' : ''} aria-disabled:cursor-default aria-disabled:opacity-45`}>
                  {!mobile && <kbd className={TECLA}>{i + 1}</kbd>}{t(mobile && curto ? curto : nome)}
                </button>
              );
            })}
            <button type="button" onClick={seguir} className={`${BOTAO} bg-[var(--color-winxp-panel)] text-[#002fa7] hover:bg-white`}>
              {t(mobile ? 'cifra.confPularCurto' : 'cifra.confPular')}
            </button>
          </div>
          <div className="flex shrink-0 gap-1.5">
            {botaoVoltar}
            <button type="button" onClick={ouvir} aria-keyshortcuts="Space"
              className={`${BOTAO} flex-1 bg-[var(--color-winxp-panel)] hover:bg-white`}>
              <RotateCcw size={15} strokeWidth={2.5} aria-hidden />{t('cifra.confOuvir')}{!mobile && <kbd className={TECLA}>{t('cifra.confOuvirTecla')}</kbd>}
            </button>
          </div>
        </>) : (
          <div className="flex items-center gap-2 max-md:flex-1 max-md:flex-wrap max-md:content-center max-md:justify-center max-md:gap-4">
            {botaoVoltar}
            <p className="m-0 flex-1 text-sm font-bold max-md:order-first max-md:basis-full max-md:text-center max-md:text-xl">{t('cifra.confFim')}</p>
            <button type="button" onClick={onFechar} className={`${BOTAO} bg-[var(--color-winxp-panel)] px-4 hover:bg-white`}>
              {t('comum.fechar')}
            </button>
          </div>
        )}

        {conferencia.envio !== 'ok' && (
          <div role="alert" className="flex shrink-0 items-center justify-between gap-2 border border-[#b3261e] bg-[#fdeceb] px-2 py-1 text-xs font-bold text-[#8c1d18]">
            {t(conferencia.envio === 'mudou' ? 'cifra.confMudou' : 'cifra.confErro')}
            {conferencia.envio === 'falhou' && (
              <button type="button" onClick={() => void enviar()} className={`${BOTAO} shrink-0 bg-white !text-xs text-black`}>
                {t('cifra.confTentar')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
