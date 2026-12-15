/**
 * Mashup: achar onde duas músicas podem ser tocadas uma dentro da outra.
 *
 * Duas canções casam quando um trecho de uma anda pela MESMA harmonia de um trecho da outra,
 * contada a partir da tônica de cada uma. É isso que deixa cantar o refrão de «Palpite» sobre
 * a base de «Sujeito de Sorte»: as duas fazem I, II/I, IV, I em Mi. O nome dos acordes não
 * importa (F#/E e F#7/E são o mesmo passo; A2, A/E e A também), o que importa é o grau e a
 * qualidade da tríade.
 *
 * O motor é puro: recebe as seções já extraídas da cifra (ver `services/cifraSecoes.ts`) e o
 * BPM quando houver timing, e devolve números e um roteiro. Quem desenha é a página.
 *
 * As três perguntas que um músico faz antes de juntar duas músicas, e de onde vem cada resposta:
 *
 *   • em que tom tocar a segunda?  → diferença de tônica, pela volta mais curta;
 *   • quais trechos se encaixam?   → comparação de progressões em graus, trecho a trecho;
 *   • dá para manter o andamento?  → razão entre os BPMs, aceitando dobro e metade.
 */
import { noteNameToPitchClass, parseChordString, transposeChordString } from './chordCalculator';
import { detectKey, grauDoAcorde, type DeteccaoTom } from './detectKey';
import { shortestTranspose } from './transposeKey';

export interface SecaoDeEntrada {
  label: string;
  ordem: number;
  acordes: string[];
  /** Linhas da cifra que a seção ocupa, para achar o trecho no vídeo (ver `mashupSync`). */
  linhaInicio?: number;
  linhaFim?: number;
  /** O texto da seção, para a cifra fundida, e a linha da cifra em que ele começa. */
  texto?: string[];
  linhaTexto?: number;
}

export interface MusicaDoMashup {
  titulo: string;
  secoes: SecaoDeEntrada[];
  /** BPM medido na gravação, quando existe timing. */
  bpm?: number | null;
}

/** Uma seção lida em graus: o que é comparável entre músicas em tons diferentes. */
export interface SecaoEmGraus extends SecaoDeEntrada {
  /** Tokens grau+qualidade sem repetição consecutiva ("0M", "2M", "9M", "9m"). */
  passos: string[];
  /** Os mesmos passos em algarismo romano, para mostrar ("I", "II/I", "IV"). */
  graus: string[];
  /** Assinatura para juntar seções repetidas: mesmo rótulo e mesma harmonia. */
  chave: string;
}

export interface ParDeSecoes {
  a: number;
  b: number;
  /** De 0 a 1. Acima de `LIMIAR_SOBREPOR` dá para cantar as duas ao mesmo tempo. */
  score: number;
}

export type ModoDoBloco = 'a' | 'b' | 'sobrepor';

export interface BlocoDoRoteiro {
  modo: ModoDoBloco;
  /** Índice da seção em `secoesA` (modo 'a' e 'sobrepor'). */
  a?: number;
  /** Índice da seção em `secoesB` (modo 'b' e 'sobrepor'). */
  b?: number;
  /** Os acordes a tocar no bloco, já no tom do mashup. */
  acordes: string[];
  score?: number;
}

export interface Andamento {
  bpmA: number;
  bpmB: number;
  /** Fator aplicado à B para chegar na A, já escolhido entre 1×, 2× e ½×. */
  fator: 1 | 2 | 0.5;
  /** Quanto a B precisa acelerar (positivo) ou desacelerar, em porcentagem. */
  ajustePct: number;
  /** De 0 a 1: 1 até 3% de ajuste, 0 a partir de 15%. */
  score: number;
}

export interface AnaliseMashup {
  tomA: DeteccaoTom;
  tomB: DeteccaoTom;
  /** Semitons para levar a B ao tom da A, em [-5, +6]. */
  transposicaoB: number;
  /** true quando uma é maior e a outra menor: casar a tônica muda o caráter. */
  modosDiferentes: boolean;
  secoesA: SecaoEmGraus[];
  secoesB: SecaoEmGraus[];
  /** Todos os pares com score acima de zero, o melhor primeiro. */
  pares: ParDeSecoes[];
  harmonia: number;
  andamento: Andamento | null;
  /** Nota final de 0 a 1. */
  nota: number;
  roteiro: BlocoDoRoteiro[];
}

