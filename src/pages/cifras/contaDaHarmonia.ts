import type { ComplexidadeHarmonica } from '../../engine/complexidadeHarmonica';
import type { Traduzir } from '../../i18n';

/** A conta por trás do nível, em uma frase: quantos acordes, quanto fora do campo... */
export function contaDaHarmonia(t: Traduzir, complexidade: ComplexidadeHarmonica): string {
  return t('cifra.harmoniaDica', {
    acordes: complexidade.acordes,
    fora: Math.round(complexidade.foraDoCampo * 100),
    variedade: complexidade.variedade.toFixed(1),
    modula: complexidade.modula ? t('cifra.harmoniaModula') : '',
  });
}
