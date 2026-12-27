/**
 * Mantém fora do índice o domínio de pré-visualização do Cloudflare Pages.
 *
 * O projeto é servido em dois endereços: `violalibre.com.br` e o
 * `viola-libre.pages.dev` que o Pages cria sozinho. O segundo entrega o site
 * INTEIRO, com o mesmo robots.txt permissivo — ou seja, uma cópia completa do
 * acervo num domínio rastreável. Pior: `api.violalibre.com.br/<qualquer-coisa
 * -fora-de-/api>` responde 301 para lá, então há um caminho ativo levando
 * rastreador para a duplicata.
 *
 * A canônica absoluta do `index.html` já aponta para o domínio real e ajuda,
 * mas depende de o Google resolvê-la. `X-Robots-Tag: noindex` não depende: vem
 * no cabeçalho, antes de qualquer HTML ou JavaScript.
 *
 * Por que middleware e não `_headers`: o `_headers` casa por CAMINHO, e o
 * caminho é idêntico nos dois domínios. Por que não `_redirects`: a
 * documentação do Pages é explícita em não suportar redirecionamento por
 * domínio ("Domain-level redirects" consta como não suportado). Sobra o
 * Functions.
 *
 * Duas respostas, conforme o endereço:
 * - `viola-libre.pages.dev`, o endereço de produção do Pages, responde 301 para o
 *   mesmo caminho em `violalibre.com.br`. Melhor que `noindex`: o redirecionamento
 *   leva para o domínio bom qualquer link que tenha apontado para a duplicata.
 * - `<hash>.viola-libre.pages.dev`, a prévia de cada deploy, continua abrindo (é
 *   útil para conferir um deploy antes de ir ao ar), só que marcada `noindex`.
 *
 * `follow` e não `nofollow` de propósito: queremos que o rastreador SIGA os
 * links e chegue às páginas equivalentes no domínio bom; só não queremos que
 * indexe estas.
 *
 * Preço disto: cada requisição que passa aqui é uma invocação de Worker, e a cota
 * grátis é de 100 mil por dia. Em outubro de 2026 o site recebia ~540 mil
 * requisições por dia, 90% de robôs, e a cota estourava diariamente. Por isso o
 * `public/_routes.json` tira desta função tudo o que é arquivo estático (bundle,
 * ícones, sitemaps, robots.txt, sw.js): só as páginas passam por aqui. Arquivo
 * novo na raiz de `public/` deve entrar lá também.
 */

import { seoDoCaminho } from '../src/utils/seoServidor';
import type { SeoData } from '../src/hooks/useSeo';
import { absoluteUrl, dadosDoCaminho, fullTitle, prettifySlug } from '../src/utils/siteMeta';
import { consultar, type Consulta } from '../src/utils/consultaServidor';
import { consultarFoto, type FotoDaPrevia } from '../src/utils/fotoServidor';

/**
 * Só o que a middleware usa do contexto do Pages Functions.
 *
 * Declarado à mão para não trazer `@cloudflare/workers-types` só por causa de
 * poucos campos, e para este arquivo continuar passando no `eslint .` sem
 * configuração extra.
 */
interface ContextoPages {
  request: Request;
  next: () => Promise<Response>;
  waitUntil: (tarefa: Promise<unknown>) => void;
  /**
   * `VIOLA_SITE_KEY` identifica o site para a API, que o limita numa faixa própria. Sem a
   * chave a middleware não consulta nada e as páginas saem só com os metadados do caminho:
   * é também o jeito de desligar a consulta.
   */
  env: { VIOLA_SITE_KEY?: string };
}

/** Domínios cujo conteúdo não deve entrar no índice de busca. */
const HOSPEDEIROS_NAO_INDEXAVEIS = /(^|\.)pages\.dev$/i;

/** O endereço de produção do Pages, que vira redirecionamento para o domínio. */
const HOSPEDEIRO_DE_PRODUCAO_DO_PAGES = 'viola-libre.pages.dev';
const DOMINIO = 'https://violalibre.com.br';

/** O pedaço do HTMLRewriter do runtime da Cloudflare que se usa aqui. */
interface Elemento {
  setAttribute(nome: string, valor: string): void;
  setInnerContent(texto: string): void;
  append(html: string, opcoes: { html: boolean }): void;
  remove(): void;
}
declare const HTMLRewriter: new () => {
  on(seletor: string, tratador: { element(el: Elemento): void }): InstanceType<typeof HTMLRewriter>;
  transform(resposta: Response): Response;
};

/**
 * Escreve título, descrição, canônica e Open Graph da rota no HTML que sai daqui.
 *
 * As tags já existem no `index.html`; só o conteúdo muda, então continua havendo uma de
 * cada e o `useSeo` segue atualizando as mesmas. O HTMLRewriter escapa texto e atributo.
 */
