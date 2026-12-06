import api, { cabecalhoChavePublica, isAbortError } from './api';
import type { IndiceDeMashups } from '../engine/mashupIndice';

/**
 * O índice de todos os mashups do acervo, já aberto para a tela.
 *
 * Quem calcula é `scripts/gerar-mashups.mjs` (o mesmo motor da página); a API só guarda e
 * serve, com o resumo dos votos junto:
 *   GET /api/mashups/indice → o índice como foi enviado, mais `votos`
 *
 * Enquanto a API não tem índice (404), vale o arquivo que o script grava em
 * `public/mashups-indice.json`: dá para gerar e olhar localmente sem depender do deploy.
 */

export interface MusicaDoIndice {
  cifra: string;
  titulo: string;
  artista: string;
}

export interface VotosDoPar {
  votos: number;
  casa: number;
  media: number | null;
}

export interface ParDoIndice {
  base: MusicaDoIndice;
  convidada: MusicaDoIndice;
  /** Nota final de 0 a 1, já com a raridade. */
  nota: number;
  harmonia: number;
  raridade: number;
  familia: number;
  /** Quanto a convidada precisa acelerar, em %, ou null sem BPM. */
  ajuste: number | null;
  votos?: VotosDoPar;
}

export interface FamiliaDoIndice {
  id: number;
  /** Cada trecho da passagem como lista de graus: [["I", "II", "IV"]]. */
  trechos: string[][];
  /** Os pares da família, do melhor para o pior. */
  pares: ParDoIndice[];
  /** Quantas músicas diferentes aparecem nos pares. */
  musicas: number;
}

export interface IndiceAberto {
  geradoEm: string;
  versaoMotor?: string;
  pares: ParDoIndice[];
  /** Da maior para a menor. */
  familias: FamiliaDoIndice[];
  /** De onde veio: a API ou o arquivo gerado localmente. */
  origem: 'api' | 'arquivo';
}

type IndiceComVotos = IndiceDeMashups & { versaoMotor?: string; votos?: Record<string, VotosDoPar> };

/** Abre o formato compacto (tuplas e índices) em objetos para a tela. */
export function abrirIndice(bruto: IndiceComVotos, origem: IndiceAberto['origem']): IndiceAberto {
  const musicas = bruto.musicas.map(([cifra, titulo, artista]) => ({ cifra, titulo, artista }));
  const pares: ParDoIndice[] = bruto.pares.flatMap(([b, c, nota, harmonia, raridade, familia, ajuste]) => {
    const base = musicas[b];
    const convidada = musicas[c];
    if (!base || !convidada || !bruto.familias[familia]) return [];
    const votos = bruto.votos?.[`${base.cifra}||${convidada.cifra}`];
    return [{ base, convidada, nota, harmonia, raridade, familia, ajuste, ...(votos && { votos }) }];
  });
  const porFamilia = new Map<number, ParDoIndice[]>();
  for (const par of pares) {
    const lista = porFamilia.get(par.familia) ?? [];
    lista.push(par);
    porFamilia.set(par.familia, lista);
  }
  const familias = [...porFamilia.entries()]
    .map(([id, lista]) => ({
      id,
      trechos: bruto.familias[id].graus.map(t => t.split(' ')),
      pares: lista.sort((x, y) => y.nota - x.nota),
      musicas: new Set(lista.flatMap(p => [p.base.cifra, p.convidada.cifra])).size,
    }))
    .sort((x, y) => y.pares.length - x.pares.length || y.pares[0].nota - x.pares[0].nota);
  return {
    geradoEm: bruto.geradoEm,
    ...(bruto.versaoMotor && { versaoMotor: bruto.versaoMotor }),
    pares: [...pares].sort((x, y) => y.nota - x.nota),
    familias,
    origem,
  };
}

/** O índice, ou null quando nem a API nem o arquivo local têm um. */
export async function carregarIndice(signal?: AbortSignal): Promise<IndiceAberto | null> {
  try {
    const { data } = await api.get<IndiceComVotos>('/api/mashups/indice', { headers: cabecalhoChavePublica(), signal });
    if (data?.pares) return abrirIndice(data, 'api');
  } catch (e) {
    if (isAbortError(e)) throw e;
    // 404 (nada enviado ainda) ou API fora: tenta o arquivo local.
  }
  try {
    const resposta = await fetch('/mashups-indice.json', { signal });
    if (!resposta.ok) return null;
    return abrirIndice(await resposta.json() as IndiceComVotos, 'arquivo');
  } catch (e) {
    if (isAbortError(e)) throw e;
    return null;
  }
}

let emCache: Promise<IndiceAberto | null> | null = null;

/**
 * O índice, buscado uma vez por visita. A lista de todos e as sugestões da página do par
 * usam o mesmo, sem baixar de novo ao navegar entre elas. Uma falha não fica guardada.
 */
export function carregarIndiceEmCache(): Promise<IndiceAberto | null> {
  emCache ??= carregarIndice().catch(() => null).then(indice => {
    if (!indice) emCache = null;
    return indice;
  });
  return emCache;
}
