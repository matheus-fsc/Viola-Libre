import { describe, expect, it } from 'vitest';
import {
  analisarMashup,
  cicloDe,
  compararAndamento,
  notaDoPar,
  prepararMusica,
  LIMIAR_SOBREPOR,
  passoDoAcorde,
  secaoInstrumental,
  semelhancaDeSecoes,
} from './mashup';

/*
 * O par de referência é o que motivou o recurso: «Sujeito de Sorte» (Belchior) e «Palpite»
 * (Vanessa Rangel), ambas em Mi, ambas em I, II/I, IV, I. As progressões abaixo são as da
 * cifra do acervo; a letra fica de fora, só a harmonia interessa ao motor.
 */
const SUJEITO = {
  titulo: 'Sujeito de Sorte',
  bpm: 88.235,
  secoes: [
    { label: 'Primeira Parte', ordem: 0, acordes: ['E', 'F#7/E', 'A/E', 'E', 'E', 'F#7/E', 'A/E', 'E'] },
    { label: 'Segunda Parte', ordem: 1, acordes: ['E', 'F#7/E', 'A/E', 'E', 'A/E', 'E', 'A/E', 'E'] },
  ],
};

const PALPITE = {
  titulo: 'Palpite',
  secoes: [
    { label: 'Intro', ordem: 0, acordes: ['E', 'F#/E', 'A2', 'E', 'F#/E', 'A2', 'E'] },
    { label: 'Pré-Refrão', ordem: 1, acordes: ['A2', 'C#m7', 'A2', 'C7M', 'D2', 'C7M', 'D2'] },
    { label: 'Refrão', ordem: 2, acordes: ['E', 'F#/E', 'A2', 'Am6', 'E', 'F#/E', 'A2', 'E'] },
  ],
};

describe('passoDoAcorde', () => {
  it('ignora baixo, sétima e nona: o que conta é grau e terça', () => {
    expect(passoDoAcorde('F#7/E', 4)).toBe('2M');
    expect(passoDoAcorde('F#/E', 4)).toBe('2M');
    expect(passoDoAcorde('A2', 4)).toBe('5M');
    expect(passoDoAcorde('A/E', 4)).toBe('5M');
  });

  it('mantém a terça menor separada da maior', () => {
    expect(passoDoAcorde('Am6', 4)).toBe('5m');
    expect(passoDoAcorde('Bdim', 0)).toBe('11d');
  });

  it('devolve null para o que não tem fundamental', () => {
    expect(passoDoAcorde('N.C.', 0)).toBeNull();
  });

  it('não derruba a análise com grafia fora da tabela de notas', () => {
    expect(() => passoDoAcorde('E#', 0)).not.toThrow();
  });
});

describe('cicloDe', () => {
  it('reduz duas voltas iguais a uma', () => {
    expect(cicloDe(['0M', '2M', '5M', '0M', '2M', '5M', '0M'])).toEqual(['0M', '2M', '5M']);
  });

  it('deixa como está o que não se repete', () => {
    expect(cicloDe(['0M', '5M', '7M'])).toEqual(['0M', '5M', '7M']);
  });
});

describe('semelhancaDeSecoes', () => {
  it('dá nota máxima à mesma progressão com número de voltas diferente', () => {
    const umaVolta = ['0M', '2M', '5M', '0M'];
    const duasVoltas = ['0M', '2M', '5M', '0M', '2M', '5M', '0M'];
    expect(semelhancaDeSecoes(umaVolta, duasVoltas)).toBe(1);
  });

  it('um acorde de passagem custa pouco', () => {
    const base = ['0M', '2M', '5M', '0M'];
    const comPassagem = ['0M', '2M', '5M', '5m', '0M', '2M', '5M', '0M'];
    expect(semelhancaDeSecoes(base, comPassagem)).toBeGreaterThanOrEqual(LIMIAR_SOBREPOR);
  });

  it('progressões sem nada em comum dão zero', () => {
    expect(semelhancaDeSecoes(['0M', '7M'], ['3m', '10M'])).toBe(0);
  });

  it('um vamp de um acorde só nunca chega perto de sobrepor', () => {
    expect(semelhancaDeSecoes(['0M'], ['0M', '5M', '7M', '0M'])).toBeLessThan(0.3);
  });
});

describe('compararAndamento', () => {
  it('aceita o dobro do pulso como o mesmo andamento', () => {
    const r = compararAndamento(88, 176);
    expect(r.fator).toBe(0.5);
    expect(r.ajustePct).toBe(0);
    expect(r.score).toBe(1);
  });

  it('cobra a diferença de andamento a partir de 3%', () => {
    expect(compararAndamento(100, 102).score).toBe(1);
    expect(compararAndamento(100, 110).score).toBeLessThan(1);
    expect(compararAndamento(100, 125).score).toBe(0);
  });
});