/**
 * Versão do motor, gravada junto de cada avaliação. Mudou o cálculo da nota (pesos, limiares,
 * métrica de semelhança), muda a versão: senão votos dados sobre notas diferentes se misturam.
 */
export const VERSAO_MOTOR = 'mashup-2';

/** A partir daqui o trecho da B entra na sequência, logo depois do trecho da A. */
export const LIMIAR_EMENDAR = 0.6;
/** A partir daqui a harmonia é praticamente a mesma: as duas vozes cabem juntas. */
export const LIMIAR_SOBREPOR = 0.85;

/**
 * O acorde reduzido ao que importa para o encaixe: grau da fundamental e qualidade da tríade.
 *
 * Sétima, nona, sexta e baixo invertido ficam de fora de propósito. Quem canta uma melodia
 * por cima de A2 canta a mesma coisa por cima de A/E; o baixo e a tensão mudam a cor, não o
 * lugar onde a frase repousa.
 *
 * Exceção: a sexta menor do «Am6» de Palpite continua menor. A qualidade da TERÇA muda a
 * nota que a voz pode sustentar, então IV e iv não são o mesmo passo.
 */
export function passoDoAcorde(acorde: string, tonica: number): string | null {
  let partes: ReturnType<typeof parseChordString>;
  try {
    partes = parseChordString(acorde);
  } catch {
    return null;
  }
  const { root, suffix } = partes;
  if (!/^[A-G][#b]?$/.test(root)) return null;
  let classe: number;
  try {
    classe = noteNameToPitchClass(root);
  } catch {
    // O acervo traz grafias que a tabela de notas não tem (E#, B#). Um acorde assim fica de
    // fora da comparação em vez de derrubar a análise da música inteira.
    return null;
  }
  const grau = (classe - tonica + 12) % 12;
  const qualidade = /^(°|º|dim)/.test(suffix) ? 'd'
    : /^m(?!aj)/.test(suffix) ? 'm'
      : /^(\+|aug)/.test(suffix) ? 'a'
        : 'M';
  return `${grau}${qualidade}`;
}

export function secoesEmGraus(secoes: SecaoDeEntrada[], tom: DeteccaoTom): SecaoEmGraus[] {
  return secoes.map(secao => {
    const lidos = secao.acordes
      .map(acorde => ({ acorde, passo: passoDoAcorde(acorde, tom.tonic) }))
      .filter((l): l is { acorde: string; passo: string } => l.passo !== null);
    const unicos = lidos.filter((l, i) => i === 0 || l.passo !== lidos[i - 1].passo);
    const passos = unicos.map(l => l.passo);
    const graus = unicos.map(l => grauDoAcorde(l.acorde, tom.tonic, tom.modo) ?? l.acorde);
    return { ...secao, passos, graus, chave: `${secao.label.toLowerCase()}|${passos.join(' ')}` };
  });
}

/**
 * O menor trecho que, repetido, gera a progressão.
 *
 * Uma estrofe que dá duas voltas em I-II-IV-I e um refrão que dá uma só são a mesma
 * harmonia. Sem reduzir ao ciclo, o tamanho diferente puxaria a nota para baixo sem motivo.
 * O último acorde pode ser a volta para o primeiro (I-II-IV-I-II-IV-I), por isso a
 * comparação tolera o rabo incompleto.
 */
export function cicloDe(passos: string[]): string[] {
  const n = passos.length;
  for (let p = 1; p < n; p++) {
    if (passos.every((v, i) => v === passos[i % p])) return passos.slice(0, p);
  }
  return passos;
}

function lcs(a: string[], b: string[]): number {
  const linha = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const acima = linha[j];
      linha[j] = a[i - 1] === b[j - 1] ? diagonal + 1 : Math.max(linha[j], linha[j - 1]);
      diagonal = acima;
    }
  }
  return linha[b.length];
}

/** Cada encadeamento da progressão, com repetição: «quantas vezes» importa aqui. */
function transicoes(passos: string[]): string[] {
  const pares: string[] = [];
  for (let i = 1; i < passos.length; i++) pares.push(`${passos[i - 1]}>${passos[i]}`);
  return pares;
}

/** Que fração dos encadeamentos de `de` também é feita em `em`. */
function coberturaDeTransicoes(de: string[], em: string[]): number {
  const conhecidas = new Set(transicoes(em));
  const lista = transicoes(de);
  return lista.length ? lista.filter(t => conhecidas.has(t)).length / lista.length : 0;
}

