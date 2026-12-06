import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { YTPlayer } from '../../../services/youtubeApi';
import type { BlocoDoRoteiro } from '../../../engine/mashup';
import { passosDoRoteiro, velocidadeDaConvidada, type BlocoCronometrado, type PassoDoPlayer } from '../../../engine/mashupSync';

/** Onde o vídeo que está tocando está agora, para a cifra acender a linha cantada. */
export interface PosicaoNosVideos {
  a: number | null;
  b: number | null;
}

interface Opcoes {
  playerA: RefObject<YTPlayer | null>;
  playerB: RefObject<YTPlayer | null>;
  roteiro: BlocoDoRoteiro[];
  tempos: BlocoCronometrado[];
  /** Ajuste de andamento da convidada, em %, vindo da análise. */
  ajustePct: number | null;
}

/** Depois de um seek, o player ainda devolve o tempo antigo por alguns instantes. */
const CARENCIA_DO_SEEK_MS = 700;
const INTERVALO_MS = 200;
/** Quanto antes da troca o próximo vídeo já vai para o ponto de entrada e carrega. */
const PRE_CARGA_S = 3;
const YT_TOCANDO = 1;
const YT_PAUSADO = 2;

/**
 * O maestro do mashup: qual vídeo toca, de onde até onde, e quando passar ao próximo trecho.
 *
 * Regra que não se negocia: UM vídeo por vez. Antes de dar play num, o outro é pausado, e o
 * relógio confere a cada volta que o outro continua parado (se alguém apertar o play dentro
 * do iframe dele, ele é pausado de novo). A fila vem de `passosDoRoteiro`: o bloco de mesma
 * harmonia toca a base e depois a convidada.
 *
 * Celular: o navegador só deixa um vídeo começar a partir de um toque do usuário. O primeiro
 * "tocar" destrava os dois players dentro do próprio clique, em volume zero e pausando na
 * mesma hora, sem som nenhum; depois disso os dois podem ser comandados à vontade.
 */
