import { useEffect, type RefObject } from 'react';
import { useLatest } from './useLatest';

/** Fecha um painel ao tocar fora de `ref` ou com Esc. `pointerdown` porque o iOS não propaga `click` de texto. */
export function useToqueFora(ref: RefObject<HTMLElement | null>, aberto: boolean, fechar: () => void) {
  const fecharRef = useLatest(fechar);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) fecharRef.current(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fecharRef.current(); };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto, ref, fecharRef]);
}
