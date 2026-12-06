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
/** Rótulo de tablatura: "[Tab - Intro]", "[Dedilhado - Primeira Parte]". */
const TAB_RE = /^\s*(tab|dedilhado)\b/i;
/** Rótulo de quem toca o trecho antes do primeiro marcador da cifra. */
export const ROTULO_SEM_MARCADOR = '';

/**
 * Rótulo da seção instrumental que a cifra não marcou: o "( E F#7/E A/E E )" que fecha uma
 * parte cantada. É a mesma palavra em português e em inglês, e é ela que faz o motor tratar
 * a seção como instrumental.
 */
export const ROTULO_INSTRUMENTAL = 'Instrumental';

/** Uma estrofe de cifra sem marcador precisa de ao menos tantas linhas de letra para virar seção. */
const ESTROFE_MINIMA = 2;

/** Quantas linhas com conteúdo olhar adiante procurando a pauta de um sistema da tab. */
const PAUTA_ADIANTE = 2;

/** Linha de pauta de tablatura: "E|-3-3---5-|", "B|--3h5--|". */
const LINHA_DE_PAUTA = /^\s*[A-Ga-g][#b]?\s*\|[-\d|hpbrx/\\~().*\s]*$/;

/** Linha que é só acorde entre parênteses: a convenção da cifra para o trecho tocado. */
const LINHA_ENTRE_PARENTESES = /^\s*\(.*\)\s*$/;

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
  let atual = { label: ROTULO_SEM_MARCADOR, tab: false, acordes: [] as string[], inicio: 0, texto: [] as string[], letra: false, linhasDeLetra: 0, pauta: 0 };
  const fechar = (fim: number) => {
    // Tablatura sem o marcador [Tab]: a parte sem rótulo que só tem pauta, nenhuma letra.
    // O acorde escrito sobre a pauta é do riff, não da harmonia da música.
    const tabSemMarcador = atual.label === ROTULO_SEM_MARCADOR && atual.pauta > 0 && atual.linhasDeLetra === 0;
    if (!atual.tab && !tabSemMarcador && atual.acordes.length > 0) {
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
  // O texto volta a virar HTML na cifra fundida, então só sobrevive o `<b>` puro, que é
  // como a cifra marca o acorde: sem ele, uma linha como "E  (Frase 1)" deixa de parecer
  // linha de acorde e o acorde sai como texto comum. Toda outra tag cai, e o que sobrar de
  // < e > é escapado: marcação quebrada do acervo não pode virar elemento na página.
  const limpas = linhas.map(linha => linha
    .replace(/<(\/?)b>/gi, '\uE000$1\uE001')
    .replace(/<[^>]*>/g, '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\uE000(\/?)\uE001/g, '<$1b>'));
  /** Há pauta nas próximas linhas com conteúdo: a linha i é título ou acorde de um sistema da tab. */
  const pautaLogoAbaixo = (i: number) => {
    for (let j = i + 1, vistas = 0; j < limpas.length && vistas < PAUTA_ADIANTE; j++) {
      if (!limpas[j].trim()) continue;
      if (LINHA_DE_PAUTA.test(limpas[j])) return true;
      vistas++;
    }
    return false;
  };
  // O rótulo vazio que veio logo antes da tab ("[Primeira Parte]" seguido de "[Dedilhado -
  // Primeira Parte]"): a letra depois da tab é dele.
  let rotuloDaLetra = ROTULO_SEM_MARCADOR;
  for (const [i, linha] of linhas.entries()) {
    let texto = limpas[i];
    const rotulo = ROTULO_RE.exec(texto);
    if (rotulo) {
      fechar(i - 1);
      const label = rotulo[1].trim();
      const tab = TAB_RE.test(label);
      if (tab) rotuloDaLetra = !atual.tab && atual.acordes.length === 0 && !atual.letra ? atual.label : ROTULO_SEM_MARCADOR;
      atual = { label, tab, acordes: [], inicio: i, texto: [], letra: false, linhasDeLetra: 0, pauta: 0 };
      texto = texto.slice(rotulo.index + rotulo[0].length);
    }
    // A tablatura acaba onde a pauta acaba. Sem isto, a letra sem rótulo que vem depois de um
    // "[Tab - Intro]" seria lida como parte da tab e sumiria com ela (Apaga o Fogo Mané ficava
    // só com a introdução). O título de cada sistema ("Parte 2 de 6") e o acorde escrito sobre
    // a pauta têm pauta logo abaixo, e continuam na tab.
    if (!rotulo && atual.tab && atual.pauta > 0 && texto.trim() && !LINHA_DE_PAUTA.test(texto) && !pautaLogoAbaixo(i)) {
      fechar(i - 1);
      atual = { label: rotuloDaLetra, tab: false, acordes: [], inicio: i, texto: [], letra: false, linhasDeLetra: 0, pauta: 0 };
    }
    // A linha do marcador também conta: "[Intro] E  F#/E  A2" abre a seção já com acordes.
    const acordes = acordesDaLinha(formatCifraChordHtml(linha));
    // Acordes entre parênteses depois da letra são o instrumental que fecha a parte: viram
    // seção própria, para o mashup poder tratá-los como instrumental (e achar o tempo deles
    // nos instrumentais do timing).
    if (!rotulo && atual.letra && acordes.length > 0 && LINHA_ENTRE_PARENTESES.test(texto.replace(/<\/?b>/g, ''))) {
      fechar(i - 1);
      atual = { label: ROTULO_INSTRUMENTAL, tab: false, acordes: [], inicio: i, texto: [], letra: false, linhasDeLetra: 0, pauta: 0 };
    }
    // Cifra sem marcador nenhum: a música inteira viraria uma seção só, e o mashup tocaria a
    // base toda antes de a outra entrar. Ali a estrofe (o bloco entre linhas em branco) é a
    // seção. Só onde não há marcador: uma parte marcada continua inteira.
    if (!rotulo && !texto.trim() && atual.label === ROTULO_SEM_MARCADOR && !atual.tab
      && atual.linhasDeLetra >= ESTROFE_MINIMA && atual.acordes.length > 0) {
      fechar(i - 1);
      atual = { label: ROTULO_SEM_MARCADOR, tab: false, acordes: [], inicio: i, texto: [], letra: false, linhasDeLetra: 0, pauta: 0 };
    }
    if (LINHA_DE_PAUTA.test(texto)) atual.pauta++;
    else if (acordes.length === 0 && /\p{L}{2,}/u.test(texto.replace(/<\/?b>|&[a-z]+;/g, ' '))) {
      atual.letra = true;
      atual.linhasDeLetra++;
    }
    atual.acordes.push(...acordes);
    atual.texto.push(texto);
  }
  fechar(linhas.length - 1);
  return secoes;
}
