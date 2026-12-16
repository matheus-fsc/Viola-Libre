/**
 * A consulta que a middleware do Pages faz à API para escrever o conteúdo no HTML.
 *
 * Três regras: a página nunca espera muito, uma falha nunca vira "não existe", e a API não
 * recebe o mesmo pedido duas vezes no dia (por data center).
 */
import { conteudoDaCifra, conteudoDoArtista, type ConteudoDaPagina } from './conteudoServidor';
import { dadosDoCaminho } from './siteMeta';

export type Consulta =
  | { tipo: 'achou'; conteudo: ConteudoDaPagina }
  | { tipo: 'inexistente' }
  /** API lenta, fora do ar ou consulta desligada: a página sai como saía antes. */
  | { tipo: 'semResposta' };

const SEM_RESPOSTA: Consulta = { tipo: 'semResposta' };

/** Uma resposta normal leva 0,2 s. A pessoa também espera por isto, então o teto é curto. */
const LIMITE_MS = 800;
/** Depois de uma falha, quanto tempo parar de perguntar: API caída não atrasa toda página. */
const PAUSA_MS = 30_000;
const GUARDAR_S = 86_400;
/** Curto, para uma cifra nova não passar o dia como inexistente. */
const GUARDAR_INEXISTENTE_S = 600;
/** Muda quando o HTML gerado muda, para o cache antigo não sobreviver ao deploy. */
const VERSAO = 'v1';

let pausadoAte = 0;

/** Só para teste. */
export const _retomarNoTeste = (): void => { pausadoAte = 0; };

/** O cache da borda, que não existe nos testes nem em todo ambiente. */
const borda = (): Cache | null =>
  typeof caches === 'undefined' ? null : (caches as unknown as { default?: Cache }).default ?? null;

async function perguntar(caminho: string, endereco: string, chave: string): Promise<Consulta> {
  const resposta = await fetch(endereco, {
    headers: { 'X-Viola-Site': chave, 'User-Agent': 'viola-libre-pages/1', Accept: 'application/json' },
    signal: AbortSignal.timeout(LIMITE_MS),
  });
  if (resposta.status === 404) return { tipo: 'inexistente' };
  if (!resposta.ok) throw new Error(`API respondeu ${resposta.status}`);
  const dados: unknown = await resposta.json();

  const ehArtista = caminho.split('/').length === 3;
  // Artista que não existe responde 200 com lista vazia.
  if (ehArtista && Array.isArray(dados) && dados.length === 0) return { tipo: 'inexistente' };
  const conteudo = ehArtista ? conteudoDoArtista(caminho, dados) : conteudoDaCifra(caminho, dados);
  return conteudo ? { tipo: 'achou', conteudo } : SEM_RESPOSTA;
}

export async function consultar(
  caminho: string,
  chave: string | undefined,
  depois: (tarefa: Promise<unknown>) => void,
): Promise<Consulta> {
  const endereco = dadosDoCaminho(caminho);
  if (!chave || !endereco) return SEM_RESPOSTA;

  try {
    const cache = borda();
    const guardadoEm = `${endereco}?html=${VERSAO}`;
    const guardada = await cache?.match(guardadoEm);
    if (guardada) return await guardada.json() as Consulta;
    if (Date.now() < pausadoAte) return SEM_RESPOSTA;

    const consulta = await perguntar(caminho, endereco, chave);
    if (cache && consulta.tipo !== 'semResposta') {
      const validade = consulta.tipo === 'achou' ? GUARDAR_S : GUARDAR_INEXISTENTE_S;
      depois(cache.put(guardadoEm, new Response(JSON.stringify(consulta), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${validade}` },
      })));
    }
    return consulta;
  } catch {
    pausadoAte = Date.now() + PAUSA_MS;
    return SEM_RESPOSTA;
  }
}