export function useMashupPlayer({ playerA, playerB, roteiro, tempos, ajustePct }: Opcoes) {
  const passos = useMemo(() => passosDoRoteiro(roteiro, tempos), [roteiro, tempos]);
  const [passo, setPasso] = useState(-1);
  const [tocando, setTocando] = useState(false);
  const [posicao, setPosicao] = useState<PosicaoNosVideos>({ a: null, b: null });
  const [velocidadeB, setVelocidadeB] = useState(1);

  const passoRef = useRef(-1);
  const inicioDoPasso = useRef(0);
  const destravado = useRef(false);
  /** Passo cujo vídeo já foi pré-posicionado, para não repetir o seek a cada volta. */
  const preCarregado = useRef(-1);
  /** A convidada pode estar acelerada: o tempo do vídeo corre mais rápido que o relógio. */
  const velocidadeBRef = useRef(1);
  /** Troca agendada para o instante exato do fim do trecho. */
  const trocaAgendada = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doPasso = useCallback((p: PassoDoPlayer) => ({
    este: p.musica === 'a' ? playerA.current : playerB.current,
    outro: p.musica === 'a' ? playerB.current : playerA.current,
  }), [playerA, playerB]);

  const parar = useCallback(() => {
    if (trocaAgendada.current) clearTimeout(trocaAgendada.current);
    trocaAgendada.current = null;
    playerA.current?.pauseVideo();
    playerB.current?.pauseVideo();
    setTocando(false);
  }, [playerA, playerB]);

  const irPara = useCallback((k: number) => {
    if (k < 0 || k >= passos.length) {
      parar();
      passoRef.current = -1;
      setPasso(-1);
      setPosicao({ a: null, b: null });
      return;
    }
    if (trocaAgendada.current) clearTimeout(trocaAgendada.current);
    trocaAgendada.current = null;
    const p = passos[k];
    const { este, outro } = doPasso(p);
    // Primeiro cala o outro, só depois toca este: nunca há um instante com os dois soando.
    outro?.pauseVideo();
    if (este) {
      // Se a pré-carga já deixou o vídeo no ponto, um seek novo só jogaria o buffer fora.
      if (Math.abs(este.getCurrentTime() - p.trecho.inicio) > 0.3) este.seekTo(p.trecho.inicio, true);
      este.setVolume?.(100);
      if (p.musica === 'b') {
        const rapidez = este.getAvailablePlaybackRates
          ? velocidadeDaConvidada(ajustePct, este.getAvailablePlaybackRates())
          : 1;
        este.setPlaybackRate?.(rapidez);
        velocidadeBRef.current = rapidez;
        setVelocidadeB(rapidez);
      }
      este.playVideo();
    }
    inicioDoPasso.current = Date.now();
    passoRef.current = k;
    setPasso(k);
    setTocando(true);
  }, [passos, doPasso, parar, ajustePct]);

  /** Destrava os players no gesto do usuário, sem som: volume zero, play e pausa em seguida. */
  const destravar = useCallback(() => {
    if (destravado.current) return;
    destravado.current = true;
    for (const player of [playerA.current, playerB.current]) {
      if (!player) continue;
      player.setVolume?.(0);
      player.playVideo();
      player.pauseVideo();
    }
  }, [playerA, playerB]);

  /** Toca a partir do bloco `bloco` do roteiro. Chamado direto do clique. */
  const tocarBloco = useCallback((bloco: number) => {
    destravar();
    irPara(passos.findIndex(p => p.bloco >= bloco));
  }, [destravar, irPara, passos]);

  const continuar = useCallback(() => {
    destravar();
    const k = passoRef.current;
    if (k < 0) return irPara(0);
    const { este, outro } = doPasso(passos[k]);
    outro?.pauseVideo();
    este?.playVideo();
    setTocando(true);
  }, [destravar, irPara, doPasso, passos]);

  const anterior = useCallback(() => {
    destravar();
    irPara(Math.max(0, passoRef.current - 1));
  }, [destravar, irPara]);

  const proximo = useCallback(() => {
    destravar();
    irPara(passoRef.current + 1);
  }, [destravar, irPara]);

  // O relógio só existe enquanto toca: parado, não há o que acompanhar.
  useEffect(() => {
    if (!tocando) return;
    const relogio = setInterval(() => {
      const k = passoRef.current;
      if (k < 0) return;
      const p = passos[k];
      const { este, outro } = doPasso(p);
      // A guarda da regra: se o outro voltou a tocar por qualquer motivo, ele para.
      if (outro?.getPlayerState?.() === YT_TOCANDO) outro.pauseVideo();
      // Sem o player desta música (vídeo que não carregou), o passo é pulado em vez de travar
      // a fila esperando um relógio que nunca anda.
      if (!este) return irPara(k + 1);
      const agora = este.getCurrentTime();
      setPosicao(p.musica === 'a' ? { a: agora, b: null } : { a: null, b: agora });
      if (Date.now() - inicioDoPasso.current < CARENCIA_DO_SEEK_MS) return;
      const falta = p.trecho.fim - agora;

      // Pré-carga: o próximo vídeo vai, PARADO, para o ponto de entrada e carrega enquanto
      // este termina. Só quando ele está pausado: num vídeo que ainda não começou, o seek do
      // YouTube dá play sozinho, e as duas músicas soariam juntas.
      const seguinte = passos[k + 1];
      if (seguinte && seguinte.musica !== p.musica && falta < PRE_CARGA_S && preCarregado.current !== k + 1) {
        const proximoPlayer = seguinte.musica === 'a' ? playerA.current : playerB.current;
        if (proximoPlayer?.getPlayerState?.() === YT_PAUSADO) {
          proximoPlayer.seekTo(seguinte.trecho.inicio, true);
          preCarregado.current = k + 1;
        }
      }

      if (falta <= 0) return irPara(k + 1);
      // Falta menos que uma volta do relógio: a troca é agendada para o instante exato, em
      // vez de esperar a próxima volta e atrasar até 200 ms.
      if (falta * 1000 < INTERVALO_MS && !trocaAgendada.current) {
        trocaAgendada.current = setTimeout(() => {
          trocaAgendada.current = null;
          if (passoRef.current === k) irPara(k + 1);
        }, (falta * 1000) / (p.musica === 'b' ? velocidadeBRef.current : 1));
      }
    }, INTERVALO_MS);
    return () => {
      clearInterval(relogio);
      if (trocaAgendada.current) clearTimeout(trocaAgendada.current);
      trocaAgendada.current = null;
    };
  }, [tocando, passos, doPasso, irPara, playerA, playerB]);

  // Trocar de músicas recomeça a fila do zero.
  useEffect(() => {
    passoRef.current = -1;
    // Uma fila nova invalida o passo tocando; é essa troca que o efeito existe para refletir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPasso(-1);
    setTocando(false);
    setPosicao({ a: null, b: null });
  }, [passos]);

  const atual = passo >= 0 ? passos[passo] : null;
  return {
    /** Índice do bloco do roteiro tocando agora, ou -1. */
    atual: atual?.bloco ?? -1,
    /** Qual das duas está soando agora. */
    musica: atual?.musica ?? null,
    tocando,
    posicao,
    velocidadeB,
    temPassos: passos.length > 0,
    tocarBloco,
    pausar: parar,
    continuar,
    anterior,
    proximo,
  };
}
