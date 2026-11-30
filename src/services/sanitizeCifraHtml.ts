import DOMPurify from 'dompurify';

/**
 * Limpa o HTML de cifra antes de ele entrar na página por `dangerouslySetInnerHTML`.
 *
 * O `content_html` é conteúdo que o site não controla. O formato canônico que a API grava é estreito (`<pre>`, acordes em `<b>`, tablatura em `<span class="tablatura">`),
 * mas linhas antigas do banco, o cache do IndexedDB e uma fonte que mude de marcação podem
 * trazer qualquer coisa. Até aqui a única barreira era a CSP: ela bloqueia `<script>` e
 * `onerror=`, mas não um `<a href>` para phishing, um `<form>`, um `<iframe>` ou um
 * `<img>` rastreador. Esta lista fecha isso na origem.
 *
 * O que passa: só tags de texto e layout, e só `class` e `data-*` — que é tudo o que
 * `reflowCifraHtml` e a página de impressão produzem e consultam (`data-timing-line`,
 * `data-timing-chord`, `data-linha`...). Sem `style`, sem `href`, sem `src`.
 */
const ALLOWED_TAGS = [
  'b', 'strong', 'i', 'em', 'u', 's', 'small', 'sub', 'sup', 'mark',
  'span', 'div', 'p', 'pre', 'br', 'hr',
];

export function sanitizeCifraHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ['class'],
    ALLOW_DATA_ATTR: true,
    // Conteúdo de tag removida (ex.: o texto de um <a>) é mantido como texto puro.
    KEEP_CONTENT: true,
  });
}
