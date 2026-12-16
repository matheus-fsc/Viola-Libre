import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { mola } from '../engine/motion';
import { useSpringValue } from '../hooks/useSpringValue';

/** Passa uns pixels do ponto e volta, como a janela do vídeo quando a barra a empurra. */
const MOLA_DESDOBRA = mola(300, 0.68);
/** A mola assenta por tolerância de progresso (0,002), então anda em centenas de pixels. */
const ESCALA = 100;

/**
 * Abre e fecha o conteúdo pela altura, com mola, e acompanha se ele mudar de tamanho.
 * `children` vazio fecha; o que estava na tela continua montado até a altura chegar a zero.
 *
 * Enquanto anda, marca a barra fixa com `data-animando`: a janela do vídeo lê isso para
 * subir e descer junto, quadro a quadro, em vez de reagir depois.
 */
export function Desdobra({ children }: { children: ReactNode }) {
  const aberta = Boolean(children);
  const [naTela, setNaTela] = useState<ReactNode>(children);
  if (aberta && children !== naTela) setNaTela(children);

  const foraRef = useRef<HTMLDivElement>(null);
  const dentroRef = useRef<HTMLDivElement>(null);
  const altura = useSpringValue(x => {
    if (foraRef.current) foraRef.current.style.height = `${Math.max(0, x * ESCALA)}px`;
  }, 0, MOLA_DESDOBRA);

  const irPara = useCallback((px: number, aoChegar?: () => void) => {
    const barra = foraRef.current?.closest('[data-barra-fixa]');
    barra?.setAttribute('data-animando', '');
    altura.ir(px / ESCALA, () => {
      barra?.removeAttribute('data-animando');
      aoChegar?.();
    });
  }, [altura]);

  const montada = Boolean(naTela);
  useLayoutEffect(() => {
    const dentro = dentroRef.current;
    if (!montada || !dentro) return;
    const barra = foraRef.current?.closest('[data-barra-fixa]');
    if (!aberta) {
      irPara(0, () => setNaTela(null));
      return;
    }
    let ultima = -1;
    const medir = () => {
      const px = dentro.offsetHeight;
      if (px === ultima) return;
      ultima = px;
      irPara(px);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(dentro);
    return () => { observador.disconnect(); barra?.removeAttribute('data-animando'); };
  }, [aberta, montada, irPara]);

  if (!montada) return null;
  return (
    <div ref={foraRef} inert={!aberta} className="h-0 shrink-0 overflow-hidden">
      <div ref={dentroRef} className="flow-root">{naTela}</div>
    </div>
  );
}
