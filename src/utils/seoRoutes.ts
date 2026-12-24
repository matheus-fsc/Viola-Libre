import type { SeoData } from '../hooks/useSeo';
import type { TabId } from '../hooks/useTabNavigation';
import type { Traduzir } from '../i18n';

/**
 * Título e descrição de cada seção fixa do site.
 *
 * Os TEXTOS moram no dicionário (`src/i18n/locales/*`, sob `seo.*`), porque são texto
 * traduzível como qualquer outro. O que fica aqui é o que NÃO se traduz: o caminho
 * canônico e a marca de noindex. A URL é a mesma nos dois idiomas de propósito, senão
 * a mesma página passaria a existir em dois endereços.
 *
 * Os textos são escritos para a busca, não para a UI: o rótulo da aba diz "Treinos e
 * Teoria" porque é o que cabe na aba, mas ninguém digita isso no Google. Por isso os
 * dois existem separados em vez de um derivar do outro.
 *
 * As rotas de cifra NÃO estão aqui: título e descrição delas dependem da música
 * carregada, e cada página daquela subárvore monta o seu (ver CifraViewer, SongList
 * e ArtistList).
 */
/** Abas com metadado fixo: todas menos a de cifras, que depende da música. */
export type AbaComSeo = Exclude<TabId, 'cifras'>;

type SeoFixo = Pick<SeoData, 'path' | 'noindex'>;

const TAB_ROTA: Record<Exclude<TabId, 'cifras'>, SeoFixo> = {
  desktop: { path: '/' },
  chords: { path: '/chords' },
  train: { path: '/treinos' },
  afinador: { path: '/afinador' },
  ear: { path: '/ouvido' },
  favorites: { path: '/favoritos' },
  // Painel de configuração, não conteúdo: o que ele mostra é a escolha de quem visita,
  // guardada no navegador dela. Para o rastreador a página é uma casca, e indexá-la só
  // gastaria orçamento. Fica fora do sitemap pelo mesmo motivo.
  preferencias: { path: '/preferencias', noindex: true },
  termos: { path: '/termos' },
  privacidade: { path: '/privacidade' },
  agradecimentos: { path: '/agradecimentos' },
  // Rascunho que vive no navegador de quem escreve: não existe no servidor, não tem
  // versão pública e não deve ser indexado. O robots.txt já bloqueia; o noindex cobre
  // o caso de a URL ser descoberta por um link de fora.
  minhascifras: { path: '/minhascifras', noindex: true },
};

/** Metadados da seção no idioma atual. Receba o `t` de `useT()` para reagir à troca. */
export function tabSeo(t: Traduzir, tab: Exclude<TabId, 'cifras'>): SeoData {
  return {
    title: t(`seo.${tab}.title`),
    description: t(`seo.${tab}.description`),
    ...TAB_ROTA[tab],
  };
}

/** Versões que continuam no índice além da principal: as de viola e a simplificada. */
const VERSAO_INDEXAVEL = /^(viola[a-z0-9-]*|simplificada)\.html$/;

/**
 * A versão fica fora do índice? A principal (`/cifras/artista/musica`) e as do Cifras de
 * Viola (`musica-cifrasdeviola`) nunca ficam. Das alternativas (`musica/<arquivo>.html`)
 * só ficam as de viola e a simplificada.
 *
 * As outras ("Versão 2", "Indefinida-1", "Ao vivo"...) repetem a mesma música com pequenas
 * diferenças. Milhares de páginas quase iguais, todas vindas de outro site, são o que a
 * política de conteúdo raspado do Google penaliza; e elas competem com a principal.
 * Continuam abertas e com `follow`: quem chega pelo seletor de versões não perde nada.
 */
export function versaoForaDoIndice(path: string): boolean {
  const partes = path.replace(/\/+$/, '').split('/');
  if (partes.length !== 5 || partes[1] !== 'cifras') return false;
  return !VERSAO_INDEXAVEL.test(partes[4].toLowerCase());
}

/** Página de uma cifra. Serve ao `CifraViewer` e ao HTML do servidor (`seoServidor`). */
export function cifraSeo(musica: string, artista: string, path: string): SeoData {
  return {
    title: `${musica}, de ${artista} (Cifra)`,
    description: `Cifra de ${musica}, de ${artista}, com os acordes desenhados no braço da viola caipira, violão e cavaquinho. Troque o tom e veja as variações de cada acorde.`,
    path,
    ...(versaoForaDoIndice(path) ? { noindex: true } : {}),
  };
}

/** Página de artista. `total` entra na descrição quando a lista já chegou. */
export function artistaSeo(artista: string, path: string, total = 0): SeoData {
  return {
    title: `Cifras de ${artista}`,
    description: `${total ? `${total} cifras` : 'Cifras'} de ${artista} para viola caipira, violão e cavaquinho, com os acordes no braço do instrumento e troca de tom.`,
    path,
  };
}
