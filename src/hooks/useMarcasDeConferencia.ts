import { useLayoutEffect, type RefObject } from 'react';
import type { MarcaDeVerso } from '../engine/conferencia';
import { useT } from '../i18n';
import { useLatest } from './useLatest';

/**
 * Pinta as marcas nas linhas da cifra, que é HTML pronto e fora do React. `conteudo` muda quando
 * esse HTML é trocado. Cada marca é também um botão, para teclado e leitor de tela.
 */
export function useMarcasDeConferencia({ contentRef, marcas, rolando, conteudo, comTabs, onAbrir }: {
  contentRef: RefObject<HTMLElement | null>;
  marcas: ReadonlyMap<number, MarcaDeVerso> | null;
  rolando: boolean;
  conteudo: unknown;
  comTabs: boolean;
  onAbrir(linha: number): void;
}) {
  const t = useT();
  const rolandoRef = useLatest(rolando);
  const abrirRef = useLatest(onAbrir);
  useLayoutEffect(() => {
    const raiz = contentRef.current;
    if (!raiz || !marcas) return;
    const desfazer: (() => void)[] = [];
    for (const [linha, { tipo, vezes }] of marcas) {
      const row = raiz.querySelector<HTMLElement>(`[data-timing-line="${linha}"]:not(.cifra-line-blank)`);
      if (!row) continue;
      const classe = `cifra-verso-${tipo}`;
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'cifra-verso-marca';
      const rotulo = tipo === 'corrigir' ? t('cifra.confMarcaCorrigir')
        : vezes > 1 ? t('cifra.confMarcaDuvidaVezes', { n: vezes }) : t('cifra.confMarcaDuvida');
      botao.setAttribute('aria-label', rotulo);
      botao.title = rotulo;
      const aoClicar = (e: MouseEvent) => {
        if (!botao.contains(e.target as Node)) {
          // Rolando, o toque na letra é de quem segura a tela; acorde e seleção de texto têm outro uso.
          if (rolandoRef.current || (e.target as HTMLElement).closest('b') || window.getSelection()?.toString()) return;
        }
        abrirRef.current(linha);
      };
      row.classList.add(classe);
      row.append(botao);
      row.addEventListener('click', aoClicar);
      desfazer.push(() => {
        row.classList.remove(classe);
        row.removeEventListener('click', aoClicar);
        botao.remove();
      });
    }
    return () => desfazer.forEach(f => f());
  }, [contentRef, marcas, conteudo, comTabs, t, rolandoRef, abrirRef]);
}
