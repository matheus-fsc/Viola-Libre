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

/** Um trecho instrumental marcado no timing, já no tempo do vídeo. */
export interface InstrumentalCronometrado {
  inicio: number;
  fim: number;
  /** Linhas da cifra que ele cobre, quando o timing as conhece. */
  linhaInicio: number | null;
  linhaFim: number | null;
}

/** O que o timing de uma gravação diz, já no tempo do vídeo. */
export interface GravacaoCronometrada {
  frases: FraseCronometrada[];
  temposFortes: readonly number[];
  instrumentais: readonly InstrumentalCronometrado[];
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
/** Até essa distância, duas seções seguidas da mesma gravação tocam emendadas, sem salto. */
const SEGUE_RETO_S = 3;
/** Menor trecho que entra na fila do player. */
const TRECHO_MINIMO_S = 4;

/**
 * A grade de tempos fortes estendida pelas pontas.
 *
 * O detector de compasso do timing automático costuma pegar a grade só depois que a música
 * engrena (em Fátima o primeiro tempo forte é aos 26 s) e às vezes solta antes do fim. Intro e
 * final ficavam sem onde alinhar e a emenda caía fora do compasso. Como a grade é regular, ela
 * é continuada para trás até o zero e para frente até `ate`, com o compasso médio das pontas.
 */
export function estenderTemposFortes(temposFortes: readonly number[], ate: number): number[] {
  if (temposFortes.length < 4) return [...temposFortes];
  const ponta = (xs: readonly number[]) => (xs[xs.length - 1] - xs[0]) / (xs.length - 1);
  const noInicio = ponta(temposFortes.slice(0, 5));
  const noFim = ponta(temposFortes.slice(-5));
  if (!(noInicio > 0) || !(noFim > 0)) return [...temposFortes];
  const antes: number[] = [];
  for (let t = temposFortes[0] - noInicio; t >= -noInicio / 2; t -= noInicio) antes.unshift(Math.max(0, t));
  const depois: number[] = [];
  for (let t = temposFortes[temposFortes.length - 1] + noFim; t <= ate + noFim; t += noFim) depois.push(t);
  return [...antes, ...temposFortes, ...depois];
}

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
  instrumentais: readonly InstrumentalCronometrado[] = [],
): Trecho | null {
  if (secao.linhaInicio === undefined || secao.linhaFim === undefined) return null;
  const { linhaInicio, linhaFim } = secao;
  // Só a primeira passada da seção. A gravação repete trechos ("Ano passado eu morri" volta
  // depois do instrumental de Sujeito de Sorte) e o timing cronometra a mesma linha de novo:
  // juntar as passadas faria o trecho engolir tudo o que tocou entre elas.
  const passada = new Set(primeiraPassada(frases.filter(f => f.lineIndex >= linhaInicio && f.lineIndex <= linhaFim)));
  const dentro = (f: FraseCronometrada) => passada.has(f);
  let primeira = Infinity;
  let ultimoCanto = -Infinity;
  for (const f of passada) {
    if (f.startTime < primeira) primeira = f.startTime;
    if (f.endTime > ultimoCanto) ultimoCanto = f.endTime;
  }
  // Seção sem frase nenhuma (intro, solo, o "( E F#7/E A/E E )" no fim de uma parte): o
  // tempo vem do instrumental que o timing marcou para ela.
  const instrumental = ultimoCanto > primeira ? null : instrumentalDaSecao(secao, frases, instrumentais);
  if (instrumental) {
    primeira = instrumental.inicio;
    ultimoCanto = instrumental.fim;
  }
  if (!(ultimoCanto > primeira)) return null;

  let inicioMinimo = 0;
  let fimMaximo = Infinity;
  for (const f of frases) {
    if (dentro(f)) continue;
    // Dentro do próprio instrumental, frases (as linhas de tab cronometradas) não são vizinhas.
    if (instrumental && f.startTime >= instrumental.inicio - FOLGA_DO_COMPASSO && f.endTime <= instrumental.fim + FOLGA_DO_COMPASSO) continue;
    if (f.endTime <= primeira + FOLGA_DO_COMPASSO && f.endTime > inicioMinimo) inicioMinimo = Math.min(f.endTime, primeira);
    if (f.startTime >= ultimoCanto - FOLGA_DO_COMPASSO && f.startTime < fimMaximo) fimMaximo = f.startTime;
  }
  // Um instrumental logo depois do canto também fecha a seção: ele é a seção seguinte.
  for (const i of instrumentais) {
    if (i === instrumental) continue;
    if (i.inicio >= ultimoCanto - FOLGA_DO_COMPASSO && i.inicio < fimMaximo) fimMaximo = Math.max(i.inicio, ultimoCanto);
  }

  temposFortes = estenderTemposFortes(temposFortes, Math.max(ultimoCanto, Number.isFinite(fimMaximo) ? fimMaximo : 0) + 30);
  const compasso = duracaoDoCompasso(temposFortes);
  // A nota segurada depois da última frase cabe em até um compasso (3 s sem tempos fortes):
  // mais que isso é solo ou intervalo, e não faz parte da seção.
  // Instrumental não tem nota segurada: termina onde o timing diz.
  const segura = instrumental ? 0 : Number.isFinite(compasso) ? compasso : SEGURA_SEM_COMPASSO_S;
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
 * O instrumental do timing que pertence à seção sem frases.
 *
 * Primeiro o que diz cobrir as linhas dela (a introdução de Palpite cobre as linhas 0 a 52).
 * Senão, o que está sem linhas e cai no vão entre a última frase antes da seção e a primeira
 * depois dela (o instrumental de Sujeito de Sorte, de 53 a 67 s, entre "mas esse ano eu não
 * morro" e a volta da Primeira Parte).
 */
function instrumentalDaSecao(
  secao: SecaoDeEntrada,
  frases: FraseCronometrada[],
  instrumentais: readonly InstrumentalCronometrado[],
): InstrumentalCronometrado | null {
  const { linhaInicio, linhaFim } = secao as Required<Pick<SecaoDeEntrada, 'linhaInicio' | 'linhaFim'>>;
  const porLinha = instrumentais.find(i => i.linhaInicio !== null && i.linhaFim !== null
    && i.linhaInicio <= linhaInicio && linhaFim <= i.linhaFim);
  if (porLinha) return porLinha;
  // O vão da primeira passada: do fim da primeira vez em que a linha cantada logo antes da
  // seção soa até a próxima frase depois disso. As repetições mais adiante não contam.
  const linhaAntes = Math.max(-1, ...frases.filter(f => f.lineIndex < linhaInicio).map(f => f.lineIndex));
  const antesDela = frases.filter(f => f.lineIndex === linhaAntes);
  const antes = antesDela.length ? Math.min(...antesDela.map(f => f.endTime)) : 0;
  const depois = Math.min(Infinity, ...frases.filter(f => f.lineIndex > linhaFim && f.startTime >= antes - FOLGA_DO_COMPASSO).map(f => f.startTime));
  const marcado = instrumentais
    .filter(i => i.linhaInicio === null && i.inicio >= antes - VAO_DO_INSTRUMENTAL_S && i.inicio < depois)
    .sort((x, y) => x.inicio - y.inicio)[0];
  if (marcado) return marcado;
  // Sem instrumental marcado (o solo de Palpite), o próprio vão é a seção, se for de tamanho
  // de seção: zero é linha sem tempo, e um vão enorme é timing com buraco.
  const vao = depois - antes;
  return vao >= VAO_MINIMO_S && vao <= VAO_MAXIMO_S ? { inicio: antes, fim: depois, linhaInicio, linhaFim } : null;
}

const VAO_MINIMO_S = 4;
const VAO_MAXIMO_S = 45;

/**
 * As frases da primeira vez que a seção é tocada: em ordem de tempo, até a linha voltar para
 * trás ou se repetir (a seção recomeçou) ou o canto parar por mais de `PAUSA_DA_PASSADA_S` (o que vem
 * depois já é outra passada).
 */
export function primeiraPassada(frases: readonly FraseCronometrada[]): FraseCronometrada[] {
  const ordem = [...frases].sort((x, y) => x.startTime - y.startTime);
  const passada: FraseCronometrada[] = [];
  for (const f of ordem) {
    const ultima = passada[passada.length - 1];
    if (ultima && (f.lineIndex <= ultima.lineIndex || f.startTime - ultima.endTime > PAUSA_DA_PASSADA_S)) break;
    passada.push(f);
  }
  return passada;
}

/** Silêncio a partir do qual a próxima frase da seção já é outra passada. */
const PAUSA_DA_PASSADA_S = 20;

/** Folga para o instrumental marcado à mão encostar um pouco nas frases vizinhas. */
const VAO_DO_INSTRUMENTAL_S = 1.5;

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
  // Nunca depois da primeira sílaba de quem entra: quando o pulso não fecha sem cortar
  // palavra (quem sai não tem folga depois do último canto), a palavra vence e o tempo forte
  // de quem entra chega um pouco depois.
  const inicio = Math.min(
    Math.max(b.inicioMinimo, b.entrada - (a.saida - corte)),
    Math.max(b.primeiraFrase, b.inicioMinimo),
  );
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
  a: GravacaoCronometrada,
  b: GravacaoCronometrada,
): BlocoCronometrado[] {
  const trecho = (secao: SecaoDeEntrada, g: GravacaoCronometrada) => trechoDaSecao(secao, g.frases, g.temposFortes, g.instrumentais);
  return roteiro.map(bloco => ({
    a: bloco.a !== undefined ? trecho(secoesA[bloco.a], a) : null,
    b: bloco.b !== undefined ? trecho(secoesB[bloco.b], b) : null,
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
  // Trecho curto demais (uma frase solta de 1 s) soa como erro, não como mashup: fica de fora.
  // E o mesmo pedaço de áudio não toca duas vezes: duas seções da cifra podem cair no mesmo
  // instrumental do timing (a linha de acordes antes do [Intro] e a própria Intro), e o
  // player voltaria ao começo do vídeo para repetir o que acabou de tocar.
  const tocados: Record<'a' | 'b', Trecho[]> = { a: [], b: [] };
  const audiveis = passos.filter(p => {
    const duracao = p.trecho.fim - p.trecho.inicio;
    if (duracao < TRECHO_MINIMO_S) return false;
    const repetido = tocados[p.musica].some(t =>
      Math.min(t.fim, p.trecho.fim) - Math.max(t.inicio, p.trecho.inicio) > duracao / 2);
    if (repetido) return false;
    tocados[p.musica].push(p.trecho);
    return true;
  });
  // Cada troca (de música, ou de um ponto a outro da mesma gravação) é emendada no compasso.
  const ajustados = (audiveis.length ? audiveis : passos).map(p => ({ ...p, trecho: { ...p.trecho } }));
  for (let k = 1; k < ajustados.length; k++) {
    const sai = ajustados[k - 1].trecho;
    const entra = ajustados[k].trecho;
    // Mesma gravação e a seção seguinte começa logo depois (a parte cantada e o instrumental
    // que a fecha): toca reto, sem corte nenhum.
    if (ajustados[k - 1].musica === ajustados[k].musica && Math.abs(entra.inicio - sai.fim) <= SEGUE_RETO_S) {
      sai.fim = entra.inicio;
      continue;
    }
    const { fim, inicio } = emendar(sai, entra);
    if (fim > sai.inicio) sai.fim = fim;
    if (inicio < entra.fim) entra.inicio = inicio;
  }
  return ajustados;
}
