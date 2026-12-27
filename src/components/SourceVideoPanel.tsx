import { createCutClock, derivedToMedia, type MediaCut } from '../engine/mediaCuts';
import { playbackStartTime } from '../engine/timingPlayback';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, FastForward, MoveDiagonal2, Pause, Pin, PinOff, Play, Rewind, Video, X } from 'lucide-react';
import { useT } from '../i18n';
import { extractYouTubeId } from '../services/timingApi';
import { loadYouTubeApi, type YTPlayer } from '../services/youtubeApi';
import { YouTubeJsGate } from './YouTubeJsGate';
import { useYouTubeJsAllowed } from '../hooks/useYouTubeJsAllowed';
import { NO_PE, useFloatingWindow } from '../hooks/useFloatingWindow';
import { useSpringValue } from '../hooks/useSpringValue';
import { getIsMobile } from '../hooks/useIsMobile';
import { useLatest } from '../hooks/useLatest';

// Estados do player do YouTube que interessam aqui (a API devolve números crus).
const YT_STATE_PLAYING = 1;

export interface SourceVideoClock {
  readTime(): number;
  seek(seconds: number): void;
  setRate(rate: number): void;
}

interface SourceVideoPanelProps {
  /**
   * Espaço reservado onde a janela se encaixa (coluna da direita). A janela continua
   * no mesmo lugar do DOM e só segue o espaço: mover o <iframe> recarregaria o vídeo.
   */
  encaixe?: HTMLElement | null;
  /** Mostra o pin na barra de título; recebe o pedido de fixar ou soltar. */
  onAlternarFixo?(): void;
  /** URL da source (link do YouTube semeado pela API ou vindo de um timing da comunidade). */
  videoUrl: string;
  audioStart?: number | null;
  cuts?: readonly MediaCut[] | null;
  autoPlay?: boolean;
  /** Treino no celular: barra no topo, com o vídeo recolhido e controles do tamanho do dedo. */
  compact?: boolean;
  /** Conferência no celular: só uma faixa no pé, porque quem toca e repete é a própria conferência. */
  discreto?: boolean;
  mediaType?: 'youtube' | 'audio';
  /** Título da música exibido na barra do painel. */
  title: string;
  onClose(): void;
  /**
   * Duração real do vídeo, em segundos, assim que o player fica pronto.
   * É o que permite trocar o tempo deduzido (BPM × nº de acordes) por tempo medido.
   */
  onDurationDetected(seconds: number): void;
  onPlayingClockChange(clock: SourceVideoClock | null): void;
  onSeekReady?(seek: ((time: number) => void) | null): void;
  /** Tocar e pausar a gravação de fora do painel (o "Pausar" da rolagem segura o vídeo junto). */
  onPlaybackReady?(controls: { play(): void; pause(): void } | null): void;
}

/**
 * Janela flutuante com a source em vídeo da música.
 *
 * Arrasta pela barra de título e redimensiona pelo canto inferior direito, no celular e
 * no desktop (`useFloatingWindow`). Só a largura é escolhida; a altura sai do 16:9. Cada
 * modo lembra a sua geometria, porque o lugar bom para o vídeo num telefone em retrato
 * não serve para um monitor. A primeira vez abre onde o painel fixo ficava:
 * - celular  → no topo, largura total (o controle de auto-rolagem mora embaixo);
 * - desktop  → canto inferior ESQUERDO, longe do transporte (inferior direito) e da
 *   barra de posição (borda direita).
 *
 * Abrir, recolher e fechar são animados por mola (`useSpringValue`), e o modo desempenho
 * das Preferências desliga as três. Recolher mantém o <iframe> montado (só leva a altura
 * a zero), então o áudio continua tocando: quem só quer ouvir a referência não perde a
 * reprodução ao encolher.
 */
/** Nome da âncora CSS do espaço reservado ao vídeo na coluna da direita. */
const ANCORA_VIDEO = '--video-encaixe';

