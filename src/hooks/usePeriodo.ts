import { useEffect, useLayoutEffect, useState } from 'react';
import { useTema } from '../stores/useTemaStore';
import { periodoDoDia, type PeriodoDoDia } from '../utils/periodoDoDia';

/** Em desenvolvimento, `?periodo=tarde` força um período até a aba fechar. */
function lerPeriodo(): PeriodoDoDia {
  if (import.meta.env.DEV) {
    const pedido = new URLSearchParams(window.location.search).get('periodo');
    if (pedido) sessionStorage.setItem('periodo', pedido);
    const forcado = sessionStorage.getItem('periodo');
    if (forcado) return forcado as PeriodoDoDia;
  }
  return periodoDoDia(new Date().getHours());
}

/** O período do dia no relógio do aparelho. Só redesenha quem usa quando o período vira. */
export function usePeriodo(): PeriodoDoDia {
  const [periodo, setPeriodo] = useState(lerPeriodo);
  useEffect(() => {
    const id = setInterval(() => setPeriodo(lerPeriodo()), 30_000);
    return () => clearInterval(id);
  }, []);
  return periodo;
}

/** Marca o <html> com a hora do tema Cordel: é de lá que saem as cores das telas. */
export function useHoraDoCordel(): void {
  const periodo = usePeriodo();
  const cordel = useTema() === 'cordel';
  useLayoutEffect(() => {
    if (cordel) document.documentElement.dataset.cordel = periodo;
    else delete document.documentElement.dataset.cordel;
  }, [cordel, periodo]);
}
