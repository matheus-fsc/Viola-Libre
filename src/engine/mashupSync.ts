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
  /**
   * As medidas da emenda, presentes quando o timing traz os tempos fortes. Com elas,
   * `passosDoRoteiro` escolhe o corte de quem sai e a entrada de quem entra JUNTOS, para o
   * compasso seguir contando de uma gravação para a outra.
   */
  emenda?: Emenda;
}

export interface Emenda {
  /** Tempo forte em que a seção começa de fato (a anacruse, se houver, vem antes dele). */
  entrada: number;
  /** Começo da primeira frase: a entrada natural, já com a anacruse. */
  primeiraFrase: number;
  /** Fim da frase anterior da gravação: começar antes disso vaza o fim dela. */
  inicioMinimo: number;
  /** Tempo forte em que a seção seguinte da gravação começaria: o compasso que a seção fecha. */
  saida: number;
  /** Fim da última frase cronometrada: cortar antes disso come a letra. */
  ultimoCanto: number;
  /** Começo da frase seguinte da gravação: cortar depois disso vaza a anacruse dela. */
  fimMaximo: number;
}

/** Tolerância para considerar que uma frase começa "em cima" do tempo forte. */
const FOLGA_DO_COMPASSO = 0.15;
const SEGURA_SEM_COMPASSO_S = 3;

function duracaoDoCompasso(temposFortes: readonly number[]): number {
  return temposFortes.length > 1
    ? (temposFortes[temposFortes.length - 1] - temposFortes[0]) / (temposFortes.length - 1)
    : Infinity;
}

/**
 * O trecho da gravação em que a seção é cantada, ou null se o timing não a cobre.
 *
 * Sozinho (primeiro passo, ou "tocar daqui"), ele vai da primeira frase, sem invadir a frase
 * anterior, até o começo da frase seguinte, sem passar do compasso em que a seção fecha. O
 * timing marca o fim da última frase cedo demais quando a palavra é segurada (o "passado" de
 * Sujeito de Sorte), por isso o fim olha para a frase seguinte, não para o fim cronometrado.
 */
export function trechoDaSecao(
  secao: SecaoDeEntrada,
  frases: FraseCronometrada[],
  temposFortes: readonly number[] = [],
): Trecho | null {
  if (secao.linhaInicio === undefined || secao.linhaFim === undefined) return null;
  let primeira = Infinity;
  let ultimoCanto = -Infinity;
  for (const f of frases) {
    if (f.lineIndex < secao.linhaInicio || f.lineIndex > secao.linhaFim) continue;
    if (f.startTime < primeira) primeira = f.startTime;
    if (f.endTime > ultimoCanto) ultimoCanto = f.endTime;
  }
  if (!(ultimoCanto > primeira)) return null;

  let inicioMinimo = 0;
  let fimMaximo = Infinity;
  for (const f of frases) {
    if (f.lineIndex >= secao.linhaInicio && f.lineIndex <= secao.linhaFim) continue;
    if (f.endTime <= primeira + FOLGA_DO_COMPASSO && f.endTime > inicioMinimo) inicioMinimo = Math.min(f.endTime, primeira);
    if (f.startTime >= ultimoCanto - FOLGA_DO_COMPASSO && f.startTime < fimMaximo) fimMaximo = f.startTime;
  }

  const compasso = duracaoDoCompasso(temposFortes);
  // A nota segurada depois da última frase cabe em até um compasso (3 s sem tempos fortes):
  // mais que isso é solo ou intervalo, e não faz parte da seção.
  const segura = Number.isFinite(compasso) ? compasso : SEGURA_SEM_COMPASSO_S;
  const fimDoCanto = Math.min(fimMaximo, ultimoCanto + segura);
  const entrada = temposFortes.find(t => t >= primeira - FOLGA_DO_COMPASSO);
  // A seção fecha no tempo forte em que o compasso da nota segurada termina.
  const saida = temposFortes.find(t => t >= fimDoCanto - FOLGA_DO_COMPASSO);
  const anterior = [...temposFortes].reverse().find(t => t <= primeira + FOLGA_DO_COMPASSO);

  // Tempo forte longe demais é buraco no timing: aí valem só as frases.
  const perto = (t: number | undefined, de: number) => t !== undefined && Math.abs(t - de) <= compasso * 1.5;
  const inicio = perto(anterior, primeira) ? Math.max(anterior!, inicioMinimo) : Math.max(primeira, inicioMinimo);
  const fim = perto(saida, fimDoCanto) ? Math.min(saida!, fimMaximo) : fimDoCanto;

  const emenda = perto(entrada, primeira) && perto(saida, fimDoCanto)
    ? { entrada: entrada!, primeiraFrase: primeira, inicioMinimo, saida: saida!, ultimoCanto, fimMaximo: Math.min(fimMaximo, saida!) }
    : undefined;
  return { inicio, fim, ...(emenda && { emenda }) };
}

/**
 * Emenda dois trechos de gravações diferentes sem o pulso tropeçar.
 *
 * Quem entra quer começar na própria anacruse (o "E aí" de Palpite vem 1 s antes do tempo
 * forte). Para o tempo forte dela cair onde cairia o da música que sai, quem sai é cortado o
 * mesmo tanto antes do tempo forte em que ela fecharia. O corte nunca come a última palavra
 * de quem sai nem deixa vazar a frase seguinte dela; se não couber, a entrada se ajusta.
 */
export function emendar(sai: Trecho, entra: Trecho): { fim: number; inicio: number } {
  const a = sai.emenda;
  const b = entra.emenda;
  if (!a || !b) return { fim: sai.fim, inicio: entra.inicio };
  const anacruse = b.entrada - Math.max(b.primeiraFrase, b.inicioMinimo);
  const corte = Math.min(a.fimMaximo, Math.max(a.ultimoCanto, a.saida - anacruse));
  const inicio = Math.max(b.inicioMinimo, b.entrada - (a.saida - corte));
  return { fim: corte, inicio };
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
  // Cada troca (de música, ou de um ponto a outro da mesma gravação) é emendada no compasso.
  const ajustados = passos.map(p => ({ ...p, trecho: { ...p.trecho } }));
  for (let k = 1; k < ajustados.length; k++) {
    const sai = ajustados[k - 1].trecho;
    const entra = ajustados[k].trecho;
    const continua = ajustados[k - 1].musica === ajustados[k].musica && Math.abs(entra.inicio - sai.fim) < 0.5;
    if (continua) continue;
    const { fim, inicio } = emendar(sai, entra);
    if (fim > sai.inicio) sai.fim = fim;
    if (inicio < entra.fim) entra.inicio = inicio;
  }
  return ajustados;
}
