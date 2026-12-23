# Guia para Agentes Autônomos: Viola Libre

Este arquivo orienta agentes de IA que trabalham neste repositório.

## Por onde começar

- [`ARQUITETURA.md`](./ARQUITETURA.md): mapa de módulos (funcionalidade e onde ela mora),
  abstrações centrais, i18n, LibreJS, SEO e acessibilidade.
- [`CONTRIBUTING.md`](./CONTRIBUTING.md): testes, commits e estilo de código.

Use o mapa para achar o módulo certo e confirme sempre no código, que é a verdade.

## Regras de trabalho

1. **Motor sem UI.** Lógica musical em `src/engine/` (pura, testável); componentes React apenas consomem.
2. **Sem ciclos de import.** Mantenha assim.
3. **Padrão visual.** Tema Windows XP com Tailwind + hex diretos; siga os componentes vizinhos.
4. **Texto de interface vive no dicionário.** Nada de string fixa em componente: a chave vai
   para `src/i18n/locales/pt-BR.ts` (fonte da verdade) e a tradução para `en.ts`, que o
   `tsc -b` confere. No componente use `useT()`; fora dele, o `t` avulso de `src/i18n`.
   **Sem travessão** nos textos, e ao traduzir um texto antigo tire o travessão do lado
   português também. Detalhes na seção de i18n do `ARQUITETURA.md`.
5. **Antes de concluir:** `npm run lint && npm run test && npm run build` devem passar.
6. **Licença AGPL-3.0.** Todo código contribuído fica sob a AGPL-3.0 (veja `LICENSE`).
