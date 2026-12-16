/*
 * A cor de cada gênero, para a página do artista ter a cara do som que guarda.
 *
 * São famílias, não uma cor por gênero: com 90 gêneros, 90 cores seriam ruído, e gêneros
 * irmãos (samba e pagode) ficam melhor parecidos. `base` sempre leva texto branco por cima
 * e vira texto sobre branco, então precisa de contraste 4.5 (o teste confere todas).
 */
export interface CorDoGenero {
  base: string;
  escura: string;
  /** Fundo claro para realce ao passar o mouse. */
  clara: string;
}

const VERDE: CorDoGenero = { base: '#1f7a4d', escura: '#0d4029', clara: '#e3f3ea' };
const TURQUESA: CorDoGenero = { base: '#0b7480', escura: '#053f4a', clara: '#ddf2f4' };
const AZUL: CorDoGenero = { base: '#2b62c4', escura: '#14326f', clara: '#e4ecfb' };
const ANIL: CorDoGenero = { base: '#4a51b8', escura: '#262a6b', clara: '#e9eafa' };
const ROXO: CorDoGenero = { base: '#7b3fa8', escura: '#421d60', clara: '#f1e6f8' };
const ROSA: CorDoGenero = { base: '#b8326f', escura: '#67163c', clara: '#fbe4ee' };
const VERMELHO: CorDoGenero = { base: '#b83228', escura: '#651712', clara: '#fbe6e4' };
const TERRA: CorDoGenero = { base: '#a34a17', escura: '#5c2608', clara: '#faeadf' };
const OURO: CorDoGenero = { base: '#8a6100', escura: '#4d3500', clara: '#faf0d4' };
const GRAFITE: CorDoGenero = { base: '#4b5563', escura: '#20262f', clara: '#eaedf1' };

/** As mesmas cores pelo nome, para quem não parte de um gênero (os ícones da tela inicial). */
export const CORES = { verde: VERDE, turquesa: TURQUESA, azul: AZUL, rosa: ROSA, terra: TERRA, ouro: OURO, roxo: ROXO };

export const PALETA = [VERDE, TURQUESA, AZUL, ANIL, ROXO, ROSA, VERMELHO, TERRA, OURO, GRAFITE];

/** A primeira família que casar vence, então o específico vem antes do genérico. */
const FAMILIAS: [RegExp, CorDoGenero][] = [
  [/bossa|fado|trova|bolero/, TURQUESA],
  [/samba|pagode|choro|velha guarda/, VERDE],
  [/sertanej|caipira|moda de viola|guarania|regional|nativista|country|folk|corrido|ranchera|banda/, TERRA],
  [/forro|piseiro|baiao|axe|arrocha|marcha|mariachi/, OURO],
  [/mpb|musica popular|jovem guarda|tropic/, ROSA],
  [/gospel|religios|new age|classic|erudit/, ROXO],
  [/metal|hardcore|punk|grunge|gotic|industrial|emocore/, GRAFITE],
  [/rock|ska|reggae(?!ton)|surf/, VERMELHO],
  [/jazz|blues|soul|r&b|instrumental|psicodel/, ANIL],
  [/funk|rap|hip hop|trap|reggaeton|dancehall|disco|dance|house|eletron|tecno/, ROXO],
  [/salsa|cumbia|merengue|mambo|bachata|tango|flamenco|vallenato|zamba|andina|afro/, TERRA],
  [/pop|romantic|brega|infantil/, ROSA],
];

export const semAcento = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Sem gênero conhecido, a semente (o slug) escolhe uma cor fixa: a página não muda a cada visita. */
export function corDoGenero(genero: string | null | undefined, semente = ''): CorDoGenero {
  const g = semAcento(genero ?? '');
  const familia = g && FAMILIAS.find(([re]) => re.test(g));
  if (familia) return familia[1];
  let h = 0;
  for (const c of g || semente) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETA[h % PALETA.length];
}