/** O ciclo repetido até ter `tamanho` passos. */
function estender(ciclo: string[], tamanho: number): string[] {
  return Array.from({ length: tamanho }, (_, i) => ciclo[i % ciclo.length]);
}

/**
 * Quanto duas seções andam pela mesma harmonia, de 0 a 1.
 *
 * A pergunta não é «as duas são iguais?», é «dá para tocar a base de uma enquanto a outra
 * canta?». Por isso a comparação estende o ciclo mais curto até o tamanho da progressão mais
 * longa, como faria a banda que repete a base, e mede:
 *
 *   • a ORDEM: a maior subsequência comum, sobre o tamanho da progressão longa;
 *   • as PASSAGENS: que fração dos encadeamentos de cada uma a outra também faz, na média
 *     das duas direções, contando repetição.
 *
 * Assim o iv6 de passagem do refrão de «Palpite» custa um passo em oito, e não metade da
 * nota, que era o que uma comparação conjunto a conjunto dava.
 *
 * Uma seção de um acorde só (um vamp em I) não diz quase nada: casa com qualquer coisa que
 * passe pela tônica. Ela recebe nota pelo acorde em comum, mas com teto baixo.
 */
export function semelhancaDeSecoes(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  if (a.length === 1 || b.length === 1) {
    const [curta, longa] = a.length === 1 ? [a, b] : [b, a];
    return longa.includes(curta[0]) ? 0.3 / longa.length + 0.1 : 0;
  }
  // Fecha o ciclo no primeiro acorde: I-II-IV e I-II-IV-I são a mesma volta.
  const fechar = (c: string[]) => (c[c.length - 1] === c[0] ? c : [...c, c[0]]);
  const ca = cicloDe(a);
  const cb = cicloDe(b);
  const tamanho = Math.max(fechar(ca).length, fechar(cb).length);
  const ea = fechar(estender(ca, tamanho - 1));
  const eb = fechar(estender(cb, tamanho - 1));
  const ordem = lcs(ea, eb) / Math.max(ea.length, eb.length);
  const passagens = (coberturaDeTransicoes(ea, eb) + coberturaDeTransicoes(eb, ea)) / 2;
  return Math.round((0.5 * ordem + 0.5 * passagens) * 1000) / 1000;
}

/** Ajuste de andamento, escolhendo entre tocar a B no mesmo pulso, no dobro ou na metade. */
export function compararAndamento(bpmA: number, bpmB: number): Andamento {
  const fatores = [1, 2, 0.5] as const;
  let melhor: Andamento | null = null;
  for (const fator of fatores) {
    const razao = bpmA / (bpmB * fator);
    const ajustePct = Math.round((razao - 1) * 1000) / 10;
    const desvio = Math.abs(razao - 1);
    const score = desvio <= 0.03 ? 1 : desvio >= 0.15 ? 0 : 1 - (desvio - 0.03) / 0.12;
    const candidato = { bpmA, bpmB, fator, ajustePct, score: Math.round(score * 1000) / 1000 };
    if (!melhor || Math.abs(candidato.ajustePct) < Math.abs(melhor.ajustePct)) melhor = candidato;
  }
  return melhor!;
}

/** Trechos sem voz: casam fácil (são a base pura) e por isso não devem roubar o lugar da letra. */
const INSTRUMENTAL_RE = /\b(intro|introdu[cç][aã]o|solo|instrumental|interl[uú]dio|final|outro|riff|base|dedilhado|ponte instrumental)\b/i;

/** Rótulo de parte cantada: vence a palavra instrumental ("Refrão Final" é cantado). */
const CANTADA_RE = /\b(refr[aã]o|parte|verso|estrofe|coro|chorus|verse|pr[eé]-refr[aã]o)\b/i;

export function secaoInstrumental(label: string): boolean {
  return INSTRUMENTAL_RE.test(label) && !CANTADA_RE.test(label);
}

/** Rótulo de abertura: "Intro", "Introdução", "Dedilhado - Intro". */
const ABERTURA_RE = /\b(intro|introdu[cç][aã]o)\b/i;

/**
 * A seção abre a música: rotulada como introdução, ou a primeira de todas sem canto.
 *
 * Abertura só casa com abertura. A introdução da base com o solo da convidada casa na
 * harmonia, mas soa como pular para o meio da outra música logo no primeiro compasso; e a
 * introdução da convidada no meio da base soa como a música recomeçando.
 */
