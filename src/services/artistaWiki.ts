/*
 * A mini wiki do artista (GET /api/artistas/{slug}/wiki).
 *
 * Os dados vêm do Wikidata, da Wikipedia e do Wikimedia Commons, e cada fonte cobra o seu
 * crédito. A regra daqui é uma só: o que chega sem o crédito exigido não é mostrado. A API
 * já filtra; isto é a segunda tranca, porque publicar foto sem autor é um erro que não se
 * desfaz com um deploy.
 */
import { z } from 'zod';

const texto = z.string().trim().min(1).nullish().catch(null);
const lista = z.array(z.string().trim().min(1)).nullish().catch(null);

const esquema = z.object({
  qid: texto,
  resumo: texto,
  resumo_url: texto,
  resumo_licenca: texto,
  imagem_url: texto,
  imagem_autor: texto,
  imagem_licenca: texto,
  imagem_licenca_url: texto,
  imagem_pagina_url: texto,
  nascimento_ou_formacao: texto,
  origem: texto,
  generos: lista,
  integrantes: lista,
  links: z.array(z.object({ rotulo: z.string().trim().min(1), url: z.string() })).nullish().catch(null),
});

export interface ArtistaWiki {
  wikidataUrl: string | null;
  resumo: { texto: string; url: string; licenca: string } | null;
  foto: { url: string; autor: string; licenca: string; licencaUrl: string | null; paginaUrl: string } | null;
  inicio: string | null;
  origem: string | null;
  generos: string[];
  integrantes: string[];
  links: { rotulo: string; url: string }[];
}

/** Só https vira link: um `javascript:` vindo de dado editável por qualquer um não pode passar. */
function urlSegura(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

/**
 * A miniatura que vem junto na lista de artistas. Segue a mesma tranca da foto grande: sem
 * autor e licença não aparece. O crédito completo, com links, fica na página do artista.
 */
export function lerFotoDaLista(
  a: { imagem_url?: string | null; imagem_autor?: string | null; imagem_licenca?: string | null },
  baseDaApi = '',
): { url: string; autor: string; licenca: string } | null {
  if (!a.imagem_url?.startsWith('/api/') || !a.imagem_autor || !a.imagem_licenca) return null;
  return { url: `${baseDaApi}${a.imagem_url}`, autor: a.imagem_autor, licenca: a.imagem_licenca };
}

/** A versão de 128 px (3 a 5 KB, já quadrada) da foto grande (35 a 100 KB), para círculos e listas. */
export const miniaturaDaFoto = (url: string) => (/\/wiki\/foto$/.test(url) ? `${url}/128` : url);

/** O Commons escreve "Public domain" em inglês; as licenças CC são nomes próprios e ficam como estão. */
export const ehDominioPublico = (licenca: string) => /^public domain$/i.test(licenca);

/** Devolve null quando não há nada que valha mostrar. */
export function lerArtistaWiki(bruto: unknown, baseDaApi = ''): ArtistaWiki | null {
  const lido = esquema.safeParse(bruto);
  if (!lido.success) return null;
  const d = lido.data;

  const resumoUrl = urlSegura(d.resumo_url);
  const paginaUrl = urlSegura(d.imagem_pagina_url);
  // A foto sai da nossa API, nunca direto do Wikimedia: assim o IP de quem visita não vai
  // para um terceiro só por abrir a página de um artista.
  const fotoLocal = d.imagem_url?.startsWith('/api/') ? `${baseDaApi}${d.imagem_url}` : null;

  const wiki: ArtistaWiki = {
    wikidataUrl: d.qid && /^Q\d+$/.test(d.qid) ? `https://www.wikidata.org/wiki/${d.qid}` : null,
    resumo: d.resumo && resumoUrl && d.resumo_licenca
      ? { texto: d.resumo, url: resumoUrl, licenca: d.resumo_licenca }
      : null,
    foto: fotoLocal && d.imagem_autor && d.imagem_licenca && paginaUrl
      ? { url: fotoLocal, autor: d.imagem_autor, licenca: d.imagem_licenca, licencaUrl: urlSegura(d.imagem_licenca_url), paginaUrl }
      : null,
    inicio: d.nascimento_ou_formacao ?? null,
    origem: d.origem ?? null,
    generos: d.generos ?? [],
    integrantes: d.integrantes ?? [],
    links: (d.links ?? []).filter(l => urlSegura(l.url)),
  };

  const temAlgo = wiki.resumo || wiki.foto || wiki.inicio || wiki.origem
    || wiki.generos.length || wiki.integrantes.length || wiki.links.length;
  return temAlgo ? wiki : null;
}

/** "João Bosco" → "JB"; artigos e preposições não contam ("Vinicius de Moraes" → "VM"). */
export function iniciaisDoArtista(nome: string): string {
  const palavras = nome.split(/\s+/).map(p => p.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
  const fortes = palavras.filter(p => !/^(de|da|do|das|dos|e|the|of|and)$/i.test(p));
  const base = fortes.length ? fortes : palavras;
  if (base.length === 0) return '?';
  const letras = base.length === 1 ? [base[0]] : [base[0], base[base.length - 1]];
  return letras.map(p => [...p][0]).join('').toUpperCase();
}
