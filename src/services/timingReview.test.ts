import { describe, expect, it } from 'vitest';
import { buildCommunityCards } from '../engine/timingVariants';
import { normalizeContribution } from './timingApi';

const verso = { lineIndex: 4, startTime: 52.22, doubt: 0.739, status: 'pendente', answers: 1 };
const ler = (review: unknown) => normalizeContribution({ id: 'auto', duration: 90, review });

describe('review do timing', () => {
  it('lê o contrato, em ordem de tempo e sem campos extras', () => {
    const antes = { ...verso, startTime: 10, status: 'conferido' };
    expect(ler({ threshold: 0.4, phrases: [{ ...verso, extra: 1 }, antes] }).review).toEqual({ threshold: 0.4, phrases: [antes, verso] });
  });

  it('descarta o campo inválido e preserva o resto do timing', () => {
    const versosRuins = [null, 'x', { ...verso, lineIndex: -1 }, { ...verso, lineIndex: 1.5 }, { ...verso, startTime: '52' },
      { ...verso, startTime: -1 }, { ...verso, doubt: 2 }, { ...verso, doubt: NaN }, { ...verso, status: 'novo' }, { ...verso, answers: -1 }];
    const ruins = [undefined, null, 'x', [], {}, { threshold: 0.4 }, { threshold: 0.4, phrases: [] }, { threshold: '0.4', phrases: [verso] },
      ...versosRuins.map(v => ({ threshold: 0.4, phrases: [verso, v] }))];
    for (const review of ruins) {
      const timing = ler(review);
      expect(timing, JSON.stringify(review)).not.toHaveProperty('review');
      expect(timing).toMatchObject({ id: 'auto', duration: 90 });
    }
  });

  it('não leva as dúvidas para a versão sem dedilhado, que tem outro relógio', () => {
    const timing = normalizeContribution({ id: 'auto', duration: 15, source: 'auto', review: { threshold: 0.4, phrases: [verso] },
      phrases: [{ lineIndex: 0, startTime: 0, endTime: 3 }, { lineIndex: 2, startTime: 9, endTime: 12 }] });
    const [original, derivada] = buildCommunityCards([timing], ['lyric', 'tab', 'lyric']);
    expect(original.timing.review).toBeDefined();
    expect(derivada.withoutTabs).toBe(true);
    expect(derivada.timing.review).toBeUndefined();
  });
});
