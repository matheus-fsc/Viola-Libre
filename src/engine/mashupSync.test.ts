import { describe, expect, it } from 'vitest';
import type { BlocoDoRoteiro } from './mashup';
import { cronometrarRoteiro, emendar, estenderTemposFortes, primeiraPassada, passosDoRoteiro, proximoTocavel, trechoDaSecao, velocidadeDaConvidada } from './mashupSync';

const secao = (linhaInicio: number, linhaFim: number) => ({ label: 'x', ordem: 0, acordes: [], linhaInicio, linhaFim });
const FRASES = [
  { lineIndex: 3, startTime: 0.2, endTime: 2.3 },
  { lineIndex: 5, startTime: 2.3, endTime: 4.9 },
  { lineIndex: 21, startTime: 21.5, endTime: 23.4 },
];

describe('trechoDaSecao', () => {
  it('vai da primeira frase até a nota segurada depois da última, sem engolir o solo', () => {
    // Depois da linha 5 vem um intervalo de 16 s: só 3 s dele entram, para a nota terminar.
    expect(trechoDaSecao(secao(0, 17), FRASES)).toEqual({ inicio: 0.2, fim: 7.9 });
    expect(trechoDaSecao(secao(18, 30), FRASES)).toEqual({ inicio: 21.5, fim: 26.4 });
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
  const tempos = cronometrarRoteiro(roteiro, [secao(0, 17), secao(18, 30)], [secao(0, 10), secao(60, 70)], { frases: FRASES, temposFortes: [], instrumentais: [] }, { frases: FRASES, temposFortes: [], instrumentais: [] });

  it('acha os trechos das duas músicas', () => {
    expect(tempos[0]).toEqual({ a: { inicio: 0.2, fim: 7.9 }, b: { inicio: 0.2, fim: 7.9 } });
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

describe('emenda no compasso (Sujeito de Sorte com Palpite, timings reais)', () => {
  // Sujeito, Primeira Parte: a última frase ("...sofrer no ano passado") está cronometrada até
  // 19,34 s, mas "passado" é segurado; a Segunda Parte começa com a anacruse "Te-" em 21,5 s,
  // antes do tempo forte de 22,1 s.
  const SUJEITO = [
    { lineIndex: 3, startTime: 0.25, endTime: 2.31 },
    { lineIndex: 16, startTime: 15.9, endTime: 19.34 },
    { lineIndex: 21, startTime: 21.5, endTime: 23.43 },
  ];
  const FORTES_SUJEITO = [0.7, 3.44, 6.16, 8.9, 11.52, 14.18, 16.88, 19.44, 22.1, 24.76];
  const PRIMEIRA_PARTE = { label: 'Primeira Parte', ordem: 0, acordes: ['E'], linhaInicio: 0, linhaFim: 17 };

  // Palpite: "Me sinto só" vai até 62,1 s, e ali mesmo começa o "E aí", anacruse do tempo
  // forte de 63,14 s.
  const PALPITE = [
    { lineIndex: 76, startTime: 57.5, endTime: 60.14 },
    { lineIndex: 78, startTime: 60.14, endTime: 62.1 },
    { lineIndex: 83, startTime: 62.1, endTime: 66.92 },
    { lineIndex: 91, startTime: 80, endTime: 83.5 },
    { lineIndex: 96, startTime: 83.5, endTime: 86 },
  ];
  const FORTES_PALPITE = [57.32, 60.24, 63.14, 66.04, 68.96, 71.86, 74.78, 77.68, 80.6, 83.5, 86.4];
  const REFRAO = { label: 'Refrão', ordem: 3, acordes: ['E'], linhaInicio: 80, linhaFim: 92 };

  const base = trechoDaSecao(PRIMEIRA_PARTE, SUJEITO, FORTES_SUJEITO)!;
  const convidada = trechoDaSecao(REFRAO, PALPITE, FORTES_PALPITE)!;

  it('sozinho, o trecho não corta a palavra segurada nem invade a anacruse seguinte', () => {
    expect(base.fim).toBe(21.5);
  });

  it('sozinho, a entrada não volta para dentro da frase anterior ("me sinto só")', () => {
    expect(convidada.inicio).toBe(62.1);
  });

  it('na emenda, a convidada entra no "E aí" e a base é cortada a mesma distância do tempo forte', () => {
    const { fim, inicio } = emendar(base, convidada);
    expect(inicio).toBeCloseTo(62.1);
    expect(fim).toBeCloseTo(22.1 - (63.14 - 62.1));
    expect(fim).toBeGreaterThan(19.34);
    expect(fim).toBeLessThan(21.5);
  });

  it('passosDoRoteiro aplica a emenda na troca de música', () => {
    const roteiro = [{ modo: 'sobrepor' as const, a: 0, b: 0, acordes: [] }];
    const [a, b] = passosDoRoteiro(roteiro, [{ a: base, b: convidada }]);
    expect(a.trecho.fim).toBeCloseTo(21.06);
    expect(b.trecho.inicio).toBeCloseTo(62.1);
  });

  it('sem tempos fortes, o trecho fica nas frases e a emenda não mexe em nada', () => {
    const solto = trechoDaSecao(PRIMEIRA_PARTE, SUJEITO)!;
    expect(solto).toEqual({ inicio: 0.25, fim: 21.5 });
    expect(emendar(solto, convidada)).toEqual({ fim: 21.5, inicio: 62.1 });
  });
});

describe('primeiraPassada', () => {
  it('para quando a gravação repete linhas da seção (o "Ano passado" depois do instrumental)', () => {
    const frases = [
      { lineIndex: 44, startTime: 47.11, endTime: 50.02 },
      { lineIndex: 46, startTime: 50.02, endTime: 52.44 },
      { lineIndex: 44, startTime: 67.5, endTime: 71.05 },
      { lineIndex: 46, startTime: 71.05, endTime: 77 },
    ];
    expect(primeiraPassada(frases).map(f => f.startTime)).toEqual([47.11, 50.02]);
  });
});

describe('estenderTemposFortes', () => {
  it('continua a grade para trás até o zero e para frente além do fim', () => {
    // Como em Fátima: a grade só começa aos 26 s.
    const grade = [26, 28, 30, 32, 34];
    const estendida = estenderTemposFortes(grade, 40);
    expect(estendida[0]).toBe(0);
    expect(estendida).toContain(24);
    expect(estendida).toContain(2);
    expect(estendida[estendida.length - 1]).toBeGreaterThanOrEqual(40);
  });

  it('grade curta demais para medir o compasso fica como está', () => {
    expect(estenderTemposFortes([10, 12], 40)).toEqual([10, 12]);
  });
});

describe('emendar não corta a primeira sílaba de quem entra', () => {
  it('sem folga depois do último canto de quem sai, a entrada fica na frase, não no tempo forte', () => {
    const sai = { inicio: 0, fim: 20, emenda: { entrada: 0, primeiraFrase: 0, inicioMinimo: 0, saida: 20, ultimoCanto: 19.9, fimMaximo: 20 } };
    // Quem entra tem anacruse de 1,6 s antes do tempo forte de 46,6 s.
    const entra = { inicio: 45, fim: 60, emenda: { entrada: 46.6, primeiraFrase: 45, inicioMinimo: 44, saida: 60, ultimoCanto: 59, fimMaximo: 60 } };
    expect(emendar(sai, entra).inicio).toBe(45);
  });
});

describe('trecho curto demais', () => {
  it('sai da fila do player', () => {
    const roteiro = [{ modo: 'sobrepor' as const, a: 0, b: 0, acordes: [] }];
    const passos = passosDoRoteiro(roteiro, [{ a: { inicio: 0, fim: 45 }, b: { inicio: 15.1, fim: 16.5 } }]);
    expect(passos.map(p => p.musica)).toEqual(['a']);
  });

  it('o mesmo pedaço de áudio não toca duas vezes', () => {
    const roteiro = [
      { modo: 'a' as const, a: 0, acordes: [] },
      { modo: 'a' as const, a: 1, acordes: [] },
      { modo: 'a' as const, a: 2, acordes: [] },
    ];
    const tempos = [{ a: { inicio: 0, fim: 45 }, b: null }, { a: { inicio: 0, fim: 45 }, b: null }, { a: { inicio: 45, fim: 78 }, b: null }];
    expect(passosDoRoteiro(roteiro, tempos).map(p => p.bloco)).toEqual([0, 2]);
  });
});

