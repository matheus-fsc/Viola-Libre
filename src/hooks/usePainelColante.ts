import { useCallback, useEffect, useState } from 'react';

const MARGEM = 8;
/** A barra de tarefas do XP (40px) fica fixa embaixo e cobriria o fim do painel. */
const MARGEM_BAIXO = 48;

/**
 * Painel lateral que acompanha a rolagem sem barra própria.
 * Cabendo na tela, gruda no topo. Mais alto que a tela, rola junto com a
 * página até mostrar o fim e só então gruda: o `top` negativo do sticky
 * deixa a parte de baixo sempre alcançável.
 *
 * Ref de callback: o painel monta e desmonta quando muda de lado, e os
 * observadores acompanham o elemento da vez sem refazer nada a cada render.
 */
export function usePainelColante<T extends HTMLElement>({ topo = MARGEM }: { topo?: number } = {}) {
  const [el, setEl] = useState<T | null>(null);
  const [top, setTop] = useState(topo);
  const ref = useCallback((node: T | null) => setEl(node), []);
  useEffect(() => {
    if (!el) return;
    const medir = () => setTop(Math.min(topo, window.innerHeight - el.offsetHeight - MARGEM_BAIXO));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    window.addEventListener('resize', medir);
    return () => {
      observador.disconnect();
      window.removeEventListener('resize', medir);
    };
  }, [el, topo]);
  return { ref, top };
}
