import type { BlocoDoRoteiro } from '../../../engine/mashup';

/** A base é sempre azul e a convidada sempre verde, em toda a tela: vídeo, cifra e roteiro. */
export const COR_DA_MUSICA = { a: '#002fa7', b: '#157a3d' } as const;

/** Blocos do roteiro: as duas juntas ganham o roxo, mistura das duas cores. */
export const COR_DO_BLOCO: Record<BlocoDoRoteiro['modo'], { borda: string; fundo: string; texto: string }> = {
  a: { borda: COR_DA_MUSICA.a, fundo: '#dce6f7', texto: COR_DA_MUSICA.a },
  b: { borda: COR_DA_MUSICA.b, fundo: '#dcefe2', texto: COR_DA_MUSICA.b },
  sobrepor: { borda: '#6b21a8', fundo: '#ece0f5', texto: '#6b21a8' },
};
