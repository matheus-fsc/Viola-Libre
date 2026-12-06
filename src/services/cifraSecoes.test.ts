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
      { label: '', ordem: 0, acordes: ['C', 'G'] },
    ]);
  });
});
