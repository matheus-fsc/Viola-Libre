import api, { cabecalhoChavePublica, isAbortError } from './api';

/**
 * Os mashups que as pessoas já montaram e avaliaram, mais os conhecidos da internet.
 *
 * A lista pública é feita por gente, não pela máquina: o motor acha pares que casam na
 * harmonia, mas não sabe se a letra de um rap cabe ao lado de um louvor. Quem decide o que
 * aparece é quem montou o par e votou, e os mashups que alguém já publicou.
 *
 * Contrato com a API:
 *   GET /api/mashups/populares?limit=&offset=&musica=&ordem=votos|media|recentes
 *     → { total, pares: [{ a, b, votos, casa, media, ultima, conhecido }] }
 * Entram pares com pelo menos um voto ou marcados como conhecidos. Com 3 votos ou mais e
 * menos da metade dizendo que casa, o par sai da lista (o link direto continua valendo).
 *
 * Enquanto a rota não está no ar (404), vale `/mashups-conhecidos.json`, que o script
 * `enviar-conhecidos.mjs` grava localmente a partir da mesma lista que ele envia à API.
 */

export interface MusicaDoPar {
  cifra: string;
  titulo: string;
  artista: string;
}

export interface MashupConhecido {
  fonte: string;
  url: string;
  titulo?: string;
}

export interface ParPopular {
  a: MusicaDoPar;
  b: MusicaDoPar;
  votos: number;
  casa: number;
  media: number | null;
  /** Quando foi a última avaliação, ou null para um conhecido sem voto. */
  ultima: string | null;
  conhecido: MashupConhecido | null;
}

export interface PaginaDePopulares {
  total: number;
  pares: ParPopular[];
  /** De onde veio: a API ou o arquivo local de conhecidos. */
  origem: 'api' | 'arquivo';
}

export type OrdemDosPopulares = 'votos' | 'media' | 'recentes';

export interface FiltroDosPopulares {
  limit?: number;
  offset?: number;
  /** Só pares em que esta cifra ("artista/musica") é base ou convidada. */
  musica?: string;
  ordem?: OrdemDosPopulares;
}

/** O mesmo filtro e a mesma ordem da API, aplicados ao arquivo local. */
export function filtrarLocalmente(pares: ParPopular[], filtro: FiltroDosPopulares): ParPopular[] {
  const { musica, ordem = 'votos', offset = 0, limit = 50 } = filtro;
  const lista = pares.filter(p => !musica || p.a.cifra === musica || p.b.cifra === musica);
  const chave: Record<OrdemDosPopulares, (p: ParPopular) => number> = {
    votos: p => p.votos,
    media: p => p.media ?? -1,
    recentes: p => (p.ultima ? Date.parse(p.ultima) : 0),
  };
  return [...lista]
    .sort((x, y) => chave[ordem](y) - chave[ordem](x) || Number(!!y.conhecido) - Number(!!x.conhecido))
    .slice(offset, offset + limit);
}

async function doArquivo(filtro: FiltroDosPopulares, signal?: AbortSignal): Promise<PaginaDePopulares | null> {
  const resposta = await fetch('/mashups-conhecidos.json', { signal });
  if (!resposta.ok) return null;
  const { pares } = await resposta.json() as { pares: ParPopular[] };
  const todos = pares.filter(p => !filtro.musica || p.a.cifra === filtro.musica || p.b.cifra === filtro.musica);
  return { total: todos.length, pares: filtrarLocalmente(pares, filtro), origem: 'arquivo' };
}

/** Uma página dos populares, ou null quando nem a API nem o arquivo local respondem. */
export async function listarPopulares(filtro: FiltroDosPopulares = {}, signal?: AbortSignal): Promise<PaginaDePopulares | null> {
  try {
    const { data } = await api.get<Omit<PaginaDePopulares, 'origem'>>('/api/mashups/populares', {
      params: filtro,
      headers: cabecalhoChavePublica(),
      signal,
    });
    if (Array.isArray(data?.pares)) return { ...data, origem: 'api' };
  } catch (e) {
    if (isAbortError(e)) throw e;
    // 404 (rota ainda fora do ar) ou API fora: tenta o arquivo local.
  }
  try {
    return await doArquivo(filtro, signal);
  } catch (e) {
    if (isAbortError(e)) throw e;
    return null;
  }
}
