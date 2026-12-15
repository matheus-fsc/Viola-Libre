import { useEffect, useRef, useState, type RefObject } from 'react';
import { loadYouTubeApi, type YTPlayer } from '../../../services/youtubeApi';

/**
 * Um player do YouTube montado no elemento que recebe o `ref` devolvido, pronto para ser
 * comandado de fora.
 *
 * O ref é de CALLBACK e o elemento vive em estado, de propósito. Com um `useRef` comum, se o
 * vídeo chegasse antes do container existir na tela (a convidada carregou antes da base, e a
 * área do player só aparece com as duas), o efeito rodava sem onde montar e nunca mais
 * tentava: o player da convidada simplesmente não nascia. Com o elemento em estado, o efeito
 * roda de novo no instante em que o container aparece.
 *
 * Mesmo cuidado do `SourceVideoPanel`: o `YT.Player` SUBSTITUI pelo iframe o nó que recebe,
 * então ele ganha um nó criado à mão, e o React só governa o wrapper. Sem consentimento para
 * o JS do YouTube nada é carregado; quem chama mostra o `YouTubeJsGate` no lugar.
 */
export function useYouTubePlayer(
  videoId: string | null,
  permitido: boolean,
): { ref: (el: HTMLDivElement | null) => void; player: RefObject<YTPlayer | null>; pronto: boolean; falhou: boolean } {
  const player = useRef<YTPlayer | null>(null);
  const [wrap, setWrap] = useState<HTMLDivElement | null>(null);
  const [pronto, setPronto] = useState(false);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!wrap || !videoId || !permitido) return;
    let cancelado = false;
    const host = document.createElement('div');
    wrap.appendChild(host);
    loadYouTubeApi()
      .then(YT => {
        if (cancelado) return;
        player.current = new YT.Player(host, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
          events: { onReady: () => { if (!cancelado) setPronto(true); } },
        });
      })
      .catch(() => { if (!cancelado) setFalhou(true); });
    return () => {
      cancelado = true;
      setPronto(false);
      try { player.current?.destroy(); } catch { /* o player pode já ter sumido */ }
      player.current = null;
      wrap.replaceChildren();
    };
  }, [wrap, videoId, permitido]);

  return { ref: setWrap, player, pronto, falhou };
}
