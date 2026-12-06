import { describe, expect, it } from 'vitest';
import type { BlocoDoRoteiro } from './mashup';
import { alinharAoCompasso, cronometrarRoteiro, passosDoRoteiro, proximoTocavel, trechoDaSecao, velocidadeDaConvidada } from './mashupSync';

const secao = (linhaInicio: number, linhaFim: number) => ({ label: 'x', ordem: 0, acordes: [], linhaInicio, linhaFim });
const FRASES = [
  { lineIndex: 3, startTime: 0.2, endTime: 2.3 },
  { lineIndex: 5, startTime: 2.3, endTime: 4.9 },
  { lineIndex: 21, startTime: 21.5, endTime: 23.4 },
];

describe('trechoDaSecao', () => {
  it('vai da primeira à última frase dentro das linhas da seção', () => {
    expect(trechoDaSecao(secao(0, 17), FRASES)).toEqual({ inicio: 0.2, fim: 4.9 });
    expect(trechoDaSecao(secao(18, 30), FRASES)).toEqual({ inicio: 21.5, fim: 23.4 });
  });

  it('null quando o timing não cobre a seção ou ela não sabe as linhas', () => {
    expect(trechoDaSecao(secao(40, 50), FRASES)).toBeNull();
    expect(trechoDaSecao({ label: 'x', ordem: 0, acordes: [] }, FRASES)).toBeNull();
  });
});

describe('roteiro cronometrado', () => {
  const roteiro: BlocoDoRoteiro[] = [
    { modo: 'sobrepor', a: 0, b: 0, acordes: [] },
    { modo: 'b', b: 1, acordes: [] },
    { modo: 'a', a: 1, acordes: [] },
  ];
  const tempos = cronometrarRoteiro(roteiro, [secao(0, 17), secao(18, 30)], [secao(0, 10), secao(60, 70)], FRASES, FRASES);

  it('acha os trechos das duas músicas', () => {
    expect(tempos[0]).toEqual({ a: { inicio: 0.2, fim: 4.9 }, b: { inicio: 0.2, fim: 4.9 } });
    expect(tempos[1].b).toBeNull();
  });

  it('o bloco de mesma harmonia vira dois passos: base, depois convidada', () => {
    const passos = passosDoRoteiro(roteiro, tempos);
    expect(passos.map(p => [p.bloco, p.musica])).toEqual([[0, 'a'], [0, 'b'], [2, 'a']]);
  });

  it('cada passo toca uma música só', () => {
    for (const passo of passosDoRoteiro(roteiro, tempos)) expect(['a', 'b']).toContain(passo.musica);
  });

  it('pula o bloco que o timing não cobre', () => {
    expect(proximoTocavel(roteiro, tempos, 1)).toBe(2);
    expect(proximoTocavel(roteiro, tempos, 3)).toBe(-1);
  });
});

describe('velocidadeDaConvidada', () => {
  const YT = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  it('não acelera quando a velocidade mais próxima erra mais que ficar parado', () => {
    expect(velocidadeDaConvidada(5.9, YT)).toBe(1);
  });

  it('usa a velocidade fina quando o player aceita', () => {
    expect(velocidadeDaConvidada(5.9, [0.95, 1, 1.05, 1.1])).toBe(1.05);
  });

  it('sem andamento fica na normal', () => {
    expect(velocidadeDaConvidada(null, YT)).toBe(1);
  });
});

describe('alinharAoCompasso', () => {
  // Compassos de 2,72 s (88 BPM em 4/4).
  const FORTES = [0, 2.72, 5.44, 8.16, 10.88, 13.6, 16.32, 19.04, 21.76];

  it('recua o começo até o tempo forte antes da anacruse e fecha o compasso no fim', () => {
    expect(alinharAoCompasso({ inicio: 0.25, fim: 19.3 }, FORTES)).toEqual({ inicio: 0, fim: 21.76 });
  });

  it('frase que já começa no tempo forte fica onde está', () => {
    expect(alinharAoCompasso({ inicio: 5.5, fim: 10.8 }, FORTES)).toEqual({ inicio: 5.44, fim: 10.88 });
  });

  it('sem tempos fortes, as pontas ficam nas frases', () => {
    expect(alinharAoCompasso({ inicio: 0.25, fim: 19.3 }, [])).toEqual({ inicio: 0.25, fim: 19.3 });
  });

  it('não estica o trecho até um tempo forte distante, quando o timing tem buraco', () => {
    expect(alinharAoCompasso({ inicio: 30, fim: 40 }, FORTES)).toEqual({ inicio: 30, fim: 40 });
  });
});
