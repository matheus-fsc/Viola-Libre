import { describe, expect, it } from 'vitest';
import { afinacaoDaTablatura, ehCifraDeViola, instrumentoDaCifra } from './instrumentoDaCifra';

const tab = (linhas: string[]) =>
  `<pre>Intro\n<span class="tablatura"><span class="cnt">${linhas.join('\n')}</span></span>\n\nC  G\nletra</pre>`;

const CEBOLAO_MI = tab([' E|-----|', ' B|---5-|', 'G#|-5-6-|', ' E|-4-5-|', ' B|-5-7-|']);
const CEBOLAO_RE = tab([' D|-----|', ' A|---5-|', 'F#|-5-6-|', ' D|-4-5-|', ' A|-5-7-|']);

describe('instrumentoDaCifra', () => {
  it('reconhece a versão do Cifras de Viola pelo nome ou pelo slug', () => {
    expect(ehCifraDeViola('Viola', 'a-coroa')).toBe(true);
    expect(ehCifraDeViola(null, 'a-coroa-e-meu-chapeu-cifrasdeviola')).toBe(true);
    expect(ehCifraDeViola('Principal', 'tocando-em-frente')).toBe(false);
  });

  it('acha a afinação pelas notas das cordas, em qualquer ordem', () => {
    expect(afinacaoDaTablatura(CEBOLAO_MI)).toBe('cebolao-mi');
    expect(afinacaoDaTablatura(CEBOLAO_RE)).toBe('cebolao-re');
    expect(afinacaoDaTablatura(tab([' B|---|', ' E|---|', 'G#|---|', ' E|---|', ' B|---|']))).toBe('cebolao-mi');
    expect(afinacaoDaTablatura(tab([' E|---|', ' B|---|', 'G#|---|', ' E|---|', ' A|---|']))).toBe('boiadeira');
  });

  it('cifra de viola sem tablatura reconhecível abre na afinação padrão da viola', () => {
    expect(instrumentoDaCifra({ version_name: 'Viola', content_html: '<pre>C G</pre>' }, 'x-cifrasdeviola'))
      .toEqual({ instId: 'viola', tuningId: 'cebolao-re' });
    expect(instrumentoDaCifra({ version_name: 'Viola', content_html: CEBOLAO_MI }, 'x'))
      .toEqual({ instId: 'viola', tuningId: 'cebolao-mi' });
  });

  it('cifra comum segue a preferência da pessoa', () => {
    expect(instrumentoDaCifra({ version_name: 'Principal', content_html: CEBOLAO_MI }, 'tocando-em-frente')).toBeNull();
  });
});
