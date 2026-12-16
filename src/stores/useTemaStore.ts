import { create } from 'zustand';
import { useIsMobile } from '../hooks/useIsMobile';

/**
 * Tema do telefone: tela inicial, papel de parede e a pele das telas.
 *
 * `null` é "nunca escolheu", e aí vale o cordel. Guardar o padrão como se fosse escolha
 * prenderia quem nunca escolheu a uma decisão que é nossa e pode mudar.
 */
export const TEMAS = ['cordel', 'ceu', 'cordas', 'classico'] as const;
export type Tema = (typeof TEMAS)[number];

const CHAVE = 'viola_libre_tema';

/** Valor desconhecido (tema que saiu do ar, storage mexido à mão) conta como não escolhido. */
export function lerTema(): Tema | null {
  try {
    const valor = localStorage.getItem(CHAVE);
    return TEMAS.find(tema => tema === valor) ?? null;
  } catch {
    return null;
  }
}

interface TemaState {
  escolhido: Tema | null;
  escolher: (tema: Tema) => void;
}

export const useTemaStore = create<TemaState>((set) => ({
  escolhido: lerTema(),
  escolher: (tema) => {
    try { localStorage.setItem(CHAVE, tema); } catch { /* vale só na sessão */ }
    set({ escolhido: tema });
  },
}));

/** O tema em uso agora neste aparelho. Os temas são do telefone: o computador é sempre o clássico. */
export function useTema(): Tema {
  const escolhido = useTemaStore(s => s.escolhido);
  const celular = useIsMobile();
  return celular ? escolhido ?? 'cordel' : 'classico';
}

/** O telefone está num dos temas de vidro? */
export function useTelefoneDeVidro(): boolean {
  return useTema() !== 'classico';
}