describe('secaoInstrumental', () => {
  it('reconhece os rótulos sem voz', () => {
    expect(secaoInstrumental('Intro')).toBe(true);
    expect(secaoInstrumental('Solo')).toBe(true);
    expect(secaoInstrumental('Refrão')).toBe(false);
    expect(secaoInstrumental('Primeira Parte')).toBe(false);
  });
});

describe('analisarMashup', () => {
  it('Sujeito de Sorte e Palpite: mesmo tom, refrão sobre a primeira parte', () => {
    const r = analisarMashup(SUJEITO, PALPITE)!;
    expect(r.tomA.key).toBe('E');
    expect(r.tomB.key).toBe('E');
    expect(r.transposicaoB).toBe(0);
    expect(r.nota).toBeGreaterThan(0.8);

    const primeiro = r.roteiro[0];
    expect(primeiro.modo).toBe('sobrepor');
    // O refrão, que é cantado, vence a intro, que casa igual mas não tem voz.
    expect(r.secoesB[primeiro.b!].label).toBe('Refrão');
  });

  it('o pré-refrão em bVI e bVII não entra no roteiro', () => {
    const r = analisarMashup(SUJEITO, PALPITE)!;
    const preRefrao = r.secoesB.findIndex(s => s.label === 'Pré-Refrão');
    expect(r.roteiro.some(b => b.b === preRefrao)).toBe(false);
  });

  it('leva a segunda música ao tom da primeira', () => {
    const paraSol: Record<string, string> = {
      E: 'G', 'F#/E': 'A/G', A2: 'C2', Am6: 'Cm6', 'C#m7': 'Em7', C7M: 'Eb7M', D2: 'F2',
    };
    const emSol = {
      titulo: 'Palpite em Sol',
      secoes: PALPITE.secoes.map(s => ({ ...s, acordes: s.acordes.map(a => paraSol[a]) })),
    };
    const r = analisarMashup(SUJEITO, emSol)!;
    expect(r.tomB.key).toBe('G');
    expect(r.transposicaoB).toBe(-3);
    // A transposição não muda o encaixe, só os nomes.
    expect(r.nota).toBeLessThan(analisarMashup(SUJEITO, PALPITE)!.nota);
    expect(r.roteiro[0].modo).toBe('sobrepor');
  });

  it('a introdução da base não vai para o solo da convidada', () => {
    // Apaga o Fogo Mané e Naquela Mesa: a introdução de uma tem a harmonia do solo da outra.
    const apaga = {
      titulo: 'Apaga o Fogo Mané',
      secoes: [
        { label: 'Intro', ordem: 0, acordes: ['Dm', 'Gm', 'A7', 'Dm'] },
        { label: '', ordem: 1, acordes: ['Dm', 'D7', 'Gm', 'A7', 'Dm'] },
      ],
    };
    const naquela = {
      titulo: 'Naquela Mesa',
      secoes: [
        { label: 'Intro', ordem: 0, acordes: ['Dm9/A', 'Bb7M', 'E7/B', 'Gm/Bb', 'A7'] },
        { label: 'Primeira Parte', ordem: 1, acordes: ['Dm', 'D7', 'Gm', 'Dm', 'A7', 'Dm'] },
        { label: 'Solo', ordem: 2, acordes: ['Dm', 'Gm', 'A7', 'Dm'] },
      ],
    };
    const r = analisarMashup(apaga, naquela)!;
    const abertura = r.roteiro.filter(b => b.a === 0);
    expect(abertura).toEqual([expect.objectContaining({ modo: 'a', a: 0 })]);
    expect(r.roteiro.some(b => b.b === 2 && r.roteiro.indexOf(b) <= 1)).toBe(false);
  });

  it('sem acordes reconhecíveis não há análise', () => {
    expect(analisarMashup({ titulo: 'x', secoes: [] }, PALPITE)).toBeNull();
  });
});

describe('notaDoPar', () => {
  it('dá a mesma nota que a análise completa', () => {
    const completa = analisarMashup(SUJEITO, PALPITE)!;
    const rapida = notaDoPar(prepararMusica(SUJEITO)!, prepararMusica(PALPITE)!);
    expect(rapida.nota).toBe(completa.nota);
    expect(rapida.harmonia).toBe(completa.harmonia);
    expect(rapida.transposicaoB).toBe(completa.transposicaoB);
  });
});

describe('secaoInstrumental', () => {
  it('reconhece intro, solo e instrumental', () => {
    for (const l of ['Intro', 'Solo', 'Instrumental', 'Final']) expect(secaoInstrumental(l)).toBe(true);
  });

  it('"Refrão Final" e "Segunda Parte" são cantados', () => {
    for (const l of ['Refrão Final', 'Segunda Parte', 'Pré-Refrão']) expect(secaoInstrumental(l)).toBe(false);
  });
});
