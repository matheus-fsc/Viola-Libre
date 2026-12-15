import api, { cabecalhoChavePublica, getUserHash } from './api';
import { VERSAO_MOTOR } from '../engine/mashup';

/**
 * Avaliação de um mashup por quem tocou ou ouviu: casa ou não casa, e uma nota de 1 a 5.
 *
 * É o termômetro do motor. A nota que ele dá sai de harmonia e andamento; quem julga se o
 * resultado soa bem é gente. Guardar as duas lado a lado (`notaMotor` vai junto do voto) é o
 * que permite, depois, calibrar os pesos com dado em vez de palpite.
 *
 * O par é ORDENADO: `a` é a base e `b` a convidada. A mesma dupla com a base trocada é outro
 * roteiro, com outra nota (Sujeito de Sorte sobre Palpite dá 91%, o contrário dá 79%).
 *
 * Contrato com a API (votar de novo sobrescreve o voto da mesma pessoa no mesmo par):
 *   POST /api/mashups/avaliacao  { a, b, casa, nota?, nota_motor?, versao_motor?, user_hash }
 *        → o resumo atualizado, no mesmo formato do GET
 *   GET  /api/mashups/avaliacao?a=&b=&user_hash=  → { votos, casa, media, minha? }
 *
 * O voto também fica no navegador. Enquanto a rota não responde, é dele que a tela lê, e o
 * músico não perde o que marcou; quando ela responder, a contagem coletiva assume.
 */
export interface AvaliacaoMashup {
  casa: boolean;
  /** De 1 a 5. Opcional: dá para dizer só que casa. */
  nota?: number;
}

export interface ResumoAvaliacao {
  votos: number;
  /** Quantos dos votos dizem que casa. */
  casa: number;
  media: number | null;
  minha?: AvaliacaoMashup;
  /** true quando a contagem veio só deste navegador, porque a API não respondeu. */
  local: boolean;
}

const CHAVE = 'viola:mashup-avaliacoes';

function chaveDoPar(a: string, b: string): string {
  return `${a}||${b}`;
}

function lerLocais(): Record<string, AvaliacaoMashup> {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? '{}');
    return bruto && typeof bruto === 'object' && !Array.isArray(bruto) ? bruto : {};
  } catch {
    return {};
  }
}

export function avaliacaoLocal(a: string, b: string): AvaliacaoMashup | undefined {
  const voto = lerLocais()[chaveDoPar(a, b)];
  if (!voto || typeof voto.casa !== 'boolean') return undefined;
  const nota = Number.isInteger(voto.nota) && voto.nota! >= 1 && voto.nota! <= 5 ? voto.nota : undefined;
  return nota ? { casa: voto.casa, nota } : { casa: voto.casa };
}

function guardarLocal(a: string, b: string, voto: AvaliacaoMashup): void {
  try {
    const todos = lerLocais();
    todos[chaveDoPar(a, b)] = voto;
    localStorage.setItem(CHAVE, JSON.stringify(todos));
  } catch {
    /* navegador sem armazenamento: o voto ainda vai para a API */
  }
}

function resumoSoLocal(minha: AvaliacaoMashup | undefined): ResumoAvaliacao {
  if (!minha) return { votos: 0, casa: 0, media: null, local: true };
  return { votos: 1, casa: minha.casa ? 1 : 0, media: minha.nota ?? null, minha, local: true };
}

/** O resumo que a API devolve, ou null se a resposta não tem a forma esperada. */
function resumoDaApi(data: unknown, minha: AvaliacaoMashup | undefined): ResumoAvaliacao | null {
  const d = data as { votos?: unknown; casa?: unknown; media?: unknown; minha?: unknown } | null;
  if (typeof d?.votos !== 'number' || typeof d?.casa !== 'number') return null;
  const daApi = d.minha as AvaliacaoMashup | null | undefined;
  return {
    votos: d.votos,
    casa: d.casa,
    media: typeof d.media === 'number' ? d.media : null,
    minha: daApi && typeof daApi.casa === 'boolean' ? daApi : minha,
    local: false,
  };
}

export async function lerAvaliacao(a: string, b: string): Promise<ResumoAvaliacao> {
  const minha = avaliacaoLocal(a, b);
  try {
    const { data } = await api.get('/api/mashups/avaliacao', { params: { a, b, user_hash: getUserHash() } });
    return resumoDaApi(data, minha) ?? resumoSoLocal(minha);
  } catch {
    return resumoSoLocal(minha);
  }
}

/**
 * Guarda o voto e devolve o resumo atualizado.
 *
 * A resposta do POST já traz a contagem nova; sem a API, o resumo é o deste navegador.
 */
export async function avaliarMashup(
  a: string,
  b: string,
  voto: AvaliacaoMashup,
  notaMotor?: number,
): Promise<ResumoAvaliacao> {
  guardarLocal(a, b, voto);
  try {
    const { data } = await api.post('/api/mashups/avaliacao', {
      a,
      b,
      casa: voto.casa,
      ...(voto.nota !== undefined && { nota: voto.nota }),
      ...(notaMotor !== undefined && { nota_motor: notaMotor, versao_motor: VERSAO_MOTOR }),
      user_hash: getUserHash(),
    }, { headers: cabecalhoChavePublica() });
    return resumoDaApi(data, voto) ?? resumoSoLocal(voto);
  } catch {
    return resumoSoLocal(voto);
  }
}
