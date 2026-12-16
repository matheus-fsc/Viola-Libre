import { describe, expect, it } from 'vitest';
import { MAXIMO_DE_MUSICAS, conteudoDaCifra, conteudoDoArtista } from './conteudoServidor';
import { dadosDoCaminho } from './siteMeta';

const CAMINHO = '/cifras/tom-jose/minha-cancao';
const cifra = {
  title: 'Minha Canção', artist_name: 'Tom José', artist_genre: 'Sertanejo', version_name: 'Principal',
  content_html: '<pre><b>G</b>      <b>D7</b>\nverso que ninguém pode copiar\n<b>C</b>   <b>D7</b>   <b>G</b></pre>',
};

describe('conteudoDaCifra', () => {
  it('diz nome, artista, tom e acordes, com os acentos da API', () => {
    const pagina = conteudoDaCifra(CAMINHO, cifra)!;
    expect(pagina.html).toContain('<h1>Minha Canção, de Tom José</h1>');
    expect(pagina.html).toContain('Tom provável: G<');
    expect(pagina.html).toContain('Acordes: G, D7, C<');
    expect(pagina.html).toContain('href="https://violalibre.com.br/cifras/tom-jose"');
    expect(pagina.seo.title).toContain('Minha Canção');
    expect(pagina.seo.path).toBe(CAMINHO);
  });

  it('nunca entrega a letra', () => {
    expect(conteudoDaCifra(CAMINHO, cifra)!.html).not.toContain('ninguém');
  });

  it('escapa o que vem do acervo', () => {
    const { html } = conteudoDaCifra(CAMINHO, { ...cifra, title: '<script>alert(1)</script>', artist_name: '"><img src=x>' })!;
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
  });

  it('sem acordes ou sem artista ainda identifica a música', () => {
    const { html } = conteudoDaCifra(CAMINHO, { title: 'Só Título' })!;
    expect(html).toContain('Só Título, de Tom Jose');
    expect(html).not.toContain('Acordes:');
    expect(html).not.toContain('Tom provável');
  });

  it('resposta estranha não vira página', () => {
    for (const d of [null, 'x', {}, { title: '  ' }]) expect(conteudoDaCifra(CAMINHO, d)).toBeNull();
  });
});

describe('conteudoDoArtista', () => {
  it('lista cada música uma vez, com link', () => {
    const { html, seo } = conteudoDoArtista('/cifras/tom-jose', [
      { title: 'Uma', slug: 'uma' }, { title: 'uma', slug: 'uma/simplificada.html' }, { title: 'Outra', slug: 'outra' },
    ])!;
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain('2 músicas no acervo');
    expect(html).toContain('href="https://violalibre.com.br/cifras/tom-jose/outra"');
    expect(seo.description).toContain('2 cifras');
  });

  it('corta o acervo enorme e diz onde está o resto', () => {
    const muitas = Array.from({ length: MAXIMO_DE_MUSICAS + 5 }, (_, i) => ({ title: `M${i}`, slug: `m${i}` }));
    const { html } = conteudoDoArtista('/cifras/tom-jose', muitas)!;
    expect(html.match(/<li>/g)).toHaveLength(MAXIMO_DE_MUSICAS);
    expect(html).toContain('E mais 5.');
  });

  it('sem músicas não há página', () => {
    expect(conteudoDoArtista('/cifras/tom-jose', [])).toBeNull();
  });
});

describe('dadosDoCaminho', () => {
  it('aponta para o JSON da cifra e do artista, e só deles', () => {
    expect(dadosDoCaminho('/cifras/a/b')).toBe('https://api.violalibre.com.br/api/cifra/a/b');
    expect(dadosDoCaminho('/cifras/a/b/simplificada.html')).toBe('https://api.violalibre.com.br/api/cifra/a/b/simplificada.html');
    expect(dadosDoCaminho('/cifras/a')).toBe('https://api.violalibre.com.br/api/artistas/a/musicas');
    for (const p of ['/', '/chords', '/cifras', '/cifras/gerar', '/cifras/gerar/x', '/cifras/mashup', '/cifras/a/b/print']) {
      expect(dadosDoCaminho(p), p).toBeNull();
    }
  });
});
