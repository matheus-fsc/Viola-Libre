export type PeriodoDoDia = 'manha' | 'dia' | 'tarde' | 'noite';

/** Em que céu a hora cai. Faixas fixas, sem pedir localização: um papel de parede não justifica isso. */
export function periodoDoDia(hora: number): PeriodoDoDia {
  if (hora < 5 || hora >= 19) return 'noite';
  if (hora < 8) return 'manha';
  if (hora < 17) return 'dia';
  return 'tarde';
}
