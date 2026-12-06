/**
 * O índice de todos os mashups do acervo: cada par que casa, com nota, raridade e família.
 *
 * Cruzar n músicas é n² pares, e a análise de um par custa meio milissegundo: o acervo inteiro
 * levaria minutos. A maior parte dos pares não divide transição rara nenhuma, e um par que só
 * divide passagens batidas (I→IV, V→I) não passa do corte depois do peso de raridade. Então só
 * viram candidatos os pares que dividem ao menos uma transição rara (`PESO_RARO`), achados por
 * um índice invertido aresta → músicas.
 *
 * A FAMÍLIA do par é a assinatura dele: as `ARESTAS_DA_FAMILIA` transições mais raras que ele
 * divide, em graus ("I → II → IV" para Sujeito de Sorte e Palpite). É ela que agrupa a lista:
 * quem procura mashup procura a passagem. Usar TODAS as transições divididas fazia quase cada
 * par virar família própria (há pares dividindo catorze); as duas mais raras agrupam nove em
 * cada dez pares em famílias de cinco ou mais.
 */
import { notaDoPar, prepararMusica, type MusicaDoMashup, type MusicaPreparada } from './mashup';
import { montarTabelaDeRaridade, notaComRaridade, pesoDaTransicao, raridadeDoPar, transicoesDaSecao } from './grafoDoMashup';

/** Uma transição com pelo menos este peso faz de dois candidatos a mashup. */
export const PESO_RARO = 1;
/** Quantas transições, das mais raras que o par divide, formam a família. */
export const ARESTAS_DA_FAMILIA = 2;
/** Pares abaixo desta nota (já com a raridade) ficam fora do índice. */
export const NOTA_MINIMA_DO_INDICE = 0.6;

export interface MusicaDoAcervo extends MusicaDoMashup {
  /** "artista/musica", o mesmo caminho da página. */
  cifra: string;
  artista: string;
  /** Vídeo do timing, para reconhecer duas versões da mesma gravação. */
  video?: string;
}

/** Uma família: a passagem rara, em graus, e as arestas que a formam. */
export interface FamiliaDeMashup {
  /**
   * A passagem em graus, um texto por trecho, graus separados por espaço: ["I II IV"]. Mais de
   * um trecho quando as arestas não se encadeiam (["ii V", "bVII IV"]). Texto, e não lista de
   * listas, porque é o formato que a rota da API valida.
   */
  graus: string[];
  /** As arestas raras da passagem, no formato do grafo ("0M>2M"). */
  arestas: string[];
}

/**
 * O índice como vai para o arquivo: listas de tuplas em vez de objetos, porque são milhares de
 * pares e o nome de cada campo repetido em cada um dobraria o download.
 */
export interface IndiceDeMashups {
  versao: 1;
  geradoEm: string;
  /** [cifra, título, artista] */
  musicas: [string, string, string][];
  familias: FamiliaDeMashup[];
  /**
   * [base, convidada, nota, harmonia, raridade, família, ajuste de andamento em %]. Base e
   * convidada são índices em `musicas`; família é índice em `familias`; o ajuste é null
   * quando falta o BPM de uma das duas. A base é o lado que dá a nota maior.
   */
  pares: [number, number, number, number, number, number, number | null][];
}

const NOMES_DOS_GRAUS = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'];

/** "2M" → "II", "9m" → "vi". O token é semitons até a tônica mais a qualidade da tríade. */
export function nomeDoGrau(token: string): string {
  const semitons = Number.parseInt(token, 10);
  const nome = NOMES_DOS_GRAUS[((semitons % 12) + 12) % 12] ?? token;
  if (token.endsWith('m')) return nome.replace(/[IV]+/, g => g.toLowerCase());
  if (token.endsWith('d')) return nome.replace(/[IV]+/, g => g.toLowerCase()) + '°';
  return nome;
}

/**
 * A passagem que as arestas formam, em trechos encadeados.
 *
 * Cada trecho começa onde nenhuma aresta restante chega (ou na tônica, quando as arestas fecham
 * um ciclo) e segue enquanto houver aresta saindo. Arestas que não se encadeiam viram outro
 * trecho, em vez de sumirem do nome.
 */
export function passagemDasArestas(arestas: readonly string[]): string[][] {
  const restantes = arestas.map(a => a.split('>') as [string, string]);
  const trechos: string[][] = [];
  while (restantes.length) {
    const chegam = new Set(restantes.map(([, para]) => para));
    const inicio = restantes.find(([de]) => !chegam.has(de))?.[0]
      ?? restantes.find(([de]) => de === '0M' || de === '0m')?.[0]
      ?? restantes[0][0];
    const trecho = [inicio];
    for (let atual = inicio; ;) {
      const i = restantes.findIndex(([de]) => de === atual);
      if (i < 0) break;
      atual = restantes[i][1];
      restantes.splice(i, 1);
      trecho.push(atual);
    }
    trechos.push(trecho);
  }
  return trechos;
}

