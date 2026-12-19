/**
 * Separa "não existe" de "não deu para buscar agora".
 *
 * A diferença importa para a busca: a tela de cifra inexistente leva `noindex`, e até
 * 15/12/2026 qualquer falha da API (429 do limitador, 5xx, rede) caía nela. O Googlebot
 * encontrava uma dessas, lia o `noindex` e tirava do índice uma cifra que existe. O
 * Search Console mostrava 34.409 páginas "excluídas pela tag noindex", e as dez
 * conferidas à mão respondiam 200 na API.
 */
import { ehManutencao } from './manutencao';

interface ErroHttp {
  response?: { status?: number; data?: unknown };
}

const respostaDe = (erro: unknown) =>
  typeof erro === 'object' && erro !== null ? (erro as ErroHttp).response : undefined;

/**
 * Vale a pena refazer o pedido? Rede caída, limitador e erro do servidor, sim. A janela
 * de manutenção fica de fora porque já tem repetição própria no interceptor do axios.
 */
export function ehTransitoria(erro: unknown): boolean {
  if (foiAbortado(erro)) return false;
  const resposta = respostaDe(erro);
  if (ehManutencao(resposta?.status, resposta?.data)) return false;
  const status = resposta?.status;
  if (status === undefined) return typeof navigator === 'undefined' || navigator.onLine !== false;
  return status === 429 || status >= 500;
}

/** O pedido foi abortado por nós (a pessoa digitou mais uma letra), não falhou. */
const foiAbortado = (erro: unknown): boolean => {
  const { name, code } = (erro ?? {}) as { name?: string; code?: string };
  return name === 'AbortError' || name === 'CanceledError' || code === 'ERR_CANCELED';
};

/**
 * O que dizer a quem está esperando. Só o 404 afirma que o endereço não existe. `semResposta` cobre o tempo esgotado e também o 524 do
 * Cloudflare: a página de erro dele vem sem CORS, e o navegador só entrega "Network Error".
 */
export type TipoDeFalha = 'inexistente' | 'semInternet' | 'semResposta' | 'limite' | 'servidor';

export function tipoDeFalha(erro: unknown): TipoDeFalha {
  const status = respostaDe(erro)?.status;
  if (status === 404) return 'inexistente';
  if (status === 429) return 'limite';
  if (status !== undefined) return 'servidor';
  return typeof navigator !== 'undefined' && navigator.onLine === false ? 'semInternet' : 'semResposta';
}

/** Curtas de propósito: quem espera é uma pessoa, ou um rastreador com pouca paciência. */
export const ESPERAS_MS: readonly number[] = [800, 2500];

/**
 * Quanto esperar em cada tentativa. Em 16/12/2026 uma conexão do túnel travou sem cair: ou a
 * resposta vinha em 0,3 s, ou o navegador esperava quase dois minutos pelo 524. Desistir cedo
 * e pedir de novo costuma cair numa conexão boa. A última é longa para a rede lenta de verdade.
 */
export const LIMITES_MS: readonly number[] = [8_000, 12_000, 20_000];

/** A busca varre o acervo e pode levar segundos: cortar cedo só dobraria o trabalho da API. */
export const BUSCA = { esperas: [800], limites: [12_000, 20_000] } as const;

export async function comRepeticao<T>(
  pedir: (limiteMs: number) => Promise<T>,
  esperas: readonly number[] = ESPERAS_MS,
  limites: readonly number[] = LIMITES_MS,
): Promise<T> {
  const limite = (tentativa: number) => limites[Math.min(tentativa, limites.length - 1)];
  for (const [tentativa, espera] of esperas.entries()) {
    try {
      return await pedir(limite(tentativa));
    } catch (erro) {
      if (!ehTransitoria(erro)) throw erro;
      await new Promise(resolve => setTimeout(resolve, espera));
    }
  }
  return pedir(limite(esperas.length));
}
