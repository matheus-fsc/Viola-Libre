import type { GlobalSearchResult } from '../services/api';

/**
 * A última versão de cada ranking, guardada no aparelho.
 *
 * A API para alguns minutos por dia no backup, e sem isto a tela inicial perdia metade do
 * conteúdo nessa hora. Também evita o pulo da página enquanto a lista nova não chega.
 */
const CHAVE = 'viola_libre_ranking_';

export function lerUltimaLista(nome: string): GlobalSearchResult[] {
  try {
    const lista: unknown = JSON.parse(localStorage.getItem(CHAVE + nome) ?? '[]');
    return Array.isArray(lista)
      ? lista.filter(m => typeof m?.title === 'string' && typeof m?.slug === 'string' && typeof m?.artist_slug === 'string' && typeof m?.artist_name === 'string')
      : [];
  } catch {
    return [];
  }
}

export function guardarUltimaLista(nome: string, lista: GlobalSearchResult[]) {
  if (lista.length === 0) return;
  try { localStorage.setItem(CHAVE + nome, JSON.stringify(lista)); } catch { /* sem espaço: fica sem a reserva */ }
}
