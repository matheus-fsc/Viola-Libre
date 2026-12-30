/**
 * A imagem da prévia do link (WhatsApp, Telegram, redes): um cartão de 1200x630 que a API
 * desenha com a foto do artista e o nome da música.
 *
 * Os dados da foto são pedidos à parte da cifra e guardados por artista: todas as músicas dele
 * usam a mesma. Sem foto, ou com a API lenta, a prévia fica com a imagem padrão do site.
 */
import { API_PUBLICA, dadosDoCaminho, SITE_URL } from './siteMeta';

export interface FotoDaPrevia {
  url: string;
  /** O crédito é exigido pelas licenças livres: vai na descrição da imagem. */
  descricao: string;
}

const LIMITE_MS = 800;
const PAUSA_MS = 30_000;
const GUARDAR_S = 86_400;
/** Muda quando o formato guardado muda. */
const VERSAO = 'v2';
/** Muda quando o desenho do cartão muda, para os aplicativos buscarem o novo. */
const DESENHO = '1';

let pausadoAte = 0;

/** Só para teste. */
export const _retomarFotoNoTeste = (): void => { pausadoAte = 0; };

const borda = (): Cache | null =>
  typeof caches === 'undefined' ? null : (caches as unknown as { default?: Cache }).default ?? null;

const texto = (valor: unknown): string => typeof valor === 'string' ? valor.trim() : '';

/** `null` quando falta a foto ou o que é preciso para creditá-la. */
export function fotoDaWiki(artista: string, dados: unknown): FotoDaPrevia | null {
  const wiki = (dados ?? {}) as Record<string, unknown>;
  const caminho = texto(wiki.imagem_url);
  const autor = texto(wiki.imagem_autor);
  const licenca = texto(wiki.imagem_licenca);
  if (!/^\/api\/artistas\/[^/]+\/wiki\/foto$/.test(caminho) || !autor || !licenca) return null;
  // A data muda o endereço quando a foto é trocada: os aplicativos guardam a antiga por semanas.
  const versao = encodeURIComponent(texto(wiki.atualizado_em).slice(0, 10));
  return {
    url: `${API_PUBLICA}${caminho.replace(/foto$/, 'cartao.jpg')}?v=${DESENHO}${versao ? `-${versao}` : ''}`,
    descricao: `Foto do artista (${artista}). Autoria: ${autor}. Licença: ${licenca}.`,
  };
}

/** O cartão guardado é o do artista; o da música só acrescenta o nome dela ao endereço. */
export function cartaoDaPagina(foto: FotoDaPrevia | null, caminho: string): FotoDaPrevia | null {
  const musica = caminho.split('/')[3];
  return foto && musica ? { ...foto, url: foto.url.replace('/cartao.jpg', `/cartao/${musica}.jpg`) } : foto;
}

const AFINADOR: FotoDaPrevia = {
  url: `${SITE_URL}/og-afinador.jpg?v=1`,
  descricao: 'Afinador do Viola Libre: afine viola, violão e cavaquinho pelo microfone',
};

export async function consultarFoto(
  caminho: string,
  artista: string,
  chave: string | undefined,
  depois: (tarefa: Promise<unknown>) => void,
): Promise<FotoDaPrevia | null> {
  if (caminho === '/afinador') return AFINADOR;
  // Só páginas de cifra e de artista têm dados; as outras ficam com a imagem do site.
  if (!chave || !dadosDoCaminho(caminho)) return null;
  const endereco = `${API_PUBLICA}/api/artistas/${caminho.split('/')[2]}/wiki`;

  try {
    const cache = borda();
    const guardadoEm = `${endereco}?foto=${VERSAO}`;
    const guardada = await cache?.match(guardadoEm);
    if (guardada) return cartaoDaPagina(await guardada.json() as FotoDaPrevia | null, caminho);
    if (Date.now() < pausadoAte) return null;

    const resposta = await fetch(endereco, {
      headers: { 'X-Viola-Site': chave, 'User-Agent': 'viola-libre-pages/1', Accept: 'application/json' },
      signal: AbortSignal.timeout(LIMITE_MS),
    });
    if (!resposta.ok && resposta.status !== 404) throw new Error(`API respondeu ${resposta.status}`);
    const foto = resposta.ok ? fotoDaWiki(artista, await resposta.json()) : null;
    if (cache) {
      depois(cache.put(guardadoEm, new Response(JSON.stringify(foto), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${GUARDAR_S}` },
      })));
    }
    return cartaoDaPagina(foto, caminho);
  } catch {
    pausadoAte = Date.now() + PAUSA_MS;
    return null;
  }
}
