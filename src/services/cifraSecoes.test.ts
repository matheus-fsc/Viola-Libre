import { describe, expect, it } from 'vitest';
import { secoesDaCifra } from './cifraSecoes';

const CIFRA = `<pre><span class="tablatura">[Tab - Frase 1 - Violão]

                     <b>E</b>
<span class="cnt">E|--------|</span>
</span>
[Intro] <b>E</b>  <b>F#/E</b>  <b>A2</b>

[Primeira Parte]

<b>E</b>
  Uma linha qualquer
                <b>F#/E</b>
Outra linha qualquer

[Refrão]

   <b>A2</b>   <b>Am6</b>
Mais uma linha
</pre>`;

describe('secoesDaCifra', () => {
  it('separa as seções pelos marcadores e deixa a tab de fora', () => {
    const secoes = secoesDaCifra(CIFRA);
    expect(secoes.map(s => s.label)).toEqual(['Intro', 'Primeira Parte', 'Refrão']);
    expect(secoes.map(s => s.ordem)).toEqual([0, 1, 2]);
  });

  it('conta os acordes que estão na mesma linha do marcador', () => {
    expect(secoesDaCifra(CIFRA)[0].acordes).toEqual(['E', 'F#/E', 'A2']);
  });

  it('mantém a ordem dos acordes dentro da seção', () => {
    const secoes = secoesDaCifra(CIFRA);
    expect(secoes[1].acordes).toEqual(['E', 'F#/E']);
    expect(secoes[2].acordes).toEqual(['A2', 'Am6']);
  });

  it('acordes antes do primeiro marcador ficam numa seção sem rótulo', () => {
    expect(secoesDaCifra('<pre><b>C</b>  <b>G</b>\nletra</pre>')).toEqual([
      { label: '', ordem: 0, acordes: ['C', 'G'], linhaInicio: 0, linhaFim: 1, texto: ['<b>C</b>  <b>G</b>', 'letra'], linhaTexto: 0 },
    ]);
  });

  it('guarda as linhas na contagem dos timings', () => {
    const secoes = secoesDaCifra(CIFRA);
    const linhas = CIFRA.split('\n');
    expect(linhas[secoes[1].linhaInicio]).toBe('[Primeira Parte]');
    expect(secoes[1].linhaFim).toBe(linhas.indexOf('[Refrão]') - 1);
    expect(secoes[2].linhaFim).toBe(linhas.length - 1);
  });

  it('mantém a marcação do acorde quando a linha traz anotação ("E  (Frase 1)")', () => {
    const [secao] = secoesDaCifra('<pre>[Refrão]\n           <b>E</b>  (Frase 1)\nDa língua tua</pre>');
    expect(secao.texto[0]).toBe('           <b>E</b>  (Frase 1)');
  });

  it('o texto da seção sai sem o rótulo e sem as linhas em branco das pontas', () => {
    const [intro, primeira] = secoesDaCifra(CIFRA);
    expect(intro.texto).toEqual([' <b>E</b>  <b>F#/E</b>  <b>A2</b>']);
    expect(primeira.texto).toEqual(['<b>E</b>', '  Uma linha qualquer', '                <b>F#/E</b>', 'Outra linha qualquer']);
    expect(CIFRA.split('\n')[primeira.linhaTexto]).toBe('<b>E</b>');
  });

  it('escapa o que sobrou de marcação quebrada', () => {
    const [secao] = secoesDaCifra('[Refrão]\n<b>C</b>\na < b e <img src=x');
    expect(secao.texto.join('\n')).not.toMatch(/<(?!\/?b>)/);
  });

  it('o "( acordes )" que fecha uma parte cantada vira uma seção instrumental', () => {
    const cifra = '<pre>[Segunda Parte]\n<b>E</b>\nmas esse ano eu não morro\n\n( <b>E</b>  <b>F#7/E</b> )\n( <b>A/E</b>  <b>E</b> )\n\n[Primeira Parte]\n<b>E</b>\nPresentemente</pre>';
    const secoes = secoesDaCifra(cifra);
    expect(secoes.map(s => [s.label, s.linhaInicio, s.linhaFim, s.acordes.join(' ')])).toEqual([
      ['Segunda Parte', 0, 3, 'E'],
      ['Instrumental', 4, 6, 'E F#7/E A/E E'],
      ['Primeira Parte', 7, 9, 'E'],
    ]);
  });

  it('acordes entre parênteses antes de qualquer letra continuam na seção', () => {
    const secoes = secoesDaCifra('<pre>[Intro]\n( <b>E</b>  <b>A2</b> )\n<b>E</b>\nletra</pre>');
    expect(secoes).toHaveLength(1);
  });

  it('cifra sem marcador nenhum é dividida nas estrofes', () => {
    const cifra = '<pre><b>C</b>\num\n<b>G</b>\ndois\n\n<b>Am</b>\ntres\n<b>F</b>\nquatro</pre>';
    expect(secoesDaCifra(cifra).map(s => [s.linhaInicio, s.acordes.join(' ')])).toEqual([[0, 'C G'], [4, 'Am F']]);
  });

  it('parte marcada não se divide nas estrofes', () => {
    const cifra = '<pre>[Verso]\n<b>C</b>\num\n<b>G</b>\ndois\n\n<b>Am</b>\ntres\n<b>F</b>\nquatro</pre>';
    expect(secoesDaCifra(cifra)).toHaveLength(1);
  });

  it('tablatura sem o marcador [Tab] não vira seção', () => {
    const cifra = '<pre><span class="tablatura"><b>G</b>  <b>D</b>\n<span class="cnt">E|-3-3---5-|\nB|---3-3---|</span></span>\nx2\n\n[Intro]\n<b>D</b> <b>C</b>\n\n[Verso]\n<b>G</b>\nletra</pre>';
    expect(secoesDaCifra(cifra).map(s => s.label)).toEqual(['Intro', 'Verso']);
  });

  it('a letra sem rótulo depois de uma [Tab] não some com a tablatura', () => {
    // O formato de Apaga o Fogo Mané: um só rótulo, a tab da introdução e a letra inteira solta.
    const cifra = '<pre>[Intro] <b>Dm</b>  <b>Gm</b>\n\n<span class="tablatura">[Tab - Intro]\n\n<span class="cnt">E|-13--12-|\nB|-------|</span></span>\n\n'
      + '<b>A7</b>   <b>Dm</b>\nInez saiu dizendo\n<b>Gm</b>\nPode me esperar\n\n<b>D7</b>\nProcurei na Central\n<b>A7</b>\nAndei a cidade</pre>';
    expect(secoesDaCifra(cifra).map(s => s.acordes.join(' '))).toEqual(['Dm Gm', 'A7 Dm Gm', 'D7 A7']);
  });

  it('o dedilhado é tablatura, e a letra depois dele é da parte vazia que veio antes', () => {
    // O formato de Naquela Mesa: a parte, o dedilhado dela em sistemas numerados, e a letra.
    const cifra = '<pre>[Primeira Parte]\n\n[Dedilhado - Primeira Parte]\n\nParte 1 de 2\n<b>Dm</b>\nE|---1---|\nB|-3---3-|\n\n'
      + 'Parte 2 de 2\n<b>Gm</b>\nE|---3---|\nB|-3---3-|\n\n<b>Dm</b>\nNaquela mesa ele sentava\n<b>A7</b>\nE me dizia sempre</pre>';
    expect(secoesDaCifra(cifra).map(s => [s.label, s.acordes.join(' ')])).toEqual([['Primeira Parte', 'Dm A7']]);
  });
});