export function secaoDeAbertura(secoes: readonly { label: string }[], i: number): boolean {
  const label = secoes[i].label;
  return (ABERTURA_RE.test(label) && !CANTADA_RE.test(label)) || (i === 0 && secaoInstrumental(label));
}

/**
 * A sequência sugerida, seguindo a forma da primeira música.
 *
 * Cada seção da A é tocada na ordem dela. Logo depois de cada uma entra a seção da B que
 * melhor casa com aquela harmonia e ainda não foi usada: a B aparece aos pedaços, nos lugares
 * onde a base já está pronta para ela, sem nenhuma troca de acorde no meio. Quando o encaixe
 * é quase total o bloco vira sobreposição: as duas melodias sobre a mesma base.
 *
 * Seções cantadas da B têm a preferência sobre as instrumentais. Um solo que anda pela
 * mesma harmonia casa perfeitamente, mas não é o que faz alguém reconhecer a outra música.
 * Cada seção distinta da B entra uma vez só: o mesmo refrão repetido conta como um.
 * Abertura só casa com abertura (`secaoDeAbertura`); sem par, a base abre sozinha.
 */
function montarRoteiro(
  secoesA: SecaoEmGraus[],
  secoesB: SecaoEmGraus[],
  pares: ParDeSecoes[],
  transposicaoB: number,
  bemol: boolean,
): BlocoDoRoteiro[] {
  const transpor = (acordes: string[]) =>
    transposicaoB === 0 ? acordes : acordes.map(a => transposeChordString(a, transposicaoB, bemol));
  // Mesma natureza primeiro: parte cantada com parte cantada, instrumental com instrumental.
  // Uma letra emendada numa introdução vira letra, instrumental, instrumental: o canto some
  // justamente na troca, que é onde o mashup precisa dele.
  const preferencia = (p: ParDeSecoes) =>
    p.score + (secaoInstrumental(secoesA[p.a].label) === secaoInstrumental(secoesB[p.b].label) ? 0.2 : 0);
  const usadasB = new Set<string>();
  const roteiro: BlocoDoRoteiro[] = [];
  for (const [i, secao] of secoesA.entries()) {
    const par = pares
      .filter(p => p.a === i && p.score >= LIMIAR_EMENDAR && !usadasB.has(secoesB[p.b].chave)
        && secaoDeAbertura(secoesA, p.a) === secaoDeAbertura(secoesB, p.b))
      .sort((x, y) => preferencia(y) - preferencia(x) || x.b - y.b)[0];
    if (!par) {
      roteiro.push({ modo: 'a', a: i, acordes: secao.acordes });
      continue;
    }
    usadasB.add(secoesB[par.b].chave);
    if (par.score >= LIMIAR_SOBREPOR) {
      roteiro.push({ modo: 'sobrepor', a: i, b: par.b, acordes: secao.acordes, score: par.score });
    } else {
      roteiro.push({ modo: 'a', a: i, acordes: secao.acordes });
      roteiro.push({ modo: 'b', b: par.b, acordes: transpor(secoesB[par.b].acordes), score: par.score });
    }
  }
  return roteiro;
}

/** Uma música já lida: tom detectado e seções em graus. Vale para todos os pares dela. */
export interface MusicaPreparada {
  musica: MusicaDoMashup;
  tom: DeteccaoTom;
  secoes: SecaoEmGraus[];
  /** Progressões distintas da música e quantas seções têm cada uma. */
  distintas: { passos: string[]; vezes: number }[];
}

/**
 * Lê a música uma vez só.
 *
 * Detectar o tom é, de longe, a parte cara da análise. Num par avulso tanto faz, mas para
 * cruzar o acervo inteiro (n músicas, n² pares) refazer a detecção a cada par multiplicava
 * o custo por mil. Preparadas, as músicas entram em `notaDoPar` só com o que é comparado.
 */
export function prepararMusica(musica: MusicaDoMashup): MusicaPreparada | null {
  const tom = detectKey(musica.secoes.flatMap(s => s.acordes));
  if (!tom) return null;
  const secoes = secoesEmGraus(musica.secoes, tom);
  const contagem = new Map<string, { passos: string[]; vezes: number }>();
  for (const secao of secoes) {
    const chave = secao.passos.join(' ');
    const atual = contagem.get(chave);
    if (atual) atual.vezes++;
    else contagem.set(chave, { passos: secao.passos, vezes: 1 });
  }
  return { musica, tom, secoes, distintas: [...contagem.values()] };
}

