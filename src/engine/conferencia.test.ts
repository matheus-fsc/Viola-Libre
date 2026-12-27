import { describe, expect, it } from 'vitest';
import type { StatusDeVerso, TimingReview } from '../services/timingApi';
import {
  alturaDaLinha,
  abrirConferencia, acaoDaTecla, avancar, chaveDaPassagem, marcasPorLinha, passagensParaConferir, trechoParaOuvir,
  versoAceso, versosEmVolta, voltar,
} from './conferencia';

const passagem = (lineIndex: number, startTime: number, status: StatusDeVerso = 'pendente') =>
  ({ lineIndex, startTime, doubt: 0.7, status, answers: 0 });
const review = (...phrases: TimingReview['phrases']): TimingReview => ({ threshold: 0.4, phrases });
const nenhuma = new Set<string>();
const respondidas = (...p: { lineIndex: number; startTime: number }[]) => new Set(p.map(chaveDaPassagem));

describe('marcasPorLinha', () => {
  it('marca pendente e disputado, e deixa o conferido sem marca', () => {
    const marcas = marcasPorLinha(review(passagem(1, 10), passagem(2, 20, 'disputado'), passagem(3, 30, 'conferido'), passagem(4, 40, 'corrigir')), nenhuma);
    expect([...marcas]).toEqual([
      [1, { tipo: 'duvida', vezes: 1 }], [2, { tipo: 'duvida', vezes: 1 }], [4, { tipo: 'corrigir', vezes: 1 }],
    ]);
  });

  it('mantém a marca do verso repetido até a última passagem em dúvida ser respondida', () => {
    const refrao = review(passagem(5, 30), passagem(5, 90, 'conferido'), passagem(5, 150));
    expect(marcasPorLinha(refrao, nenhuma).get(5)).toEqual({ tipo: 'duvida', vezes: 2 });
    expect(marcasPorLinha(refrao, respondidas({ lineIndex: 5, startTime: 30 })).get(5)).toEqual({ tipo: 'duvida', vezes: 1 });
    expect(marcasPorLinha(refrao, respondidas({ lineIndex: 5, startTime: 30 }, { lineIndex: 5, startTime: 150 })).size).toBe(0);
  });

  it('na mesma linha, a dúvida vence o corrigir em qualquer ordem', () => {
    for (const r of [review(passagem(5, 30, 'corrigir'), passagem(5, 90)), review(passagem(5, 30), passagem(5, 90, 'corrigir'))]) {
      expect(marcasPorLinha(r, nenhuma).get(5)).toEqual({ tipo: 'duvida', vezes: 1 });
      const emDuvida = passagensParaConferir(r, nenhuma)[0];
      expect(marcasPorLinha(r, respondidas(emDuvida)).get(5)).toEqual({ tipo: 'corrigir', vezes: 1 });
    }
  });

  it('não marca nada sem revisão', () => {
    expect(marcasPorLinha(undefined, nenhuma).size).toBe(0);
  });
});

describe('percurso da conferência', () => {
  const r = review(passagem(1, 10), passagem(5, 30), passagem(2, 40, 'conferido'), passagem(5, 90), passagem(8, 120));

  it('começa pela primeira dúvida e termina depois da última', () => {
    let c = abrirConferencia(r, nenhuma, null);
    expect(c.fila.map(p => p.startTime)).toEqual([10, 30, 90, 120]);
    const ouvidos: (number | null)[] = [];
    while (c.atual !== null) { ouvidos.push(c.fila[c.atual].startTime); c = avancar(c); }
    expect(ouvidos).toEqual([10, 30, 90, 120]);
    expect(avancar(c)).toBe(c);
  });

  it('aberta por um verso repetido, vai à passagem sem resposta e depois dá a volta', () => {
    let c = abrirConferencia(r, respondidas({ lineIndex: 5, startTime: 30 }), 5);
    expect(c.fila[c.atual!].startTime).toBe(90);
    c = avancar(c);
    expect(c.fila[c.atual!].startTime).toBe(120);
    c = avancar(c);
    expect(c.fila[c.atual!].startTime).toBe(10);
  });

  it('abre um verso para corrigir sem pôr os outros corrigidos na fila', () => {
    const c = abrirConferencia(review(passagem(1, 10), passagem(3, 20, 'corrigir'), passagem(4, 30, 'corrigir')), nenhuma, 3);
    expect(c.fila.map(p => p.lineIndex)).toEqual([1, 3]);
    expect(c.fila[c.atual!].lineIndex).toBe(3);
  });

  it('volta ao verso anterior, inclusive depois do fim', () => {
    const inicio = abrirConferencia(review(passagem(1, 10), passagem(2, 20)), nenhuma, null);
    expect(voltar(inicio)).toBe(inicio);
    const fim = avancar(avancar(inicio));
    expect(fim.atual).toBeNull();
    expect(voltar(fim).atual).toBe(1);
    expect(voltar(voltar(fim))).toEqual(inicio);
  });

  it('sem nada a conferir, já nasce no fim', () => {
    expect(abrirConferencia(r, respondidas(...r.phrases), null).atual).toBeNull();
    expect(abrirConferencia(undefined, nenhuma, null).atual).toBeNull();
  });
});

