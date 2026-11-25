import { describe, expect, it } from 'vitest';
import { CANCEL_DISTANCE, ELASTIC_MS, elasticScrollY, scrollCueMode, scrollCuePull } from './scrollGesture';

describe('ícone da rolagem', () => {
  it('cancela o arraste curto e indica a direção do longo', () => {
    expect(scrollCueMode(0)).toBe('cancel');
    expect(scrollCueMode(-(CANCEL_DISTANCE - 1))).toBe('cancel');
    expect(scrollCueMode(CANCEL_DISTANCE)).toBe('down');
    expect(scrollCueMode(-CANCEL_DISTANCE)).toBe('up');
  });

  it('estica cada vez menos e nunca passa do limite', () => {
    const near = scrollCuePull(100, 800), far = scrollCuePull(5000, 800);
    expect(far.scale).toBeGreaterThan(near.scale);
    expect(far.scale).toBeLessThan(1.3);
    expect(scrollCuePull(-100, 800).shift).toBe(-near.shift);
    expect(Math.abs(far.shift)).toBeLessThanOrEqual(36);
  });
});

describe('encaixe elástico', () => {
  it('sai da origem, termina exatamente no alvo e passa dele no caminho', () => {
    expect(elasticScrollY(100, 300, 0)).toBe(100);
    expect(elasticScrollY(100, 300, ELASTIC_MS)).toBe(300);
    const path = Array.from({ length: 60 }, (_, i) => elasticScrollY(100, 300, i * ELASTIC_MS / 60));
    expect(Math.max(...path)).toBeGreaterThan(300);
    expect(Math.max(...path)).toBeLessThan(330);
  });

  it('limita o balanço num salto de várias telas', () => {
    const path = Array.from({ length: 200 }, (_, i) => elasticScrollY(0, 9000, i * ELASTIC_MS / 200));
    expect(Math.max(...path)).toBeGreaterThan(9010);
    expect(Math.max(...path)).toBeLessThan(9030);
  });
});
