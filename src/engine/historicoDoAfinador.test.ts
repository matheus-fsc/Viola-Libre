import { describe, expect, it } from 'vitest';
import { criarHistorico, HISTORICO_MS } from './historicoDoAfinador';
import { midiToFrequency } from './pitchDetect';

const suave = (note: number, cents = 0, held = false) =>
  ({ note, cents, held, frequency: midiToFrequency(note + cents / 100), confidence: 1 });

describe('histórico do afinador', () => {
  it('junta as leituras seguidas da mesma nota e tira a média do desvio', () => {
    const h = criarHistorico();
    for (let i = 0; i < 10; i++) h.anotar(110, suave(45, i % 2 ? 10 : 0), i * 40);
    expect(h.notas()).toHaveLength(1);
    expect(h.notas()[0]).toMatchObject({ nota: 45, inicio: 0, fim: 360 });
    expect(h.notas()[0].cents).toBeCloseTo(5);
  });

  it('ignora esbarrão curto e separa notas diferentes', () => {
    const h = criarHistorico();
    for (let i = 0; i < 8; i++) h.anotar(110, suave(45), i * 40);
    h.anotar(220, suave(57), 320);
    for (let i = 9; i < 20; i++) h.anotar(146.8, suave(50), i * 40);
    expect(h.notas().map(n => n.nota)).toEqual([45, 50]);
  });

  it('a mesma corda tocada de novo depois de um silêncio é outra entrada', () => {
    const h = criarHistorico();
    for (let i = 0; i < 8; i++) h.anotar(110, suave(45), i * 40);
    for (let i = 0; i < 8; i++) h.anotar(110, suave(45), 3000 + i * 40);
    expect(h.notas()).toHaveLength(2);
  });

  it('guarda a leitura crua mesmo quando ela foi descartada, e a mantida como silêncio', () => {
    const h = criarHistorico();
    h.anotar(440, suave(45), 0);
    h.anotar(null, suave(45, 0, true), 40);
    expect(h.amostras()[0]).toMatchObject({ bruta: 69, nota: 45 });
    expect(h.amostras()[1]).toMatchObject({ bruta: null, nota: null });
  });

  it('descarta o que passou de um minuto e limpa tudo', () => {
    const h = criarHistorico();
    h.anotar(110, suave(45), 0);
    h.anotar(110, suave(45), HISTORICO_MS + 1);
    expect(h.amostras()).toHaveLength(1);
    h.limpar();
    expect(h.amostras()).toHaveLength(0);
  });
});
