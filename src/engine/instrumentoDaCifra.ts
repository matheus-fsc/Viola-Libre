// Cifras escritas para viola caipira abrem em viola, na afinação da tablatura.
//
// Sem isto, quem tem violão como instrumento preferido via a tablatura de viola convertida
// para violão pelo transpositor de tabs, e os acordes desenhados no braço errado.
import { splitHtmlByTabs, parseTabText } from './tabTransposer';
import { PRESET_INSTRUMENTS } from './tunings';

const NOTA: Record<string, number> = {
  c: 0, 'c#': 1, db: 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, gb: 6,
  g: 7, 'g#': 8, ab: 8, a: 9, 'a#': 10, bb: 10, b: 11, h: 11,
};

/** Versões vindas do Cifras de Viola: `version_name` "Viola" e slug terminado na fonte. */
export function ehCifraDeViola(versionName: string | null | undefined, songSlug: string | null | undefined): boolean {
  return (versionName ?? '').trim().toLowerCase() === 'viola' || /-cifrasdeviola\/?$/.test(songSlug ?? '');
}

const assinatura = (classes: number[]) => [...classes].sort((a, b) => a - b).join(',');

/**
 * Afinação de viola cujas notas soltas são as da tablatura. Compara o conjunto de notas,
 * não a ordem: há tablaturas escritas da corda grave para a aguda.
 */
export function afinacaoDaTablatura(html: string): string | null {
  const viola = PRESET_INSTRUMENTS.find(i => i.id === 'viola');
  if (!viola) return null;
  const porAssinatura = new Map(viola.tunings.map(t => [assinatura(t.strings.map(m => m % 12)), t.id]));
  for (const segmento of splitHtmlByTabs(html)) {
    if (segmento.type !== 'tab') continue;
    const tab = parseTabText(segmento.content);
    if (!tab || tab.rows.length !== 5) continue;
    const classes = tab.rows.map(r => NOTA[r.label.trim().toLowerCase()] ?? -1);
    if (classes.includes(-1)) continue;
    const achada = porAssinatura.get(assinatura(classes));
    if (achada) return achada;
  }
  return null;
}

/** Instrumento e afinação para abrir a cifra, ou null para seguir a preferência da pessoa. */
export function instrumentoDaCifra(
  cifra: { version_name?: string | null; content_html: string },
  songSlug: string | null | undefined,
): { instId: string; tuningId: string } | null {
  if (!ehCifraDeViola(cifra.version_name, songSlug)) return null;
  const viola = PRESET_INSTRUMENTS.find(i => i.id === 'viola');
  if (!viola) return null;
  return { instId: viola.id, tuningId: afinacaoDaTablatura(cifra.content_html) ?? viola.defaultTuningId ?? viola.tunings[0].id };
}
