// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { sanitizeCifraHtml } from './sanitizeCifraHtml';
import { reflowCifraHtml } from './cifraUtils';

/** Serializa pelo próprio DOM, para comparar marcação e não grafia (U+00A0 vs &nbsp;). */
function normalizado(html: string): string {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el.innerHTML;
}

describe('sanitizeCifraHtml', () => {
  it('mantém o formato canônico da API intacto', () => {
    const html = '<pre><b>Am7</b>  <b>G</b>\nLetra da música\n<span class="tablatura"><span class="cnt">E|---0---</span></span></pre>';
    expect(sanitizeCifraHtml(html)).toBe(html);
  });

  it('mantém as classes e data-* que o reflow gera', () => {
    const html = reflowCifraHtml('<b>C</b>     <b>G</b>\nOlha que coisa mais linda\n', 0);
    expect(sanitizeCifraHtml(html)).toBe(normalizado(html));
  });

  it('remove script, handlers e URLs perigosas', () => {
    const out = sanitizeCifraHtml(
      '<b onclick="x()">C</b><img src=x onerror="alert(1)"><script>alert(2)</script>'
      + '<a href="javascript:alert(3)">clique</a><iframe src="https://evil"></iframe>'
      + '<div style="position:fixed">ok</div><form action="https://evil"><input></form>',
    );
    expect(out).not.toMatch(/onclick|onerror|<img|<script|alert\(2\)|<a|javascript:|<iframe|style=|<form|<input/i);
    expect(out).toContain('<b>C</b>');
    expect(out).toContain('clique');
    expect(out).toContain('<div>ok</div>');
  });
});