export const SourceVideoPanel: React.FC<SourceVideoPanelProps> = ({
  encaixe = null, onAlternarFixo, videoUrl, audioStart, cuts, autoPlay = false, compact = false, discreto = false, mediaType = 'youtube', title, onClose, onDurationDetected, onPlayingClockChange, onSeekReady, onPlaybackReady,
}) => {
  const t = useT();
  const [mobile] = useState(getIsMobile);
  // O que mora no pé da tela: no desktop a barra de tarefas (h-10 do App), no celular a
  // barra de destinos da cifra (56px de altura mais 8px de folga, mais a margem).
  const baseOcupada = mobile ? (discreto ? 0 : 72) : 40;
  const { janelaRef, barra, canto, reassentar, acompanharAltura } = useFloatingWindow({
    // No treino ela sempre abre no mesmo lugar: recolhida, logo acima dos controles da rolagem.
    chave: compact ? null : `viola_video_janela_${mobile ? 'mobile' : 'desktop'}`,
    baseOcupada,
    desligado: !!encaixe,
    inicial: (alturaDe) => {
      const vw = window.innerWidth;
      if (mobile) return { x: 8, y: compact ? NO_PE : 8, w: vw - 16 };
      const w = Math.min(352, vw * 0.45);
      return { x: 16, y: window.innerHeight - baseOcupada - alturaDe(w) - 16, w };
    },
  });
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  // O player só nasce depois que a pessoa autoriza o JS não-livre do YouTube.
  const ytAllowed = useYouTubeJsAllowed();
  // O pedido de autorização mora dentro do vídeo, então sem ela a barra abre inteira.
  const [collapsed, setCollapsed] = useState(compact && mediaType === 'youtube' && ytAllowed);
  const [startCollapsed] = useState(collapsed);

  const hostWrapRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  // O callback do pai não precisa ser estável: guardá-lo num ref evita que uma
  // nova referência a cada render destrua e recrie o player no meio da música.
  const onDurationRef = useLatest(onDurationDetected);
  const onSeekReadyRef = useLatest(onSeekReady);
  const onPlaybackReadyRef = useLatest(onPlaybackReady);
  const audioStartRef = useLatest(audioStart);
  const autoPlayRef = useLatest(autoPlay);

  const playingRef = useLatest(playing);
  const cutClockRef = useRef<ReturnType<typeof createCutClock> | null>(null);
  const seekCutTime = useCallback((time: number) => cutClockRef.current?.seek(time), []);
  const sampleTime = useCallback(() => cutClockRef.current?.sample(
    audioRef.current?.currentTime ?? playerRef.current?.getCurrentTime?.() ?? 0, playingRef.current,
  ) ?? 0, [playingRef]);
  useEffect(() => {
    cutClockRef.current = createCutClock(cuts ?? [], time => {
      playerRef.current?.seekTo?.(time, true);
      if (audioRef.current) audioRef.current.currentTime = time;
    });
    const timer = setInterval(sampleTime, 100);
    return () => { clearInterval(timer); cutClockRef.current = null; };
  }, [cuts, sampleTime]);

  const videoId = extractYouTubeId(videoUrl);

  useEffect(() => {
    const wrap = hostWrapRef.current;
    if (mediaType !== 'youtube' || !videoId || !wrap || !ytAllowed) return;

    let cancelled = false;
    const notifySeekReady = onSeekReadyRef.current;
    const notifyPlayback = onPlaybackReadyRef.current;
    // O YT.Player SUBSTITUI pelo <iframe> o elemento que recebe. Entregamos um nó
    // criado à mão para que o React nunca tente remover um filho que o YouTube já
    // trocou por outro; o wrapper continua sendo o único nó que o React governa.
    const host = document.createElement('div');
    wrap.appendChild(host);

    loadYouTubeApi()
      .then(YT => {
        if (cancelled) return;
        playerRef.current = new YT.Player(host, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
          events: {
            onReady: () => {
              const player = playerRef.current;
              if (player) {
                const current = player.getCurrentTime();
                const start = derivedToMedia(playbackStartTime(0, audioStartRef.current, 'youtube'), cuts ?? []);
                // Inicializa uma vez para que os seeks posteriores no iframe continuem livres.
                if (start !== current) player.seekTo(start, true);
                if (autoPlayRef.current) player.playVideo();
              }
              // Buscar pausado precisa do mesmo relógio de cortes sem iniciar a reprodução.
              notifySeekReady?.(seekCutTime);
              notifyPlayback?.({
                play: () => playerRef.current?.playVideo(),
                pause: () => playerRef.current?.pauseVideo(),
              });
              const dur = Math.round(playerRef.current?.getDuration() ?? 0);
              if (dur > 0) onDurationRef.current(dur);
            },
            onStateChange: (e) => {
              if (cancelled) return;
              const isPlaying = e.data === YT_STATE_PLAYING;
              setPlaying(isPlaying);
              const player = playerRef.current;
              // No treino, o relógio pausado também segura a cifra enquanto o músico interrompe a gravação.
              onPlayingClockChange((isPlaying || autoPlayRef.current) && player ? {
                readTime: sampleTime,
                seek: seekCutTime,
                setRate: rate => player.setPlaybackRate?.(rate),
              } : null);
            },
          },
        });
      })
      .catch(() => { if (!cancelled) setFailed(true); });

    return () => {
      cancelled = true;
      notifySeekReady?.(null);
      notifyPlayback?.(null);
      onPlayingClockChange(null);
      try { playerRef.current?.destroy(); } catch { /* o player pode já ter sumido */ }
      playerRef.current = null;
      wrap.replaceChildren();
    };
    // onDurationRef vem do useLatest, identidade fixa: não recria o player.
  }, [mediaType, videoId, ytAllowed, onDurationRef, audioStartRef, autoPlayRef, onPlayingClockChange, onSeekReadyRef, onPlaybackReadyRef, seekCutTime, cuts, sampleTime]);

  useEffect(() => {
    if (mediaType !== 'audio') return;
    const notifyPlayback = onPlaybackReadyRef.current;
    notifyPlayback?.({
      play: () => { void audioRef.current?.play().catch(() => {}); },
      pause: () => audioRef.current?.pause(),
    });
    // Ao fechar o áudio, remove o relógio para a cifra não consultar um elemento desmontado.
    return () => { onPlayingClockChange(null); notifyPlayback?.(null); };
  }, [mediaType, onPlayingClockChange, onPlaybackReadyRef]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      if (audio.paused) void audio.play().catch(() => {}); else audio.pause();
      return;
    }
    const p = playerRef.current;
    if (!p) return;
    if (playing) p.pauseVideo(); else p.playVideo();
  }, [playing]);

  // Aparecer e sumir: a janela cresce de 94% e ganha opacidade ao abrir, e faz o
  // caminho inverso antes de desmontar. Vive num nó de dentro porque o de fora já
  // usa `transform` para a posição, e as duas coisas brigariam pelo mesmo estilo.
  const aparicaoRef = useRef<HTMLDivElement>(null);
  const aparicao = useSpringValue((p) => {
    const el = aparicaoRef.current;
    if (!el) return;
    el.style.opacity = String(Math.max(0, Math.min(p, 1)));
    el.style.transform = p >= 1 ? '' : `scale(${0.94 + 0.06 * p})`;
  }, 0);
  useLayoutEffect(() => {
    aparicao.definir(0);
    aparicao.ir(1);
  }, [aparicao]);
  const [fechando, setFechando] = useState(false);
  const fechar = () => {
    setFechando(true);
    aparicao.ir(0, onClose);
  };

  // Recolher anima a altura do vídeo de 16:9 até zero. O <iframe> fica montado, então
  // o áudio segue. Ao reabrir, a janela pode ter crescido para fora da tela: o
  // `reassentar` a traz de volta quando a mola chega.
  const videoRef = useRef<HTMLDivElement>(null);
  const recolhimento = useSpringValue((p) => {
    const el = videoRef.current;
    if (!el) return;
    el.style.height = p >= 1 ? '' : `${Math.max(0, p) * el.offsetWidth * 9 / 16}px`;
    acompanharAltura();
  }, startCollapsed ? 0 : 1);
  useLayoutEffect(() => {
    if (startCollapsed && videoRef.current) videoRef.current.style.height = '0px';
  }, [startCollapsed]);
  const recolherPara = useCallback((recolher: boolean) => {
    setCollapsed(recolher);
    recolhimento.ir(recolher ? 0 : 1, recolher ? undefined : reassentar);
  }, [recolhimento, reassentar]);
  /** Aberta pelo site, à espera da permissão ou do primeiro toque no vídeo, e não pela pessoa. */
  const abriuSozinhaRef = useRef(compact && mediaType === 'youtube' && !ytAllowed);
  const alternarRecolhido = () => { abriuSozinhaRef.current = false; recolherPara(!collapsed); };
  // Celulares costumam barrar o play automático; o primeiro toque precisa ser no próprio vídeo.
  const startedRef = useRef(false);
  useEffect(() => {
    if (!playing) return;
    startedRef.current = true;
    // O toque que faltava já veio: o vídeo sai de cima da letra.
    if (abriuSozinhaRef.current) { abriuSozinhaRef.current = false; recolherPara(true); }
  }, [playing, recolherPara]);
  useEffect(() => {
    if (!startCollapsed) return;
    const timer = setTimeout(() => { if (!startedRef.current) { abriuSozinhaRef.current = true; recolherPara(false); } }, 5000);
    return () => clearTimeout(timer);
  }, [startCollapsed, recolherPara]);
  const saltar = (segundos: number) => seekCutTime(Math.max(0, sampleTime() + segundos));

  // Encaixada, a janela fica presa ao espaço reservado na coluna da direita. Com anchor
  // positioning o navegador faz isso no mesmo quadro da rolagem; copiar a posição num
  // requestAnimationFrame deixava o vídeo um quadro atrás da página, tremendo. Sem
  // suporte (navegadores mais antigos), fica a cópia por quadro. Nos dois casos o
  // espaço reservado copia a altura da janela.
  const encaixeRef = useLatest(encaixe);
  useLayoutEffect(() => {
    const el = janelaRef.current;
    // Pelo ref: o espaço é do pai, e este efeito só escreve estilo nele.
    const alvo = encaixeRef.current;
    if (!alvo || !el) return;
    const copiarAltura = (alvo: HTMLElement) => {
      const h = `${el.offsetHeight}px`;
      if (alvo.style.height !== h) alvo.style.height = h;
    };
    if (typeof CSS !== 'undefined' && CSS.supports('anchor-name: --a')) {
      alvo.style.setProperty('anchor-name', ANCORA_VIDEO);
      el.style.setProperty('position-anchor', ANCORA_VIDEO);
      el.style.transform = 'none';
      el.style.left = 'anchor(left)';
      el.style.top = 'anchor(top)';
      el.style.width = 'anchor-size(width)';
      copiarAltura(alvo);
      const observador = new ResizeObserver(() => copiarAltura(alvo));
      observador.observe(el);
      return () => {
        observador.disconnect();
        alvo.style.removeProperty('anchor-name');
        alvo.style.height = '';
        el.style.removeProperty('position-anchor');
        el.style.left = '';
        el.style.top = '';
      };
    }
    let quadro = 0;
    const seguir = () => {
      const r = alvo.getBoundingClientRect();
      el.style.transform = `translate(${r.left}px, ${r.top}px)`;
      el.style.width = `${r.width}px`;
      copiarAltura(alvo);
      quadro = requestAnimationFrame(seguir);
    };
    seguir();
    return () => { cancelAnimationFrame(quadro); alvo.style.height = ''; };
  }, [encaixe, encaixeRef, janelaRef]);
  const encaixada = !!encaixe;

  const btn = 'bevel-out inline-flex h-[18px] w-[22px] shrink-0 items-center justify-center bg-[var(--color-winxp-panel)] text-black border border-gray-400 hover:bg-white active:border-t-gray-500 active:border-l-gray-500 active:border-b-white active:border-r-white';

  return (
    <div
      ref={janelaRef}
      data-janela-video
      className={`fixed left-0 top-0 ${encaixe ? 'z-30' : 'z-50'} select-none will-change-transform
                  [&[data-arrastando]_iframe]:pointer-events-none ${fechando ? 'pointer-events-none' : ''}`}
    >
      <div
        ref={aparicaoRef}
        className="bevel-out bg-[var(--color-winxp-panel)] border border-gray-500 shadow-xl opacity-0 overflow-hidden"
      >
        {/* Barra de título */}
        <div
          {...barra}
          className={`winxp-gradient-blue text-white px-2 py-1 flex items-center gap-1.5 text-[11px] font-bold touch-none ${encaixada ? '' : 'cursor-move'}`}
          title={encaixada ? undefined : t('cifra.videoArrastar')}
        >
          <Video size={13} strokeWidth={2.5} className="shrink-0" aria-hidden />
          <span className="truncate flex-1" title={title}>{title}</span>
          {!compact && onAlternarFixo && (
            <button onClick={onAlternarFixo} className={btn}
              title={encaixada ? t('cifra.videoSoltar') : t('cifra.videoFixar')} aria-label={encaixada ? t('cifra.videoSoltar') : t('cifra.videoFixar')}>
              {encaixada ? <PinOff size={11} strokeWidth={2.5} aria-hidden /> : <Pin size={11} strokeWidth={2.5} aria-hidden />}
            </button>
          )}
          {discreto && (
            <button type="button" onClick={alternarRecolhido} className="-my-1 -mr-2 inline-flex min-h-11 items-center gap-1 px-3 text-xs">
              {collapsed ? t('cifra.videoMostrar') : t('cifra.videoRecolher')}
              {collapsed ? <ChevronUp size={16} strokeWidth={3} aria-hidden /> : <ChevronDown size={16} strokeWidth={3} aria-hidden />}
            </button>
          )}
          {!compact && <><button onClick={togglePlay} className={btn} title={playing ? t('cifra.videoPausar') : t('cifra.videoTocar')} aria-label={playing ? t('cifra.videoPausar') : t('cifra.videoTocar')}>
            {playing ? <Pause size={11} strokeWidth={2.5} fill="currentColor" aria-hidden /> : <Play size={11} strokeWidth={2.5} fill="currentColor" aria-hidden />}
          </button>
          <button
            onClick={alternarRecolhido}
            className={btn}
            title={collapsed ? t('cifra.videoMostrar') : t('cifra.videoRecolher')}
            aria-label={collapsed ? t('cifra.videoMostrar') : t('cifra.videoRecolher')}
          >
            {collapsed ? <ChevronUp size={12} strokeWidth={3} aria-hidden /> : <ChevronDown size={12} strokeWidth={3} aria-hidden />}
          </button>
          <button onClick={fechar} className={`${btn} text-[#cc3300]`} title={t('cifra.videoFechar')} aria-label={t('cifra.videoFechar')}><X size={12} strokeWidth={3} aria-hidden /></button></>}
        </div>
        {compact && !discreto && (
          <div className="flex items-stretch gap-1 p-1 touch-manipulation">
            <TrainingButton onClick={() => saltar(-5)} label={t('cifra.barraVoltarSegundosAria', { s: 5 })}><Rewind size={18} /></TrainingButton>
            <TrainingButton onClick={togglePlay} label={playing ? t('cifra.videoPausar') : t('cifra.videoTocar')} className="flex-[2] bg-[#316ac5] text-white">
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </TrainingButton>
            <TrainingButton onClick={() => saltar(5)} label={t('cifra.barraAvancarSegundosAria', { s: 5 })}><FastForward size={18} /></TrainingButton>
            <TrainingButton onClick={alternarRecolhido} label={collapsed ? t('cifra.videoMostrar') : t('cifra.videoRecolher')}>
              {collapsed ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </TrainingButton>
            <TrainingButton onClick={fechar} label={t('cifra.videoFechar')} className="flex-1 text-[#cc3300]"><X size={18} /></TrainingButton>
          </div>
        )}

        {/* Vídeo: 16:9 preservado, a largura vem da janela. */}
        <div
          ref={videoRef}
          className="relative bg-black overflow-hidden aspect-video w-full
                     [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0"
        >
          <div ref={hostWrapRef} className="absolute inset-0" />
          {mediaType === 'audio' ? (
            <audio ref={audioRef} src={videoUrl} controls autoPlay={autoPlay}
              className="absolute inset-x-0 top-1/2 w-full -translate-y-1/2"
              onLoadedMetadata={event => {
                const audio = event.currentTarget;
                audio.currentTime = derivedToMedia(playbackStartTime(0, audioStart, 'audio'), cuts ?? []);
                if (Number.isFinite(audio.duration)) onDurationDetected(audio.duration);
              }}
              onPlay={event => {
                const audio = event.currentTarget;
                setPlaying(true);
                onPlayingClockChange({ readTime: sampleTime,
                  seek: seekCutTime, setRate: rate => { audio.playbackRate = rate; } });
              }}
              onPause={() => { setPlaying(false); if (!autoPlay) onPlayingClockChange(null); }}
              onEnded={() => { setPlaying(false); if (!autoPlay) onPlayingClockChange(null); }} />
          ) : !videoId ? (
            <div className="absolute inset-0 flex items-center justify-center text-center text-[11px] text-white/80 px-3">
              {t('cifra.videoNaoReconhecido')}
            </div>
          ) : !ytAllowed ? (
            <YouTubeJsGate className="absolute inset-0 bg-[#1a1a1a] text-white/90 [&_a]:text-white" />
          ) : failed ? (
            <div className="absolute inset-0 flex items-center justify-center text-center text-[11px] text-white/80 px-3">
              {t('cifra.videoFalhouPlayer')}
            </div>
          ) : null}
        </div>

        {/* Rodapé. A alça de redimensionar é a última peça da linha, e não um canto
            sobreposto: assim ela nunca cobre o link. Mouse: a marca XP de três riscos,
            discreta no canto. Dedo (`pointer-coarse`): o rodapé cresce para 44px, o alvo
            mínimo de toque, e a alça vira um botão separado por um filete, para não ser
            confundida com o link. O comportamento de cada uma está no hook. */}
        <div className={`${compact && collapsed ? 'hidden' : 'flex'} items-stretch text-[9px] pointer-coarse:text-[11px] text-gray-600`}>
          <div className="flex-1 min-w-0 px-2 py-0.5 pointer-coarse:py-0 flex items-center justify-between gap-2">
            <span className="truncate">{t(mediaType === 'audio' ? 'cifra.audioReferencia' : 'cifra.videoHospedado')}</span>
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#002fa7] font-bold hover:underline shrink-0 pointer-coarse:py-3"
            >
              {t(mediaType === 'audio' ? 'cifra.abrirGravacao' : 'cifra.videoAbrirNoYouTube')}
            </a>
          </div>
          <div
            {...canto}
            className={`shrink-0 touch-none cursor-nwse-resize ${encaixada ? 'hidden' : 'flex'} items-end justify-end w-4 p-0.5
                       pointer-coarse:w-11 pointer-coarse:h-11 pointer-coarse:p-1 pointer-coarse:items-center pointer-coarse:justify-center
                       pointer-coarse:border-l pointer-coarse:border-gray-400`}
            role="separator"
            aria-label={t('cifra.videoRedimensionar')}
            title={t('cifra.videoRedimensionar')}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="text-gray-500 pointer-coarse:hidden">
              <path d="M9 1 1 9M9 4 4 9M9 7 7 9" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <span
              aria-hidden
              className="hidden pointer-coarse:flex w-full h-full items-center justify-center bevel-out bg-[var(--color-winxp-panel)] border border-gray-500"
            >
              <MoveDiagonal2 size={16} className="text-gray-700" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

function TrainingButton({ onClick, label, className = 'flex-1 text-[#002fa7]', children }: {
  onClick(): void; label: string; className?: string; children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className={`bevel-out border border-gray-400 min-h-11 flex items-center justify-center active:border-t-gray-500 active:border-l-gray-500 ${className}`}>
      {children}
    </button>
  );
}
