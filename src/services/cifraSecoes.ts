import { splitChordAnnotation } from '../engine/chordCalculator';
import { formatCifraChordHtml, isValidChordToken } from './cifraUtils';

/**
 * A cifra dividida nas seções que ela mesma declara (`[Refrão]`, `[Primeira Parte]`...).
 *
 * O mashup compara músicas por TRECHO, não pela música inteira: duas canções casam quando um
 * refrão de uma cabe sobre a harmonia de um verso da outra, mesmo que o resto não tenha nada
 * em comum. Por isso a unidade aqui é a seção, com os acordes na ordem em que são tocados.
 *
 * Blocos de tablatura (`[Tab - Intro]`) ficam de fora: o acorde escrito sobre uma tab marca
 * a frase do instrumento, não a harmonia que a voz canta por cima.
 */
export interface SecaoDaCifra {
  /** O rótulo como está na cifra, sem os colchetes. */
  label: string;
  /** Posição da seção na cifra, contando só as que têm acorde. */
  ordem: number;
  /** Acordes na ordem da cifra, com repetições. */
  acordes: string[];
  /**
   * Primeira e última linha da seção, inclusivas, na MESMA contagem dos timings
   * (`cifraTimingLines`): é por elas que a seção acha o seu trecho no vídeo.
   */
  linhaInicio: number;
  linhaFim: number;
  /**
   * O texto da seção, linha a linha, sem tags e com as entidades HTML preservadas: pronto
   * para voltar a ser HTML marcado por `formatCifraChordHtml`. O rótulo sai da primeira
   * linha, porque a página mostra a seção com o rótulo dela.
   */
  texto: string[];
  /** Em que linha (contagem dos timings) começa o `texto`, já sem as linhas em branco. */
  linhaTexto: number;
}

const ROTULO_RE = /^\s*\[([^\]]+)\]/;
const TAB_RE = /^\s*tab\b/i;
/** Rótulo de quem toca o trecho antes do primeiro marcador da cifra. */
export const ROTULO_SEM_MARCADOR = '';

function acordesDaLinha(linha: string): string[] {
  const acordes: string[] = [];
  for (const [, corpo] of linha.matchAll(/<b>(.*?)<\/b>/gi)) {
    const texto = corpo.replace(/&nbsp;/g, ' ').replace(/<[^>]*>/g, ' ');
    for (const token of texto.split(/\s+/)) {
      if (!token || !isValidChordToken(token)) continue;
      const { core } = splitChordAnnotation(token);
      if (!/^N\.?C\.?$/i.test(core)) acordes.push(core);
    }
  }
  return acordes;
}

/** Tira as linhas em branco das pontas: o respiro entre seções não é conteúdo de nenhuma. */
function aparar(linhas: string[]): { texto: string[]; pulo: number } {
  let inicio = 0;
  let fim = linhas.length;
  while (inicio < fim && !linhas[inicio].trim()) inicio++;
  while (fim > inicio && !linhas[fim - 1].trim()) fim--;
  return { texto: linhas.slice(inicio, fim), pulo: inicio };
}

export function secoesDaCifra(html: string): SecaoDaCifra[] {
  const secoes: SecaoDaCifra[] = [];
  let atual = { label: ROTULO_SEM_MARCADOR, tab: false, acordes: [] as string[], inicio: 0, texto: [] as string[] };
  const fechar = (fim: number) => {
    if (!atual.tab && atual.acordes.length > 0) {
      const { texto, pulo } = aparar(atual.texto);
      secoes.push({
        label: atual.label,
        ordem: secoes.length,
        acordes: atual.acordes,
        linhaInicio: atual.inicio,
        linhaFim: fim,
        texto,
        linhaTexto: atual.inicio + pulo,
      });
    }
  };
  // Quebra só no '\n', como `cifraTimingLines`: o índice de linha tem de ser o mesmo que os
  // timings usam, senão a seção apontaria para o trecho errado do vídeo.
  const linhas = html.split('\n');
  for (const [i, linha] of linhas.entries()) {
    // Sem tag nenhuma e com o que sobrou de < e > escapado: o texto volta a virar HTML na
    // cifra fundida, e uma marcação quebrada do acervo não pode virar elemento na página.
    let texto = linha.replace(/<[^>]*>/g, '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rotulo = ROTULO_RE.exec(texto);
    if (rotulo) {
      fechar(i - 1);
      const label = rotulo[1].trim();
      atual = { label, tab: TAB_RE.test(label), acordes: [], inicio: i, texto: [] };
      texto = texto.slice(rotulo.index + rotulo[0].length);
    }
    // A linha do marcador também conta: "[Intro] E  F#/E  A2" abre a seção já com acordes.
    atual.acordes.push(...acordesDaLinha(formatCifraChordHtml(linha)));
    atual.texto.push(texto);
  }
  fechar(linhas.length - 1);
  return secoes;
}