/** O título sem o que muda entre versões da mesma música: parênteses, "part.", "ao vivo". */
function tituloBase(titulo: string): string {
  return titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\(.*?\)|\b(part|feat|ft)\b.*|ao vivo.*|automatico.*/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Duas entradas da mesma música (outra cifra, outra versão): dividem tudo e não são mashup. */
export function mesmaMusica(a: MusicaDoAcervo, b: MusicaDoAcervo): boolean {
  if (a.video && a.video === b.video) return true;
  const ta = tituloBase(a.titulo);
  const tb = tituloBase(b.titulo);
  if (!ta || !tb) return false;
  return ta === tb || (Math.min(ta.length, tb.length) >= 5 && (ta.startsWith(tb) || tb.startsWith(ta)));
}

export function montarIndice(acervo: readonly MusicaDoAcervo[], agora = new Date()): IndiceDeMashups {
  const lidas: { musica: MusicaDoAcervo; prep: MusicaPreparada; arestas: Set<string> }[] = [];
  for (const musica of acervo) {
    const prep = prepararMusica(musica);
    if (prep) lidas.push({ musica, prep, arestas: new Set(prep.distintas.flatMap(d => transicoesDaSecao(d.passos))) });
  }
  const tabela = montarTabelaDeRaridade(lidas.map(l => l.prep));

  // Índice invertido só das arestas raras: são elas que fazem dois candidatos se encontrarem.
  const porAresta = new Map<string, number[]>();
  lidas.forEach((l, i) => {
    for (const aresta of l.arestas) {
      if (pesoDaTransicao(tabela, aresta) < PESO_RARO) continue;
      const lista = porAresta.get(aresta) ?? [];
      lista.push(i);
      porAresta.set(aresta, lista);
    }
  });
  const candidatos = new Set<number>();
  const n = lidas.length;
  for (const lista of porAresta.values()) {
    for (let x = 0; x < lista.length; x++) {
      for (let y = x + 1; y < lista.length; y++) candidatos.add(lista[x] * n + lista[y]);
    }
  }

  const familias: FamiliaDeMashup[] = [];
  const familiaPorChave = new Map<string, number>();
  const pares: IndiceDeMashups['pares'] = [];
  for (const chave of candidatos) {
    const i = Math.floor(chave / n);
    const j = chave % n;
    const a = lidas[i];
    const b = lidas[j];
    if (mesmaMusica(a.musica, b.musica)) continue;
    // A base é o lado que dá a nota maior: a forma de uma pode acolher a outra melhor que o contrário.
    const ida = notaDoPar(a.prep, b.prep);
    const volta = notaDoPar(b.prep, a.prep);
    const [base, convidada, nota] = ida.nota >= volta.nota ? [i, j, ida] : [j, i, volta];
    if (nota.nota < NOTA_MINIMA_DO_INDICE) continue;
    const r = raridadeDoPar(lidas[base].prep, lidas[convidada].prep, tabela);
    const final = notaComRaridade(nota.nota, r.raridade);
    if (final < NOTA_MINIMA_DO_INDICE) continue;
    // `emComum` vem da mais rara para a mais comum.
    const assinatura = r.emComum.slice(0, ARESTAS_DA_FAMILIA).map(e => e.aresta).sort();
    if (assinatura.length === 0) continue;
    const chaveDaFamilia = assinatura.join(' ');
    let familia = familiaPorChave.get(chaveDaFamilia);
    if (familia === undefined) {
      familia = familias.length;
      familias.push({ graus: passagemDasArestas(assinatura).map(t => t.map(nomeDoGrau).join(' ')), arestas: assinatura });
      familiaPorChave.set(chaveDaFamilia, familia);
    }
    pares.push([
      base,
      convidada,
      arredondar(final),
      arredondar(nota.harmonia),
      arredondar(r.raridade),
      familia,
      nota.andamento ? arredondar(nota.andamento.ajustePct, 1) : null,
    ]);
  }
  pares.sort((x, y) => y[2] - x[2]);

  return {
    versao: 1,
    geradoEm: agora.toISOString(),
    musicas: lidas.map(l => [l.musica.cifra, l.musica.titulo, l.musica.artista]),
    familias,
    pares,
  };
}

function arredondar(x: number, casas = 3): number {
  const f = 10 ** casas;
  return Math.round(x * f) / f;
}
