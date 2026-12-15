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

/** Só o 404 afirma que o endereço não existe. Todo o resto é falta de resposta. */
export function naoExiste(erro: unknown): boolean {
  return respostaDe(erro)?.status === 404;
}

/**
 * Vale a pena refazer o pedido? Rede caída, limitador e erro do servidor, sim. A janela
 * de manutenção fica de fora porque já tem repetição própria no interceptor do axios.
 */
export function ehTransitoria(erro: unknown): boolean {
  const resposta = respostaDe(erro);
  if (ehManutencao(resposta?.status, resposta?.data)) return false;
  const status = resposta?.status;
  if (status === undefined) return typeof navigator === 'undefined' || navigator.onLine !== false;
  return status === 429 || status >= 500;
}

/** Curtas de propósito: quem espera é uma pessoa, ou um rastreador com pouca paciência. */
export const ESPERAS_MS: readonly number[] = [800, 2500];

export async function comRepeticao<T>(
  pedir: () => Promise<T>,
  esperas: readonly number[] = ESPERAS_MS,
): Promise<T> {
  for (const espera of esperas) {
    try {
      return await pedir();
    } catch (erro) {
      if (!ehTransitoria(erro)) throw erro;
      await new Promise(resolve => setTimeout(resolve, espera));
    }
  }
  return pedir();
}