describe('versosEmVolta', () => {
  const linhas = ['Primeiro', 'Refrão &amp; coro', '  Segundo   verso ', ''];
  const phrases = [
    { lineIndex: 0, startTime: 0, endTime: 5 }, { lineIndex: 1, startTime: 5, endTime: 10 },
    { lineIndex: 2, startTime: 10, endTime: 15 }, { lineIndex: 1, startTime: 15, endTime: 20 },
    { lineIndex: 3, startTime: 20, endTime: 25 },
  ];

  it('usa a ordem do canto, diferente em cada repetição do mesmo verso', () => {
    const textos = (startTime: number) => versosEmVolta(phrases, { lineIndex: 1, startTime }, linhas).map(v => v.texto);
    expect(textos(5)).toEqual(['Primeiro', 'Refrão & coro', 'Segundo verso']);
    expect(textos(15)).toEqual(['Segundo verso', 'Refrão & coro', '♪']);
  });

  it('acende o verso do tempo atual e nenhum fora deles', () => {
    const versos = versosEmVolta(phrases, { lineIndex: 0, startTime: 0 }, linhas);
    expect(versos.map(v => v.alvo)).toEqual([true, false]);
    expect([0, 4.9, 5, 10].map(t => versoAceso(versos, t))).toEqual([0, 0, 1, -1]);
  });

  it('ainda mostra o verso que não está nas frases do timing', () => {
    expect(versosEmVolta([], { lineIndex: 0, startTime: 7 }, linhas)).toEqual([{ texto: 'Primeiro', startTime: 7, endTime: 10, alvo: true }]);
  });
});

describe('trecho e teclas', () => {
  it('começa três segundos antes, sem passar do início, e limita o fim', () => {
    expect(trechoParaOuvir({ startTime: 52, endTime: 56 })).toEqual({ de: 49, ate: 56.5 });
    expect(trechoParaOuvir({ startTime: 1, endTime: 1.5 })).toEqual({ de: 0, ate: 4 });
    expect(trechoParaOuvir({ startTime: 10, endTime: 60 })).toEqual({ de: 7, ate: 18 });
  });

  it('traduz só os atalhos combinados', () => {
    expect(['1', '2', '3', '4'].map(k => acaoDaTecla(k))).toEqual(
      ['certo', 'antes', 'depois', 'nao_canta'].map(resposta => ({ tipo: 'responder', resposta })));
    expect(acaoDaTecla(' ')).toEqual({ tipo: 'ouvir' });
    expect(acaoDaTecla('Escape')).toEqual({ tipo: 'fechar' });
    for (const k of ['0', '5', '12', 'a', 'Enter']) expect(acaoDaTecla(k)).toBeNull();
  });
});

describe('alturaDaLinha', () => {
  it('fica logo abaixo da janela no topo', () => expect(alturaDaLinha({ top: 8, bottom: 300 }, 768)).toBe(324));
  it('vai para o vão de cima quando a janela foi levada ao pé', () => expect(alturaDaLinha({ top: 420, bottom: 712 }, 768)).toBe(210));
  it('sem vão que sirva em cima, segue abaixo da janela', () => expect(alturaDaLinha({ top: 150, bottom: 700 }, 768)).toBe(724));
});
