/**
 * O grafo harmônico de cada seção, em graus, e o quanto cada transição é rara no acervo.
 *
 * É a mesma ideia do `grafoHarmonico` (a música como rede de transições, não como lista),
 * mas no formato que a comparação entre músicas precisa: os nós são graus relativos à
 * tônica (o "II" de uma vale o "II" da outra, em qualquer tom) e cada seção é um ciclo, então
 * a volta do último acorde ao primeiro também é aresta. O `grafoHarmonico` desenha UMA música,
 * com os acordes escritos; aqui se comparam duas.
 *
 * ── Por que raridade ─────────────────────────────────────────────────────────────────────
 *
 * Duas músicas em I–IV casam perfeitamente e não dizem nada: metade do acervo casa com elas.
 * O que faz um mashup ser achado é dividir uma passagem que quase ninguém usa, como o I–II/I–IV
 * de Sujeito de Sorte e Palpite. O peso de cada aresta é o IDF dela no acervo
 * (`ln(N / músicas que a tocam)`): I→IV quase não pesa, I→II pesa muito.
 */
import { cicloDe, LIMIAR_EMENDAR, semelhancaDeSecoes, type MusicaPreparada } from './mashup';

/** As transições de uma seção, como arestas "de>para" em graus. Sem repetição. */
export function transicoesDaSecao(passos: readonly string[]): string[] {
  const ciclo = cicloDe([...passos]);
  if (ciclo.length < 2) return [];
  const arestas = new Set<string>();
  for (let i = 0; i < ciclo.length; i++) {
    const de = ciclo[i];
    const para = ciclo[(i + 1) % ciclo.length];
    if (de !== para) arestas.add(`${de}>${para}`);
  }
  return [...arestas];
}

/** Quantas músicas do acervo tocam cada transição. */
export interface TabelaDeRaridade {
  musicas: number;
  /** Aresta → número de músicas em que ela aparece (em qualquer seção). */
  df: Record<string, number>;
}

export function montarTabelaDeRaridade(musicas: readonly MusicaPreparada[]): TabelaDeRaridade {
  const df: Record<string, number> = {};
  for (const m of musicas) {
    const daMusica = new Set(m.distintas.flatMap(d => transicoesDaSecao(d.passos)));
    for (const aresta of daMusica) df[aresta] = (df[aresta] ?? 0) + 1;
  }
  return { musicas: musicas.length, df };
}

/** O peso de uma aresta: IDF suavizado. Uma aresta que o acervo nunca viu pesa o máximo. */
export function pesoDaTransicao(tabela: TabelaDeRaridade, aresta: string): number {
  return Math.log((tabela.musicas + 1) / ((tabela.df[aresta] ?? 0) + 1));
}

/**
 * O peso que uma transição já tem só por existir: o de quem aparece em uma de cada três músicas
 * (`ln 3 ≈ 1`). Na soma da raridade cada aresta entra só com o que passa disso.
 *
 * Sem o desconto, a soma de MUITAS transições comuns igualava a de uma rara: duas músicas em
 * I–IV–V dividem I→IV, IV→V, V→I e V→IV, que somavam mais de 5, tanto quanto o I→II→IV de
 * Sujeito de Sorte e Palpite. Com ele, as comuns ficam perto de zero e só a rara pesa.
 */
const PESO_DO_BATIDO = 1;

/** Quanto peso acima do batido satura a nota: o I→II→IV de Sujeito e Palpite soma por volta de 3,7. */
const ESCALA_DA_RARIDADE = 3;

export interface RaridadeDoPar {
  /** De 0 (só transições batidas) a 1 (passagens que quase ninguém usa). */
  raridade: number;
  /** As transições que as seções casadas dividem, da mais rara para a mais comum. */
  emComum: { aresta: string; peso: number }[];
}

/**
 * As transições que as duas músicas dividem NAS SEÇÕES QUE CASAM, e o quanto elas são raras.
 *
 * Só contam as seções que de fato entram no mashup (semelhança a partir de
 * `LIMIAR_EMENDAR`): uma aresta rara num pedaço da A que não casa com nada da B não ajuda a
 * tocar as duas juntas.
 */
export function raridadeDoPar(a: MusicaPreparada, b: MusicaPreparada, tabela: TabelaDeRaridade): RaridadeDoPar {
  const emComum = new Set<string>();
  for (const da of a.distintas) {
    const deA = transicoesDaSecao(da.passos);
    if (deA.length === 0) continue;
    for (const db of b.distintas) {
      if (semelhancaDeSecoes(da.passos, db.passos) < LIMIAR_EMENDAR) continue;
      const deB = new Set(transicoesDaSecao(db.passos));
      for (const aresta of deA) if (deB.has(aresta)) emComum.add(aresta);
    }
  }
  const lista = [...emComum]
    .map(aresta => ({ aresta, peso: pesoDaTransicao(tabela, aresta) }))
    .sort((x, y) => y.peso - x.peso || x.aresta.localeCompare(y.aresta));
  const soma = lista.reduce((s, e) => s + Math.max(0, e.peso - PESO_DO_BATIDO), 0);
  return { raridade: 1 - Math.exp(-soma / ESCALA_DA_RARIDADE), emComum: lista };
}

/** Mesmo o par mais batido conserva parte da nota: casar continua sendo casar. */
const PISO_DA_RARIDADE = 0.4;

/** A nota do par, descontada pela raridade das transições que ele divide. */
export function notaComRaridade(nota: number, raridade: number): number {
  return nota * (PISO_DA_RARIDADE + (1 - PISO_DA_RARIDADE) * raridade);
}
