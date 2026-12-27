import axios from 'axios';
import { chaveDaPassagem } from '../engine/conferencia';
import { enviarConferencia, type RespostaDeVerso } from './timingApi';

/**
 * O que este navegador respondeu na conferência de versos. A resposta é guardada antes do envio:
 * se a rede falhar, ela espera aqui e segue na próxima tentativa, mesmo depois de recarregar.
 */
export interface RespostaLocal {
  lineIndex: number;
  startTime: number;
  resposta: RespostaDeVerso;
  enviada: boolean;
}

export type RespostasLocais = Readonly<Record<string, RespostaLocal>>;

const CHAVE_IDENTIDADE = 'viola_conferencia_id';
const chaveDoTiming = (timingId: string) => `viola_conferencia:${timingId}`;
const VALIDAS: readonly unknown[] = ['certo', 'antes', 'depois', 'nao_canta'] satisfies RespostaDeVerso[];

// Com o armazenamento bloqueado, a conferência ainda vale durante a visita.
const memoria = new Map<string, RespostasLocais>();
let identidade: string | null = null;

function novoUuid(): string {
  // randomUUID só existe em contexto seguro; em http na rede local, monta o mesmo formato.
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, n => n.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

/** Número sorteado, sem ligação com favoritos nem com a pessoa: só evita contar o mesmo navegador duas vezes. */
export function identidadeAnonima(): string {
  if (identidade) return identidade;
  try { identidade = localStorage.getItem(CHAVE_IDENTIDADE); } catch { /* segue com um id só desta visita */ }
  if (!identidade || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(identidade)) {
    identidade = novoUuid();
    try { localStorage.setItem(CHAVE_IDENTIDADE, identidade); } catch { /* idem */ }
  }
  return identidade;
}

function lerDoNavegador(timingId: string): RespostasLocais {
  try {
    const bruto: unknown = JSON.parse(localStorage.getItem(chaveDoTiming(timingId)) ?? '{}');
    if (!bruto || typeof bruto !== 'object') return {};
    return Object.fromEntries(Object.values(bruto as Record<string, RespostaLocal | null>)
      .filter((r): r is RespostaLocal => !!r && Number.isInteger(r.lineIndex) && Number.isFinite(r.startTime)
        && VALIDAS.includes(r.resposta) && typeof r.enviada === 'boolean')
      .map(r => [chaveDaPassagem(r), r]));
  } catch { return {}; }
}

export function lerRespostas(timingId: string | null): RespostasLocais {
  if (!timingId) return {};
  const guardadas = memoria.get(timingId) ?? lerDoNavegador(timingId);
  memoria.set(timingId, guardadas);
  return guardadas;
}

function gravar(timingId: string, respostas: RespostasLocais) {
  memoria.set(timingId, respostas);
  try { localStorage.setItem(chaveDoTiming(timingId), JSON.stringify(respostas)); } catch { /* fica na memória */ }
}

export function guardarResposta(timingId: string, { lineIndex, startTime }: Pick<RespostaLocal, 'lineIndex' | 'startTime'>, resposta: RespostaDeVerso) {
  const nova = { lineIndex, startTime, resposta, enviada: false };
  gravar(timingId, { ...lerRespostas(timingId), [chaveDaPassagem(nova)]: nova });
}

export const faltaEnviar = (respostas: RespostasLocais) => Object.values(respostas).filter(r => !r.enviada);

/** `mudou`: o servidor não tem mais aquele verso, e insistir não adianta. */
export type ResultadoDoEnvio = 'ok' | 'falhou' | 'mudou';

async function enviarTudo(timingId: string): Promise<ResultadoDoEnvio> {
  let resultado: ResultadoDoEnvio = 'ok';
  for (const pendente of faltaEnviar(lerRespostas(timingId))) {
    const chave = chaveDaPassagem(pendente);
    const { lineIndex, startTime, resposta } = pendente;
    let recusada = false;
    try {
      await enviarConferencia(timingId, { lineIndex, startTime, answer: resposta, voter: identidadeAnonima() });
    } catch (erro) {
      const status = axios.isAxiosError(erro) ? erro.response?.status : undefined;
      if (status !== 404 && status !== 422) return 'falhou';
      recusada = true;
      resultado = 'mudou';
    }
    const agora = lerRespostas(timingId);
    // A pessoa pode ter trocado a resposta durante o envio: a nova continua na fila.
    if (agora[chave] !== pendente) continue;
    if (recusada) gravar(timingId, Object.fromEntries(Object.entries(agora).filter(([k]) => k !== chave)));
    else gravar(timingId, { ...agora, [chave]: { ...pendente, enviada: true } });
  }
  return resultado;
}

let fila: Promise<unknown> = Promise.resolve();

/** Um envio por vez: duas respostas ao mesmo verso não podem chegar trocadas. */
export function enviarRespostas(timingId: string): Promise<ResultadoDoEnvio> {
  const vez = fila.then(() => enviarTudo(timingId));
  fila = vez;
  return vez;
}
