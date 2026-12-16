/**
 * Metadados de uma URL decididos só pelo caminho, para o HTML que sai do servidor.
 *
 * Sem isto toda URL do site entregava o mesmo `index.html`: título "Viola Libre" e
 * canônica da home. Quem não roda JavaScript (prévia do WhatsApp, vários robôs) via o
 * acervo inteiro como cópia da página inicial.
 *
 * De propósito NÃO consulta a API. A middleware roda em toda página, e cada visita de
 * robô viraria mais um pedido ao servidor que já é o gargalo. O preço é o nome vir do
 * slug, sem acento; quando o React monta, `useSeo` troca pelo nome certo.
 */
import { ptBR } from '../i18n/locales/pt-BR';
import type { SeoData } from '../hooks/useSeo';
import { artistaSeo, cifraSeo, tabSeo, type AbaComSeo } from './seoRoutes';
import { prettifySlug } from './siteMeta';

const ABAS: Record<string, AbaComSeo> = {
  '/chords': 'chords',
  '/treinos': 'train',
  '/afinador': 'afinador',
  '/ouvido': 'ear',
  '/favoritos': 'favorites',
  '/preferencias': 'preferencias',
  '/termos': 'termos',
  '/privacidade': 'privacidade',
  '/agradecimentos': 'agradecimentos',
  '/minhascifras': 'minhascifras',
};

/** Leituras da mesma cifra: valem pela cifra na prévia, mas não entram no índice. */
const VISTAS_DA_CIFRA = new Set(['timing', 'print', 'grafo']);

/** Slug do acervo. O que foge disto é endereço inventado e não vira título. */
const SLUG = /^[\p{L}\p{N}][\p{L}\p{N}._~-]*$/u;

function buscar(chave: string): string {
  let no: unknown = ptBR;
  for (const parte of chave.split('.')) no = (no as Record<string, unknown> | undefined)?.[parte];
  return typeof no === 'string' ? no : chave;
}

/**
 * `null` quando a rota não é conhecida: o HTML segue como está e o cliente resolve. A home
 * também dá `null`, porque o `index.html` já é escrito para ela.
 */
export function seoDoCaminho(pathname: string): SeoData | null {
  const caminho = pathname.replace(/\/+$/, '') || '/';

  const aba = Object.hasOwn(ABAS, caminho) ? ABAS[caminho] : undefined;
  if (aba) return tabSeo(buscar, aba);

  if (caminho === '/cifras') {
    return { title: ptBR.explorador.seoTitle, description: ptBR.explorador.seoDescription, path: caminho };
  }
  if (caminho === '/cifras/mashup') {
    return { title: ptBR.mashup.seoTitle, description: ptBR.mashup.seoDescription, path: caminho, noindex: true };
  }
  if (caminho === '/cifras/mashup/todos') {
    return { title: ptBR.mashups.seoTitle, description: ptBR.mashups.seoDescription, path: caminho, noindex: true };
  }
  if (caminho === '/cifras/gerar' || caminho.startsWith('/cifras/gerar/')) {
    return {
      title: ptBR.gerar.titulo,
      description: ptBR.gerar.descricaoSeo,
      path: caminho,
      noindex: caminho !== '/cifras/gerar',
    };
  }

  if (!caminho.startsWith('/cifras/')) return null;

  let partes: string[];
  try {
    partes = caminho.slice('/cifras/'.length).split('/').map(decodeURIComponent);
  } catch {
    return null; // `%` solto na URL
  }
  if (!partes.every(p => SLUG.test(p))) return null;

  const [artista, ...resto] = partes;
  const nomeArtista = prettifySlug(artista);
  if (resto.length === 0) return artistaSeo(nomeArtista, caminho);

  const vista = resto.length === 2 && VISTAS_DA_CIFRA.has(resto[1]);
  const musica = prettifySlug(vista ? resto[0] : resto.join('-'));
  return { ...cifraSeo(musica, nomeArtista, caminho), ...(vista ? { noindex: true } : {}) };
}