export interface NotaDoPar {
  nota: number;
  harmonia: number;
  transposicaoB: number;
  andamento: Andamento | null;
}

function harmoniaENota(
  melhor: number,
  cobertura: number,
  transposicaoB: number,
  andamento: Andamento | null,
): { harmonia: number; nota: number } {
  // A harmonia olha o MELHOR encaixe e a cobertura: um único trecho perfeito já faz um
  // mashup, mas vários trechos encaixando fazem um melhor.
  const harmonia = Math.round((0.6 * melhor + 0.4 * cobertura) * 1000) / 1000;
  // Transpor é sempre possível, mas cada semitom afasta a B da região em que foi composta
  // para a voz. A penalidade é leve: uma terça (4 semitons) tira 12%.
  const custoDoTom = 1 - 0.03 * Math.abs(transposicaoB);
  const pesoAndamento = andamento ? 0.75 + 0.25 * andamento.score : 1;
  return { harmonia, nota: Math.round(harmonia * custoDoTom * pesoAndamento * 1000) / 1000 };
}

/**
 * Só a nota de um par, sem roteiro: o caminho rápido para varrer o acervo.
 *
 * Compara progressões DISTINTAS em vez de seções: o refrão que aparece três vezes é
 * comparado uma vez e pesa três na cobertura. O número sai idêntico ao de `analisarMashup`.
 */
export function notaDoPar(a: MusicaPreparada, b: MusicaPreparada): NotaDoPar {
  const transposicaoB = shortestTranspose(a.tom.tonic - b.tom.tonic);
  let melhor = 0;
  let soma = 0;
  let total = 0;
  for (const da of a.distintas) {
    let melhorDaSecao = 0;
    for (const db of b.distintas) {
      const score = semelhancaDeSecoes(da.passos, db.passos);
      if (score > melhorDaSecao) melhorDaSecao = score;
    }
    if (melhorDaSecao > melhor) melhor = melhorDaSecao;
    soma += melhorDaSecao * da.vezes;
    total += da.vezes;
  }
  const andamento = a.musica.bpm && b.musica.bpm ? compararAndamento(a.musica.bpm, b.musica.bpm) : null;
  const { harmonia, nota } = harmoniaENota(melhor, total ? soma / total : 0, transposicaoB, andamento);
  return { nota, harmonia, transposicaoB, andamento };
}

export function analisarMashup(a: MusicaDoMashup, b: MusicaDoMashup): AnaliseMashup | null {
  const pa = prepararMusica(a);
  const pb = prepararMusica(b);
  if (!pa || !pb) return null;
  const { tom: tomA, secoes: secoesA } = pa;
  const { tom: tomB, secoes: secoesB } = pb;
  const transposicaoB = shortestTranspose(tomA.tonic - tomB.tonic);

  const pares: ParDeSecoes[] = [];
  for (const [i, sa] of secoesA.entries()) {
    for (const [j, sb] of secoesB.entries()) {
      const score = semelhancaDeSecoes(sa.passos, sb.passos);
      if (score > 0) pares.push({ a: i, b: j, score });
    }
  }
  // Empate vai para a seção que vem antes na B, para o roteiro seguir a ordem dela.
  pares.sort((x, y) => y.score - x.score || x.a - y.a || x.b - y.b);

  const melhorPorA = secoesA.map((_, i) => pares.find(p => p.a === i)?.score ?? 0);
  const melhor = pares[0]?.score ?? 0;
  const cobertura = melhorPorA.length ? melhorPorA.reduce((s, v) => s + v, 0) / melhorPorA.length : 0;
  const andamento = a.bpm && b.bpm ? compararAndamento(a.bpm, b.bpm) : null;
  const { harmonia, nota } = harmoniaENota(melhor, cobertura, transposicaoB, andamento);

  return {
    tomA,
    tomB,
    transposicaoB,
    modosDiferentes: tomA.minor !== tomB.minor,
    secoesA,
    secoesB,
    pares,
    harmonia,
    andamento,
    nota,
    roteiro: montarRoteiro(secoesA, secoesB, pares, transposicaoB, tomA.preferFlats),
  };
}
