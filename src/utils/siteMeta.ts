/**
 * Identidade do site e montagem do título, sem React.
 *
 * Separado de `useSeo` porque a middleware do Pages (`functions/_middleware.ts`) usa as
 * mesmas regras no servidor, e não pode arrastar o React para dentro do Worker.
 */
export const SITE_NAME = 'Viola Libre';
export const SITE_URL = 'https://violalibre.com.br';

/**
 * Título completo, com o sufixo do site, exceto quando já é o nome do site.
 *
 * Separador `|` e não travessão: o travessão saiu do texto de interface do projeto
 * (ver `src/i18n/locales/pt-BR.ts`), e o título da aba é interface. A barra também é
 * o separador que buscador e leitor de tela tratam melhor numa linha só.
 */
export function fullTitle(title: string): string {
  return title === SITE_NAME ? title : `${title} | ${SITE_NAME}`;
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** `almir-sater` vira `Almir Sater`. O acento se perde: o slug não o guarda. */
export const prettifySlug = (slug: string): string =>
  slug.split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

export const API_PUBLICA = 'https://api.violalibre.com.br';

/** Segmentos de `/cifras/` que são telas do site, não artistas. */
const NAO_SAO_ARTISTAS = new Set(['gerar', 'mashup']);

/**
 * O endereço em JSON do que a página mostra, ou `null` quando ela não tem um.
 *
 * Vai no `<link rel="alternate">`: quem chega por fetch descobre os dados na própria página,
 * sem precisar conhecer o `llms.txt`.
 */
export function dadosDoCaminho(caminho: string): string | null {
  const [cifras, artista, ...musica] = caminho.split('/').filter(Boolean);
  if (cifras !== 'cifras' || !artista || NAO_SAO_ARTISTAS.has(artista)) return null;
  if (musica.length === 0) return `${API_PUBLICA}/api/artistas/${artista}/musicas`;
  if (musica.length === 2 && ['timing', 'print', 'grafo'].includes(musica[1])) return null;
  return `${API_PUBLICA}/api/cifra/${artista}/${musica.join('/')}`;
}
