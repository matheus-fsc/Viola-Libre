import { useCallback, useEffect, useState } from 'react';

/**
 * Diz se o elemento tem pelo menos `minimo` px de largura. Espelha em JS uma
 * container query, para decisões que o CSS sozinho não toma (o que renderizar).
 */
export function useLarguraMinima<T extends HTMLElement>(minimo: number) {
  const [el, setEl] = useState<T | null>(null);
  const [cabe, setCabe] = useState(false);
  const ref = useCallback((node: T | null) => setEl(node), []);
  useEffect(() => {
    if (!el) return;
    const observador = new ResizeObserver(([entrada]) => setCabe(entrada.contentRect.width >= minimo));
    observador.observe(el);
    return () => observador.disconnect();
  }, [el, minimo]);
  return { ref, cabe };
}
