/**
 * Onde cada bloco do roteiro do mashup está nos vídeos.
 *
 * O timing de cada música liga linhas da cifra a instantes da gravação (`phrases`). A seção
 * sabe em que linhas está (`linhaInicio`/`linhaFim`), então o trecho dela no vídeo vai do
 * começo da primeira frase ao fim da última frase dentro dessas linhas. Isso basta para o
 * player do mashup pular para o vídeo certo no tempo certo, sem rota nova na API.
 */
import type { BlocoDoRoteiro, SecaoDeEntrada } from './mashup';

export interface FraseCronometrada {
  lineIndex: number;
  startTime: number;
  endTime: number;
}

export interface Trecho {
  inicio: number;
  fim: number;
}

/** Tolerância para considerar que uma frase começa "em cima" do tempo forte. */
const FOLGA_DO_COMPASSO = 0.15;

/**
 * Leva as pontas do trecho para as barras de compasso.
 *
 * A frase cantada quase nunca começa no tempo 1: tem anacruse, tem respiro. Cortar no fim da
 * última sílaba e entrar na primeira sílaba da outra música joga o pulso fora, e é isso que
 * faz a troca "não casar". Com as pontas no tempo forte, a base termina o compasso dela e a
 * convidada entra no compasso dela, e o ouvido segue contando.
 *
 * O começo recua até o tempo forte anterior à primeira frase (inclui a anacruse); o fim
 * avança até o tempo forte seguinte à última frase (deixa o compasso fechar). Sem tempos
 * fortes no timing, as pontas ficam nas frases.
 */
export function alinharAoCompasso(trecho: Trecho, temposFortes: readonly number[]): Trecho {
  if (temposFortes.length === 0) return trecho;
  let inicio = trecho.inicio;
  let fim = trecho.fim;
  for (const t of temposFortes) {
    if (t <= trecho.inicio + FOLGA_DO_COMPASSO) inicio = t;
    else break;
  }
  for (const t of temposFortes) {
    if (t >= trecho.fim - FOLGA_DO_COMPASSO) {
      fim = t;
      break;
    }
  }
  // Um tempo forte longe demais (timing com buraco) esticaria o trecho por nada.
  const compasso = temposFortes.length > 1 ? (temposFortes[temposFortes.length - 1] - temposFortes[0]) / (temposFortes.length - 1) : Infinity;
  if (trecho.inicio - inicio > compasso * 1.5) inicio = trecho.inicio;
  if (fim - trecho.fim > compasso * 1.5) fim = trecho.fim;
  return { inicio, fim };
}

/** O trecho da gravação em que a seção é cantada, ou null se o timing não a cobre. */
export function trechoDaSecao(
  secao: SecaoDeEntrada,
  frases: FraseCronometrada[],
  temposFortes: readonly number[] = [],
): Trecho | null {
  if (secao.linhaInicio === undefined || secao.linhaFim === undefined) return null;
  let inicio = Infinity;
  let fim = -Infinity;
  for (const f of frases) {
    if (f.lineIndex < secao.linhaInicio || f.lineIndex > secao.linhaFim) continue;
    if (f.startTime < inicio) inicio = f.startTime;
    if (f.endTime > fim) fim = f.endTime;
  }
  return fim > inicio ? alinharAoCompasso({ inicio, fim }, temposFortes) : null;
}

export interface BlocoCronometrado {
  /** Trecho do vídeo da música base, nos blocos 'a' e 'sobrepor'. */
  a: Trecho | null;
  /** Trecho do vídeo da convidada, nos blocos 'b' e 'sobrepor'. */
  b: Trecho | null;
}

export function cronometrarRoteiro(
  roteiro: BlocoDoRoteiro[],
  secoesA: SecaoDeEntrada[],
  secoesB: SecaoDeEntrada[],
  frasesA: FraseCronometrada[],
  frasesB: FraseCronometrada[],
  temposFortesA: readonly number[] = [],
  temposFortesB: readonly number[] = [],
): BlocoCronometrado[] {
  return roteiro.map(bloco => ({
    a: bloco.a !== undefined ? trechoDaSecao(secoesA[bloco.a], frasesA, temposFortesA) : null,
    b: bloco.b !== undefined ? trechoDaSecao(secoesB[bloco.b], frasesB, temposFortesB) : null,
  }));
}

/** Um bloco dá para tocar quando o trecho da voz que ele pede existe nos vídeos. */
export function blocoTocavel(bloco: BlocoDoRoteiro, tempo: BlocoCronometrado): boolean {
  if (bloco.modo === 'a') return tempo.a !== null;
  if (bloco.modo === 'b') return tempo.b !== null;
  // No bloco de mesma harmonia basta um dos dois trechos: toca o que existir.
  return tempo.a !== null || tempo.b !== null;
}

/** O próximo bloco tocável a partir de `desde` (inclusive), ou -1 se acabou. */
export function proximoTocavel(roteiro: BlocoDoRoteiro[], tempos: BlocoCronometrado[], desde: number): number {
  for (let i = Math.max(0, desde); i < roteiro.length; i++) {
    if (blocoTocavel(roteiro[i], tempos[i])) return i;
  }
  return -1;
}

/**
 * Velocidade para a convidada acompanhar a base, escolhida entre as que o player aceita.
 *
 * O YouTube só toca em algumas velocidades. Se a mais próxima do ajuste ideal estiver mais
 * longe dele do que a velocidade normal, fica a normal: acelerar errado soa pior que não
 * acelerar.
 */
export function velocidadeDaConvidada(ajustePct: number | null, disponiveis: number[]): number {
  if (ajustePct === null || ajustePct === 0 || disponiveis.length === 0) return 1;
  const ideal = 1 + ajustePct / 100;
  const maisPerto = disponiveis.reduce((m, v) => (Math.abs(v - ideal) < Math.abs(m - ideal) ? v : m), 1);
  return Math.abs(maisPerto - ideal) < Math.abs(1 - ideal) ? maisPerto : 1;
}

/** Um passo da reprodução: um trecho de UMA música só. */
export interface PassoDoPlayer {
  /** Índice do bloco do roteiro a que o passo pertence. */
  bloco: number;
  musica: 'a' | 'b';
  trecho: Trecho;
}

/**
 * A fila de reprodução do roteiro, um vídeo de cada vez.
 *
 * As duas músicas NUNCA soam juntas: duas gravações em tons, mixagens e andamentos que não
 * foram feitos um para o outro viram ruído, não mashup. O bloco de mesma harmonia vira dois
 * passos, primeiro o trecho da base e logo depois o da convidada, para o ouvido comparar as
 * duas melodias sobre a mesma base. Quem quiser as duas vozes juntas canta por cima.
 *
 * Blocos sem trecho no vídeo ficam fora da fila.
 */
export function passosDoRoteiro(roteiro: BlocoDoRoteiro[], tempos: BlocoCronometrado[]): PassoDoPlayer[] {
  const passos: PassoDoPlayer[] = [];
  roteiro.forEach((bloco, i) => {
    const tempo = tempos[i];
    if (!tempo) return;
    if (bloco.modo !== 'b' && tempo.a) passos.push({ bloco: i, musica: 'a', trecho: tempo.a });
    if (bloco.modo !== 'a' && tempo.b) passos.push({ bloco: i, musica: 'b', trecho: tempo.b });
  });
  return passos;
}
