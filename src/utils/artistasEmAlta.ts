import type { GlobalSearchResult } from '../services/api';

export interface ArtistaEmAlta { slug: string; nome: string }

/**
 * Artistas em alta, tirados dos rankings de música.
 *
 * A API não tem ranking de artista. Cada música vale mais quanto mais alto está na sua lista,
 * e o artista soma as suas: quem tem várias músicas no ranking passa quem tem uma só, sem que
 * um sucesso isolado suma. Versões da mesma música contam uma vez por lista.
 */
export function artistasEmAlta(listas: GlobalSearchResult[][], limite: number): ArtistaEmAlta[] {
  const pontos = new Map<string, ArtistaEmAlta & { total: number }>();
  for (const lista of listas) {
    const vistas = new Set<string>();
    lista.forEach((musica, posicao) => {
      const chave = `${musica.artist_slug}/${musica.title.toLowerCase()}`;
      if (!musica.artist_slug || vistas.has(chave)) return;
      vistas.add(chave);
      const artista = pontos.get(musica.artist_slug) ?? { slug: musica.artist_slug, nome: musica.artist_name, total: 0 };
      artista.total += lista.length - posicao;
      pontos.set(musica.artist_slug, artista);
    });
  }
  return [...pontos.values()].sort((a, b) => b.total - a.total).slice(0, limite).map(({ slug, nome }) => ({ slug, nome }));
}
