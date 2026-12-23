<p align="center">
  <img src="./public/android-chrome-192x192.png" alt="" width="128">
</p>

<h1 align="center">Viola Libre</h1>

<p align="center">
  <strong>O Cifrário Aberto e Matemático</strong> para viola caipira, violão,
  cavaquinho e outros instrumentos de corda.
</p>

<p align="center">
  <a href="https://violalibre.com.br"><strong>violalibre.com.br</strong></a>
  ·
  <a href="./README.md">Português</a>
  ·
  <a href="./README.en.md">English</a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="Licença: AGPL-3.0" src="https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-blue.svg"></a>
</p>

O Viola Libre **calcula** as posições dos acordes a partir dos intervalos, em vez de consultar uma
tabela pronta. Por isso dá para trocar de afinação (Cebolão Ré, Cebolão Mi, Rio Abaixo…) ou mudar
a nota de uma corda e ver tudo recalculado na hora.

É um projeto comunitário, livre e sem fins lucrativos: sem anúncios e sem cobrança.

## Telas

O computador e o celular têm visuais próprios: uma área de trabalho clássica e o tema Cordel.

| | Computador | Celular |
| --- | --- | --- |
| **Cifra** | <img src="./.github/prints/cifra-desktop.webp" alt="Cifra, no computador" width="560"> | <img src="./.github/prints/cifra-celular.webp" alt="Cifra, no celular" width="190"> |
| **Modo treino** | <img src="./.github/prints/treino-desktop.webp" alt="Modo treino, no computador" width="560"> | <img src="./.github/prints/treino-celular.webp" alt="Modo treino, no celular" width="190"> |
| **Artista** | <img src="./.github/prints/artista-desktop.webp" alt="Artista, no computador" width="560"> | <img src="./.github/prints/artista-celular.webp" alt="Artista, no celular" width="190"> |

## O que dá para fazer

- **Cifras:** explore por artista, música, gênero ou ranking, transponha e veja os acordes no seu
  instrumento. As tablaturas também são convertidas para a sua afinação.
- **Modo treino:** toque junto com a música, vendo o acorde atual e o próximo, com velocidade ajustável
  e loop de trechos.
- **Wiki do artista:** biografia, foto, origem, gêneros e links, com fonte e licença. Os dados vêm da
  Wikipédia, do Wikidata, do Wikimedia Commons e do MusicBrainz.
- **Dicionário de acordes:** inversões, baixo em nota específica e formas ordenadas por facilidade.
- **Afinador:** pelo microfone, com o áudio processado no próprio aparelho, ou de ouvido.
- **Favoritos:** guarde músicas e digitações de acordes.
- **Participação:** vote no melhor timing, avalie mashups e avise quando uma cifra tiver erro.

### Em construção

Já dá para usar, mas ainda muda bastante. Se algo sair errado, [abra uma issue](https://github.com/matheus-fsc/Viola-Libre/issues).

| Recurso | O que faz | Estado |
| --- | --- | --- |
| **[Gerar cifra de um vídeo](https://violalibre.com.br/cifras/gerar)** | Você escolhe uma gravação no YouTube e recebe acordes, batida, letra e melodia no tempo do vídeo. | Site em beta, pipeline em pré-alpha |
| **Rolagem sincronizada** | A cifra rola junto com a gravação, com loop de trechos e editor de timing. | Alpha |
| **[Mashups](https://violalibre.com.br/cifras/mashup)** | Compara a harmonia de duas músicas e mostra onde uma cabe dentro da outra. | Em desenvolvimento |
| **Treinos e teoria** | Escalas, duetos de viola e intervalos no braço do instrumento. | Em obras |
| **Tirando de ouvido** | Sequenciador de melodia e detector de tonalidade. | Em obras |
| **Minhas Cifras** | Editor para criar as suas próprias cifras. | Em obras |

**Como a cifra é gerada:** modelos abertos separam as faixas do áudio e detectam a batida, os
acordes, a letra e a melodia. O resultado é um rascunho feito por máquina: acerta mais em harmonias
simples, então confira de ouvido.

## Rodando localmente

Você precisa do **Node.js** 20.19+, 22.13+ ou 24+.

```bash
git clone https://github.com/matheus-fsc/Viola-Libre.git
cd Viola-Libre
npm install
cp .env.example .env   # preencha as variáveis abaixo
npm run dev            # http://localhost:5173
```

| Variável | Descrição |
| --- | --- |
| `VITE_API_BASE_URL` | URL base da API. |
| `VITE_VIOLA_PUBLIC_KEY` | Chave pública das rotas de escrita simples (visualização, favorito). Vai no bundle: nunca coloque um segredo aqui. |

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos e build de produção |
| `npm run test` | Testes (Vitest) |
| `npm run lint` | ESLint |

## Por dentro

React 19, TypeScript, Vite, Tailwind CSS 4, Zustand e Zod.

```
src/
├── engine/      # Motor musical puro, sem React: acordes, afinações, tom, mashup, rolagem
├── pages/       # Telas
├── components/  # Interface reutilizável
├── services/    # API e dados
├── stores/      # Estado global
└── i18n/        # Textos em português e inglês
```

Este repositório é o **site**. A API e os pipelines, como o que gera cifras, ficam em repositórios
separados.

> [!NOTE]
> **A API e os pipelines serão open source em breve.** Antes de publicar, estou documentando,
> organizando e revisando a segurança do projeto.

O mapa de módulos, a tradução, a conformidade com o GNU LibreJS, o SEO e a acessibilidade estão em
[ARQUITETURA.md](./ARQUITETURA.md).

## Como contribuir

Correções de acordes, traduções, relatos de bug e recursos novos são bem-vindos.

1. Faça um fork e crie um branch a partir da `main`.
2. Lógica musical vai em `src/engine/`, com teste. Texto de interface vai em `src/i18n/`.
3. Siga o visual dos componentes vizinhos.
4. Confira tudo antes de abrir o PR:
   ```bash
   npm run lint && npm run test && npm run build && npm run librejs:verify && npm run sitemap:verify
   ```

Os detalhes estão no [CONTRIBUTING.md](./CONTRIBUTING.md). Para vulnerabilidades, veja o
[SECURITY.md](./SECURITY.md).

## Licença e conteúdo

O código está sob a **[AGPL-3.0](./LICENSE)**: versões modificadas, inclusive as hospedadas como
serviço web, precisam manter o código aberto. Copyright (C) 2026 Matheus Coelho.

Letras e cifras podem pertencer a terceiros, e o Viola Libre não reivindica propriedade sobre elas.
Titulares podem pedir a remoção pelo e-mail que está nos [Termos de Uso](https://violalibre.com.br/termos).
