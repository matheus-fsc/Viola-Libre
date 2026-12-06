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

export function secoesDaCifra(html: string): SecaoDaCifra[] {
  const marcado = formatCifraChordHtml(html);
  const secoes: SecaoDaCifra[] = [];
  let atual: { label: string; tab: boolean; acordes: string[] } = { label: ROTULO_SEM_MARCADOR, tab: false, acordes: [] };
  const fechar = () => {
    if (!atual.tab && atual.acordes.length > 0) {
      secoes.push({ label: atual.label, ordem: secoes.length, acordes: atual.acordes });
    }
  };
  for (const linha of marcado.split(/\n|<br\s*\/?>/i)) {
    const texto = linha.replace(/<[^>]*>/g, '');
    const rotulo = ROTULO_RE.exec(texto);
    if (rotulo) {
      fechar();
      const label = rotulo[1].trim();
      atual = { label, tab: TAB_RE.test(label), acordes: [] };
    }
    // A linha do marcador também conta: "[Intro] E  F#/E  A2" abre a seção já com acordes.
    atual.acordes.push(...acordesDaLinha(linha));
  }
  fechar();
  return secoes;
}
