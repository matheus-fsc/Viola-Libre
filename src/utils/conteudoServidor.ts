/**
 * O conteúdo de uma página em HTML puro, para quem não roda JavaScript.
 *
 * Robôs de busca com IA e agentes que só fazem fetch recebiam o `index.html` vazio. Aqui sai
 * o que identifica a música (nome, artista, tom, acordes, links), nunca a letra: ela é de
 * quem a escreveu, e a página completa continua sendo o lugar de lê-la.
 *
 * O mesmo HTML vai para todo mundo, pessoa ou robô. Ele fica dentro de `#root`, e o React o
 * substitui ao montar.
 */
import { detectKey } from '../engine/detectKey';
import { acordesDaCifra, acordesDistintos } from '../services/cifraChords';
import { artistaSeo, cifraSeo } from './seoRoutes';
import { absoluteUrl, dadosDoCaminho, prettifySlug } from './siteMeta';
import type { SeoData } from '../hooks/useSeo';

/** Uma página de artista não precisa de mais que isto para ser entendida. */
export const MAXIMO_DE_MUSICAS = 200;

/**
 * Acima disto o tom não é calculado. O plano grátis do Workers dá 10 ms de CPU por pedido; o
 * comum é gastar uns 2, mas uma música enorme passava de 7 só aqui.
 */
const MAXIMO_DE_ACORDES_PARA_O_TOM = 200;

export interface ConteudoDaPagina {
  html: string;
  /** Com o nome certo, acentuado, que o caminho da URL não guarda. */
  seo: SeoData;
}

const escapar = (texto: string): string =>
  texto.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const texto = (valor: unknown): string | null =>
  typeof valor === 'string' && valor.trim() ? valor.trim() : null;

const link = (caminho: string, rotulo: string): string =>
  `<a href="${escapar(absoluteUrl(caminho))}">${escapar(rotulo)}</a>`;

/** Cores próprias: aparece por um instante antes do React, sobre o fundo de qualquer tema. */
const moldura = (miolo: string): string =>
  `<main style="max-width:44rem;margin:1rem auto;padding:1rem;background:#fffdf7;color:#1f1a17;font:16px/1.6 system-ui,sans-serif">${miolo}</main>`;

/** `null` quando a resposta não é uma cifra utilizável: a página sai como saía antes. */
export function conteudoDaCifra(caminho: string, dados: unknown): ConteudoDaPagina | null {
  if (typeof dados !== 'object' || dados === null) return null;
  const { title, artist_name, artist_genre, content_html, version_name } = dados as Record<string, unknown>;
  const musica = texto(title);
  if (!musica) return null;

  const slugDoArtista = caminho.split('/')[2];
  const artista = texto(artist_name) ?? prettifySlug(slugDoArtista);
  const todos = acordesDaCifra(typeof content_html === 'string' ? content_html : '');
  const acordes = acordesDistintos(todos);
  const tom = todos.length <= MAXIMO_DE_ACORDES_PARA_O_TOM ? detectKey(todos) : null;
  const genero = texto(artist_genre);
  const versao = texto(version_name);

  const itens = [
    `<li>Artista: ${link(`/cifras/${slugDoArtista}`, artista)}</li>`,
    genero && `<li>Gênero: ${escapar(genero)}</li>`,
    versao && versao !== 'Principal' && `<li>Versão: ${escapar(versao)}</li>`,
    // O tom é estimado pelos acordes. Com confiança baixa, calar é melhor que chutar.
    tom && tom.confidence !== 'baixa' && `<li>Tom provável: ${escapar(tom.nome)}</li>`,
    acordes.length > 0 && `<li>Acordes: ${escapar(acordes.join(', '))}</li>`,
  ].filter(Boolean).join('');

  return {
    seo: cifraSeo(musica, artista, caminho),
    html: moldura(
      `<h1>${escapar(`${musica}, de ${artista}`)}</h1><ul>${itens}</ul>`
      + '<p>A página completa mostra a cifra, os acordes desenhados no braço da viola caipira, do violão e do cavaquinho, a troca de tom e as afinações. Ela precisa de JavaScript.</p>'
      + `<p>${link('/cifras', 'Explorar o acervo')}</p>`,
    ),
  };
}

/** `null` quando a lista vem vazia: sem músicas não há página de artista. */
export function conteudoDoArtista(caminho: string, dados: unknown): ConteudoDaPagina | null {
  if (!Array.isArray(dados)) return null;
  const porTitulo = new Map<string, { titulo: string; slug: string }>();
  for (const item of dados as Record<string, unknown>[]) {
    const titulo = texto(item?.title);
    const slug = texto(item?.slug);
    // A lista traz uma linha por versão; a primeira de cada título basta.
    if (titulo && slug && !porTitulo.has(titulo.toLowerCase())) porTitulo.set(titulo.toLowerCase(), { titulo, slug });
  }
  if (porTitulo.size === 0) return null;

  const artista = prettifySlug(caminho.split('/')[2]);
  const musicas = [...porTitulo.values()];
  const visiveis = musicas.slice(0, MAXIMO_DE_MUSICAS);
  const resto = musicas.length - visiveis.length;
  return {
    seo: artistaSeo(artista, caminho, musicas.length),
    html: moldura(
      `<h1>${escapar(`Cifras de ${artista}`)}</h1><p>${musicas.length} ${musicas.length === 1 ? 'música' : 'músicas'} no acervo.</p>`
      + `<ul>${visiveis.map(m => `<li>${link(`${caminho}/${m.slug}`, m.titulo)}</li>`).join('')}</ul>`
      + (resto > 0 ? `<p>E mais ${resto}. A lista inteira está nos <a href="${escapar(dadosDoCaminho(caminho)!)}">dados em JSON</a>.</p>` : '')
      + `<p>${link('/cifras', 'Explorar o acervo')}</p>`,
    ),
  };
}
