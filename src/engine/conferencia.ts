import type { RespostaDeVerso, TimingPhrase, TimingReview, VersoRevisado } from '../services/timingApi';

/** Quanto se ouve antes do verso, para o ouvido entrar na música. */
const ANTES_S = 3;
const DEPOIS_MIN_S = 3;
const DEPOIS_MAX_S = 8;
const MESMO_TEMPO_S = 0.01;

type Passagem = Pick<VersoRevisado, 'lineIndex' | 'startTime'>;

/** O mesmo verso cantado duas vezes são duas passagens, cada uma com sua resposta. */
export const chaveDaPassagem = ({ lineIndex, startTime }: Passagem) => `${lineIndex}@${startTime.toFixed(2)}`;

const emDuvida = (p: VersoRevisado) => p.status === 'pendente' || p.status === 'disputado';

export function passagensParaConferir(review: TimingReview | undefined, respondidas: ReadonlySet<string>): VersoRevisado[] {
  return (review?.phrases ?? []).filter(p => emDuvida(p) && !respondidas.has(chaveDaPassagem(p)));
}

export interface MarcaDeVerso {
  tipo: 'duvida' | 'corrigir';
  /** Passagens da linha neste estado. */
  vezes: number;
}

/**
 * Uma marca por linha escrita. A dúvida vence "corrigir" porque ainda pede um ouvido; ela sai
 * da linha só quando a pessoa respondeu a todas as passagens em dúvida.
 */
export function marcasPorLinha(review: TimingReview | undefined, respondidas: ReadonlySet<string>): Map<number, MarcaDeVerso> {
  const marcas = new Map<number, MarcaDeVerso>();
  const somar = (lineIndex: number, tipo: MarcaDeVerso['tipo']) => {
    const atual = marcas.get(lineIndex);
    marcas.set(lineIndex, { tipo, vezes: atual?.tipo === tipo ? atual.vezes + 1 : 1 });
  };
  for (const p of passagensParaConferir(review, respondidas)) somar(p.lineIndex, 'duvida');
  for (const p of review?.phrases ?? []) {
    if (p.status === 'corrigir' && marcas.get(p.lineIndex)?.tipo !== 'duvida') somar(p.lineIndex, 'corrigir');
  }
  return marcas;
}

/** A lista fica congelada ao abrir: responder não muda a contagem no meio do caminho. */
export interface Conferencia {
  fila: VersoRevisado[];
  /** Índice na fila; null quando acabou. */
  atual: number | null;
  historico: number[];
}

export function abrirConferencia(review: TimingReview | undefined, respondidas: ReadonlySet<string>, linha: number | null): Conferencia {
  const abertas = new Set(passagensParaConferir(review, respondidas));
  // A linha tocada entra mesmo já respondida, para a pessoa poder mudar de ideia.
  const fila = (review?.phrases ?? []).filter(p => abertas.has(p) || (p.lineIndex === linha && p.status !== 'conferido'));
  const daLinha = fila.findIndex(p => p.lineIndex === linha && abertas.has(p));
  const inicio = daLinha >= 0 ? daLinha : Math.max(0, fila.findIndex(p => p.lineIndex === linha));
  return { fila, atual: fila.length ? inicio : null, historico: [] };
}

/** Depois da última volta ao começo, para quem abriu por um verso do meio. */
export function avancar(estado: Conferencia): Conferencia {
  const { fila, atual } = estado;
  if (atual === null) return estado;
  const historico = [...estado.historico, atual];
  const ordem = fila.map((_, i) => (atual + 1 + i) % fila.length);
  return { fila, historico, atual: ordem.find(i => !historico.includes(i)) ?? null };
}

export function voltar(estado: Conferencia): Conferencia {
  const anterior = estado.historico.at(-1);
  return anterior === undefined ? estado : { ...estado, atual: anterior, historico: estado.historico.slice(0, -1) };
}

export interface VersoOuvido {
  texto: string;
  startTime: number;
  endTime: number;
  alvo: boolean;
}

const ENTIDADES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'" };

function textoDaLinha(linhas: readonly string[], lineIndex: number): string {
  const texto = (linhas[lineIndex] ?? '').replace(/&(?:amp|lt|gt|quot|#39|apos);/g, e => ENTIDADES[e]).replace(/\s+/g, ' ').trim();
  return texto || '♪';
}

/** O verso com `volta` vizinhos de cada lado na ordem em que são CANTADOS, que nas repetições não é a da página. */
export function versosEmVolta(phrases: readonly TimingPhrase[], alvo: Passagem, linhas: readonly string[], volta = 1): VersoOuvido[] {
  const ordem = [...phrases].sort((a, b) => a.startTime - b.startTime);
  const i = ordem.findIndex(p => p.lineIndex === alvo.lineIndex && Math.abs(p.startTime - alvo.startTime) < MESMO_TEMPO_S);
  const vizinhos = i >= 0 ? ordem.slice(Math.max(0, i - volta), i + volta + 1)
    : [{ lineIndex: alvo.lineIndex, startTime: alvo.startTime, endTime: alvo.startTime + DEPOIS_MIN_S }];
  return vizinhos.map(p => ({ texto: textoDaLinha(linhas, p.lineIndex), startTime: p.startTime, endTime: p.endTime,
    alvo: i < 0 || p === ordem[i] }));
}

export function trechoParaOuvir({ startTime, endTime }: Pick<TimingPhrase, 'startTime' | 'endTime'>) {
  return {
    de: Math.max(0, startTime - ANTES_S),
    ate: startTime + Math.min(DEPOIS_MAX_S, Math.max(DEPOIS_MIN_S, endTime - startTime + 0.5)),
  };
}

/** Qual verso está aceso agora, ou -1. */
export const versoAceso = (versos: readonly VersoOuvido[], tempo: number) =>
  versos.findLastIndex(v => tempo >= v.startTime && tempo < v.endTime);

export const RESPOSTAS: readonly RespostaDeVerso[] = ['certo', 'antes', 'depois', 'nao_canta'];

export type AcaoDaConferencia = { tipo: 'responder'; resposta: RespostaDeVerso } | { tipo: 'ouvir' } | { tipo: 'fechar' };

export function acaoDaTecla(tecla: string): AcaoDaConferencia | null {
  if (tecla === 'Escape') return { tipo: 'fechar' };
  if (tecla === ' ') return { tipo: 'ouvir' };
  const resposta = /^[1-4]$/.test(tecla) ? RESPOSTAS[Number(tecla) - 1] : undefined;
  return resposta ? { tipo: 'responder', resposta } : null;
}

/** Altura da tela onde pôr a linha conferida: abaixo da janela ou, se ela foi levada para baixo, no vão de cima. */
export function alturaDaLinha({ top, bottom }: { top: number; bottom: number }, alturaDaTela: number): number {
  const vaoAbaixo = alturaDaTela - bottom;
  return top > vaoAbaixo && top >= 160 ? Math.max(72, top / 2) : bottom + 24;
}
