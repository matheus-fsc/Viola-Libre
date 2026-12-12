import { create } from 'zustand';

/**
 * Arranjo da tela da cifra: onde ficam o painel, o reprodutor e o vídeo, e o que
 * aparece. Cada escolha é feita no lugar (o pin, o botão de mover) e revista em
 * Preferências; as duas telas escrevem aqui e concordam entre si.
 *
 * `restaurar` volta tudo isto e o que os componentes guardam sozinhos (seções
 * recolhidas, posição da janela do vídeo, melodia, pulsos, avisos dispensados) ao
 * padrão. Não toca em instrumento, idioma, notação, favoritos nem cifras salvas.
 */
export type PosicaoPainel = 'left' | 'top' | 'right';
/** Tamanho do card de acorde que aparece ao passar o mouse na letra. */
export type TamanhoCardAcorde = 'p' | 'm' | 'g';

const CHAVES = {
  playerFixo: 'viola_player_fixo',
  videoFixo: 'viola_video_fixo',
  acordesSincronizados: 'viola_synced_chords',
  posicaoPainel: 'viola_painel_posicao',
  tamanhoCardAcorde: 'viola_card_acorde_tamanho',
} as const;

/** Chaves (ou começos de chave) guardadas direto pelos componentes da cifra. */
const OUTRAS_CHAVES = [
  'viola_painel_recolhido_',
  'viola_video_janela_',
  'viola_melody_view',
  'viola_synced_melody',
  'viola_show_pulse',
  'viola_recording_transpose_dismissed:',
];

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}

function gravar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); } catch { /* vale só na sessão */ }
}

function lerPosicao(): PosicaoPainel | null {
  const valor = ler(CHAVES.posicaoPainel);
  return valor === 'left' || valor === 'top' || valor === 'right' ? valor : null;
}

function lerTamanho(): TamanhoCardAcorde {
  const valor = ler(CHAVES.tamanhoCardAcorde);
  return valor === 'p' || valor === 'g' ? valor : 'm';
}

interface InterfaceState {
  playerFixo: boolean;
  videoFixo: boolean;
  acordesSincronizados: boolean;
  /** null: o padrão do aparelho (em cima no celular, à esquerda no computador). */
  posicaoPainel: PosicaoPainel | null;
  tamanhoCardAcorde: TamanhoCardAcorde;
  setTamanhoCardAcorde: (valor: TamanhoCardAcorde) => void;
  setPlayerFixo: (valor: boolean) => void;
  setVideoFixo: (valor: boolean) => void;
  setAcordesSincronizados: (valor: boolean) => void;
  setPosicaoPainel: (valor: PosicaoPainel) => void;
  restaurar: () => void;
}

const padrao = () => ({ playerFixo: false, videoFixo: false, acordesSincronizados: true, posicaoPainel: null, tamanhoCardAcorde: 'm' as const });

export const useInterfaceStore = create<InterfaceState>((set) => ({
  playerFixo: ler(CHAVES.playerFixo) === '1',
  videoFixo: ler(CHAVES.videoFixo) === '1',
  acordesSincronizados: ler(CHAVES.acordesSincronizados) !== 'false',
  posicaoPainel: lerPosicao(),
  tamanhoCardAcorde: lerTamanho(),
  setTamanhoCardAcorde: (valor) => { gravar(CHAVES.tamanhoCardAcorde, valor); set({ tamanhoCardAcorde: valor }); },
  setPlayerFixo: (valor) => { gravar(CHAVES.playerFixo, valor ? '1' : '0'); set({ playerFixo: valor }); },
  setVideoFixo: (valor) => { gravar(CHAVES.videoFixo, valor ? '1' : '0'); set({ videoFixo: valor }); },
  setAcordesSincronizados: (valor) => { gravar(CHAVES.acordesSincronizados, String(valor)); set({ acordesSincronizados: valor }); },
  setPosicaoPainel: (valor) => { gravar(CHAVES.posicaoPainel, valor); set({ posicaoPainel: valor }); },
  restaurar: () => {
    try {
      const remover: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const chave = localStorage.key(i);
        if (chave && (Object.values(CHAVES).includes(chave as never) || OUTRAS_CHAVES.some(c => chave.startsWith(c)))) remover.push(chave);
      }
      remover.forEach(chave => localStorage.removeItem(chave));
    } catch { /* sem storage, só o estado volta */ }
    set(padrao());
  },
}));
