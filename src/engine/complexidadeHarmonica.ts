/**
 * Quão complexa é a harmonia de uma cifra, lida no grafo harmônico.
 *
 * Quatro medidas, todas tiradas do mesmo grafo que a página "Grafo" desenha:
 * - quantos acordes diferentes a música usa;
 * - que fração deles fica fora do campo harmônico (emprestados, dominantes secundárias...);
 * - a variedade das passagens: a entropia das arestas, em bits. Uma música que repete
 *   sempre o mesmo ciclo tem pouca; uma que nunca vai duas vezes para o mesmo lugar, muita;
 * - quanto das passagens é cromático ou de trítono, e se a música muda de tom.
 *
 * Cada medida vira desvios-padrão em relação ao acervo e a nota é a soma. As médias, os
 * desvios e os cortes dos níveis vieram de uma amostra aleatória de 36 mil cifras do acervo
 * (dezembro de 2026): "simples" é a metade de baixo, "avançada" começa no 10% de cima e
 * "muito avançada" no 1% de cima. Bebel (Tom Jobim) dá 20; uma moda de três acordes, -2.
 */
import type { DeteccaoTom } from './detectKey';
import { montarGrafo } from './grafoHarmonico';

export type NivelHarmonico = 'simples' | 'intermediaria' | 'avancada' | 'muitoAvancada';

export interface ComplexidadeHarmonica {
  nivel: NivelHarmonico;
  /** Soma dos desvios em relação ao acervo; 0 é a música típica. */
  nota: number;
  acordes: number;
  /** De 0 a 1. */
  foraDoCampo: number;
  /** Entropia das passagens, em bits. */
  variedade: number;
  /** De 0 a 1: passagens cromáticas ou de trítono sobre o total. */
  cromatico: number;
  modula: boolean;
}

const ACERVO = {
  acordes: { media: 7, desvio: 4.5 },
  foraDoCampo: { media: 0.23, desvio: 0.2 },
  variedade: { media: 3.05, desvio: 0.91 },
  cromatico: { media: 0.048, desvio: 0.094 },
};

/** Cortes nos percentis 50, 90 e 99 da nota no acervo. */
const CORTES: [number, NivelHarmonico][] = [[8.6, 'muitoAvancada'], [3.6, 'avancada'], [-0.4, 'intermediaria']];

const z = (valor: number, { media, desvio }: { media: number; desvio: number }) => (valor - media) / desvio;

export function complexidadeHarmonica(acordes: string[], deteccao: DeteccaoTom | null): ComplexidadeHarmonica | null {
  if (!deteccao || acordes.length < 2) return null;
  const grafo = montarGrafo(acordes, deteccao);
  if (grafo.nos.length === 0) return null;

  const total = grafo.arestas.reduce((soma, aresta) => soma + aresta.vezes, 0);
  const variedade = total
    ? -grafo.arestas.reduce((soma, aresta) => soma + (aresta.vezes / total) * Math.log2(aresta.vezes / total), 0)
    : 0;
  const cromatico = total
    ? grafo.arestas.filter(a => a.movimento === 'cromatico' || a.movimento === 'tritono').reduce((s, a) => s + a.vezes, 0) / total
    : 0;
  const foraDoCampo = grafo.nos.filter(no => no.papel !== 'campo').length / grafo.nos.length;
  const modula = deteccao.modulates;

  const nota = z(grafo.nos.length, ACERVO.acordes) + z(foraDoCampo, ACERVO.foraDoCampo)
    + z(variedade, ACERVO.variedade) + 0.5 * z(cromatico, ACERVO.cromatico) + (modula ? 0.5 : 0);
  const nivel = CORTES.find(([corte]) => nota >= corte)?.[1] ?? 'simples';
  return { nivel, nota, acordes: grafo.nos.length, foraDoCampo, variedade, cromatico, modula };
}