function comMetadados(resposta: Response, seoDoEndereco: SeoData, consulta: Consulta, foto: FotoDaPrevia | null): Response {
  const inexistente = consulta.tipo === 'inexistente';
  const pagina = consulta.tipo === 'achou' ? consulta.conteudo : null;
  const seo = pagina?.seo ?? seoDoEndereco;
  const noindex = inexistente || seo.noindex;

  const titulo = fullTitle(seo.title);
  const url = absoluteUrl(seo.path);
  const conteudo = (valor: string) => ({ element: (el: Elemento) => el.setAttribute('content', valor) });

  const reescrita = new HTMLRewriter()
    .on('title', { element: el => el.setInnerContent(titulo) })
    .on('link[rel="canonical"]', { element: el => el.setAttribute('href', url) })
    .on('meta[name="description"]', conteudo(seo.description))
    .on('meta[property="og:title"]', conteudo(titulo))
    .on('meta[property="og:description"]', conteudo(seo.description))
    .on('meta[property="og:url"]', conteudo(url))
    .on('meta[name="twitter:title"]', conteudo(titulo))
    .on('meta[name="twitter:description"]', conteudo(seo.description));
  if (foto && !inexistente) {
    // Tipo e medidas do index.html são da imagem padrão. `summary` mostra a foto em quadrado:
    // muitas são retratos, e a faixa larga cortaria o rosto.
    const tirar = { element: (el: Elemento) => el.remove() };
    reescrita
      .on('meta[property="og:image"]', conteudo(foto.url))
      .on('meta[property="og:image:alt"]', conteudo(foto.descricao))
      .on('meta[property="og:image:type"]', tirar)
      .on('meta[property="og:image:width"]', tirar)
      .on('meta[property="og:image:height"]', tirar)
      .on('meta[name="twitter:card"]', conteudo('summary'))
      .on('meta[name="twitter:image"]', conteudo(foto.url));
  }
  const dados = noindex ? null : dadosDoCaminho(seo.path);
  if (noindex || dados) {
    reescrita.on('head', {
      element: el => {
        if (noindex) el.append('<meta name="robots" content="noindex, follow">', { html: true });
        if (dados) el.append(`<link rel="alternate" type="application/json" href="${encodeURI(decodeURI(dados))}">`, { html: true });
      },
    });
  }
  if (pagina) {
    // Os marcadores deixam o service worker tirar isto da casca que ele guarda.
    reescrita.on('#root', {
      element: el => el.append(`<!--conteudo-->${pagina.html}<!--/conteudo-->`, { html: true }),
    });
  }
  const pronta = reescrita.transform(resposta);
  // O Pages responde 200 para qualquer caminho; aqui a API já disse que este não existe.
  return inexistente ? new Response(pronta.body, { status: 404, headers: pronta.headers }) : pronta;
}

export const onRequest = async (context: ContextoPages): Promise<Response> => {
  let url: URL;
  try {
    url = new URL(context.request.url);
  } catch {
    // URL ilegível não deveria acontecer, mas se acontecer o certo é entregar a
    // resposta como veio: esta middleware existe para marcar uma duplicata, não
    // para decidir se o site responde.
    return context.next();
  }

  if (url.hostname.toLowerCase() === HOSPEDEIRO_DE_PRODUCAO_DO_PAGES) {
    return Response.redirect(DOMINIO + url.pathname + url.search, 301);
  }

  const seo = seoDoCaminho(url.pathname);
  const chave = seo && ['GET', 'HEAD'].includes(context.request.method) ? context.env.VIOLA_SITE_KEY : undefined;
  const depois = context.waitUntil.bind(context);
  const [original, consulta, foto] = await Promise.all([
    context.next(),
    seo && !seo.noindex ? consultar(seo.path, chave, depois) : { tipo: 'semResposta' } as const,
    seo ? consultarFoto(seo.path, prettifySlug(seo.path.split('/')[2] ?? ''), chave, depois) : null,
  ]);
  const ehPagina = original.status === 200 && original.headers.get('content-type')?.includes('text/html');
  const resposta = seo && ehPagina ? comMetadados(original, seo, consulta, foto) : original;
  if (!HOSPEDEIROS_NAO_INDEXAVEIS.test(url.hostname)) return resposta;

  // A resposta do `next()` vem com cabeçalhos imutáveis; recriar é o jeito
  // suportado de acrescentar um.
  const comMarca = new Response(resposta.body, resposta);
  comMarca.headers.set('X-Robots-Tag', 'noindex, follow');
  return comMarca;
};
