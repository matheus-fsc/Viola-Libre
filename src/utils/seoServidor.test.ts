import { describe, expect, it } from 'vitest';
import { seoDoCaminho } from './seoServidor';

describe('seoDoCaminho', () => {
  it('dá a cada página título e canônica próprios', () => {
    expect(seoDoCaminho('/')).toBeNull(); // o index.html já é o da home
    expect(seoDoCaminho('/chords')?.title).toContain('Dicionário de Acordes');
    expect(seoDoCaminho('/cifras')?.path).toBe('/cifras');
    expect(seoDoCaminho('/cifras/almir-sater')).toMatchObject({
      title: 'Cifras de Almir Sater', path: '/cifras/almir-sater',
    });
    const cifra = seoDoCaminho('/cifras/almir-sater/tocando-em-frente');
    expect(cifra?.title).toContain('Tocando Em Frente');
    expect(cifra?.title).toContain('Almir Sater');
    expect(cifra?.path).toBe('/cifras/almir-sater/tocando-em-frente');
    expect(cifra?.noindex).toBeFalsy();
  });

  it('a barra no fim não cria outra canônica', () => {
    expect(seoDoCaminho('/cifras/almir-sater/')?.path).toBe('/cifras/almir-sater');
  });

  it('mantém fora do índice o que o cliente também mantém', () => {
    for (const p of ['/minhascifras', '/preferencias', '/cifras/mashup', '/cifras/mashup/todos',
      '/cifras/gerar/progresso', '/cifras/a/b/print', '/cifras/a/b/grafo', '/cifras/a/b/timing']) {
      expect(seoDoCaminho(p)?.noindex, p).toBe(true);
    }
    expect(seoDoCaminho('/cifras/gerar')?.noindex).toBeFalsy();
  });

  it('não inventa título para endereço estranho', () => {
    for (const p of ['/nada', '/constructor', '/cifras/%E0%A4%A', '/cifras/a/%3Cscript%3E', '/cifras/a//b']) {
      expect(seoDoCaminho(p), p).toBeNull();
    }
  });
});

describe('títulos sem travessão', () => {
  it('nenhuma página injeta travessão no título ou na descrição', () => {
    for (const p of ['/cifras/almir-sater/tocando-em-frente', '/cifras/almir-sater', '/cifras/a/b/print',
      '/chords', '/treinos', '/afinador', '/ouvido', '/cifras', '/cifras/gerar', '/cifras/mashup']) {
      const seo = seoDoCaminho(p);
      expect(seo?.title, p).not.toMatch(/[—–]/);
      expect(seo?.description, p).not.toMatch(/[—–]/);
    }
  });
});

describe('versões no índice', () => {
  it('ficam a principal, as de viola e a simplificada', () => {
    for (const p of ['/cifras/tom-jobim/chega-de-saudade', '/cifras/almir-sater/a-saudade-cifrasdeviola',
      '/cifras/tom-jobim/chega-de-saudade/simplificada.html', '/cifras/t/amargurado/viola.html',
      '/cifras/t/azulao/viola-caipira.html', '/cifras/t/rolinha/viola-em-re.html']) {
      expect(seoDoCaminho(p)?.noindex, p).toBeFalsy();
    }
  });

  it('as outras versões saem do índice', () => {
    for (const p of ['/cifras/tom-jobim/chega-de-saudade/ggtwph.html', '/cifras/d/transe/indefinida-1.html',
      '/cifras/d/lilas/ao-vivo.html', '/cifras/d/samurai/simplificada-2.html', '/cifras/t/x/versao-2.html',
      '/cifras/t/garota/ukulele.html', '/cifras/t/a/completa.html']) {
      expect(seoDoCaminho(p)?.noindex, p).toBe(true);
    }
  });
});
