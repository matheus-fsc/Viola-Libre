# Arquitetura e decisões técnicas

[Português](./ARQUITETURA.md) · [English](./ARQUITETURA.en.md)

Detalhes para quem vai mexer no código. Para conhecer e rodar o projeto, comece pelo
[README](./README.md).

## Arquitetura

O código separa **motor musical** (lógica pura, sem UI) de **apresentação** (componentes React).
O `App.tsx` é uma "janela" única que troca de conteúdo por aba, com base na rota atual.

```
src/
├── engine/       # Motor musical PURO (sem React): acordes, intervalos, afinações, áudio
├── i18n/         # Idioma da interface: dicionários, chaves tipadas, store de idioma
│   └── locales/  #   pt-BR.ts (fonte da verdade) e en.ts
├── components/   # UI reutilizável (braço, diagramas, seletores, editor de timing…)
│   ├── timing/   #   Editor de timing: timeline, trilhas, modo assistido, wizards
│   └── MelodySequenceEditor/  # Piano roll e sequenciador de melodia
├── pages/        # Páginas por rota (cifras, minhasCifras, preferencias, termos)
├── services/     # Cliente da API e utilitários de dados
├── stores/       # Estado global (Zustand): player, timing, wizards, texto da cifra
├── hooks/        # Hooks (filtro artista/música, auto-scroll, isMobile…)
├── utils/        # Auxiliares (preferências, classificação de linhas)
├── App.tsx       # Shell da aplicação (janela + navegação por abas)
└── main.tsx      # Ponto de entrada
```

### Mapa de módulos (funcionalidade → onde mora)

| Funcionalidade            | Arquivos principais |
| ------------------------- | ------------------- |
| Motor de acordes/afinação | `src/engine/chordCalculator.ts`, `intervals.ts`, `tunings.ts`, `types.ts` |
| Áudio                     | `src/engine/AudioEngine.ts` (registro de vozes: oscilador, corda, soundfont) |
| Dicionário de Acordes     | `src/components/ChordFinder.tsx`, `FretboardDiagram.tsx`, `InteractiveFretboard.tsx` |
| Explore Cifras            | `src/pages/cifras/*` (`ArtistList`, `SongList`, `CifraViewer`, `CifrasApp`) |
| Editor de Timing          | `src/components/TimingEditor.tsx`, `src/components/timing/*`, `src/stores/useTiming*` |
| Cifra ↔ áudio (grid)      | `src/components/timing/CifraGridEditor.tsx`, `src/services/cifraUtils.ts` |
| Tirando de Ouvido         | `src/components/EarTranscription.tsx`, `src/components/MelodySequenceEditor/*` |
| Treinos e Teoria          | `src/components/ScaleTrainer.tsx`, `ViolaDuets.tsx`, `TheoryGuide.tsx`, `InteractivePiano.tsx` |
| Transposição de tablatura | `src/engine/tabTransposer.ts`, `src/components/TabTransposerBlock.tsx` |
| Idioma da interface       | `src/i18n/*`, `src/components/SeletorDeIdioma.tsx` |
| Preferências              | `src/pages/preferencias/Preferencias.tsx` (junta os seletores que já existiam) |
| API / dados               | `src/services/api.ts`, `authApi.ts`, `timingApi.ts` |
| Gerar cifra de um vídeo   | `src/pages/cifras/Gerar*.tsx`, `src/services/gerar.ts` (só o pedido e o resultado; o processamento é externo) |
| Mashups                   | `src/engine/mashup*.ts`, `src/pages/cifras/Mashup*.tsx`, `src/pages/cifras/mashup/*` |
| Rolagem automática        | `src/hooks/useAutoScroll.ts`, `src/engine/scroll*.ts`, `lineScroll.ts`, `timingPlayback.ts` |
| Conferência de versos     | `src/engine/conferencia.ts`, `src/hooks/use*Conferencia.ts`, `src/services/conferenciaLocal.ts`, `src/pages/cifras/ConferenciaDeVersos.tsx` |
| Afinador                  | `src/pages/afinador/*`, `src/engine/pitchDetect.ts`, `alvosDoAfinador.ts` |

### Abstrações centrais (comece por aqui)

São os nós mais conectados do código — entendê-los abre o resto:

- **`Tuning`** (`src/engine/types.ts`) — a afinação (notas das cordas). Tudo no motor gira em torno dela.
- **`chordCalculator.ts`** — gera os *voicings* (posições) de um acorde para uma afinação.
- **`noteNameToPitchClass()` / `midiToNoteName()`** (`src/engine/`) — conversões nota ↔ número, base de quase tudo.
- **`App()`** (`src/App.tsx`) — o shell; entenda como as abas e rotas são resolvidas.
- **`CifraViewer()`** (`src/pages/cifras/CifraViewer.tsx`) — o hub de renderização de cifra (o componente mais conectado do projeto).
- **`TimingEditor()`** + **`PlayerState`** — o editor de sincronização e seu estado de reprodução.

## Idioma da interface (i18n)

A interface fala **português (pt-BR)** e **inglês**. O acervo NÃO é traduzido: título de
música, nome de artista, letra e cifra pertencem à fonte, e traduzi-los seria inventar um
dado que não existe. O que muda é a moldura em volta do conteúdo.

### Como funciona

- `src/i18n/locales/pt-BR.ts` é a **fonte da verdade**. O tipo `Dicionario` nasce dele, e é
  contra ele que o `en.ts` é conferido: chave faltando ou escrita errado reprova o
  `tsc -b`. Não existe fallback silencioso, então não dá para publicar uma tela meio
  traduzida sem perceber.
- `src/i18n/index.ts` traz a store de idioma e o `t()`. Dentro de componente use `useT()`,
  que re-renderiza na troca; fora dele (helpers, metadados) o `t` avulso lê o idioma atual
  sem se inscrever.
- `useIdioma()` devolve o idioma ativo. A escolha fica no `localStorage`, e só a primeira
  visita cai na detecção pelo `navigator.language`.
- O seletor é o `src/components/SeletorDeIdioma.tsx`, montado dentro do diálogo "Sobre",
  que é a única porta que existe nas duas larguras de tela.
- Trocar o idioma atualiza também o `<html lang>` e a meta `og:locale`.

Não há biblioteca de i18n, de propósito. Toda dependência que chega ao navegador precisa de
rótulo de licença para o GNU LibreJS (ver a seção abaixo), e o que este site usa de i18n é
procurar um texto numa tabela e trocar `{variavel}`. O tipo `Chave` já dá o que a biblioteca
traria de verdade aqui: erro de compilação quando a chave não existe.

### Acrescentando um texto

1. Crie a chave em `src/i18n/locales/pt-BR.ts`, no namespace da tela.
2. Rode `npx tsc -b`. Ele reprova, nomeando a chave que falta no `en.ts`.
3. Escreva o inglês e use com `t('namespace.chave')`.

### Regras de escrita

- **Sem travessão.** Texto de interface é lido em tela estreita e por leitor de tela, onde
  o travessão vira pausa longa sem função. Use vírgula, dois-pontos ou ponto final. Ao
  traduzir um texto antigo, tire o travessão do lado português também, na mesma mudança.
- **Interpole, não concatene.** `t('chave', { quantidade: n })` com `{quantidade}` dentro do
  texto, nunca `t('a') + n + t('b')`: a ordem das palavras muda de um idioma para o outro.
- **A chave nomeia o lugar, não o texto.** `filtros.casaMinima`, não `casaInicialMinima`.

### Cobertura

Toda a interface passa pelo dicionário: abas e janela, área de trabalho, explorador de
cifras, visualizador de cifra, dicionário de acordes, treinos e teoria, tirando de ouvido,
editor de timing, favoritos, folha de impressão, preferências e os três documentos
(termos, privacidade, agradecimentos).

O que fica de fora, de propósito:

- **A letra e o corpo da cifra.** Pertencem à fonte, não a quem lê.
- **Nome próprio.** Artista, música, empresa, projeto, e as afinações da viola
  («Cebolão», «Rio Abaixo»).
- **Dado musical.** Nome de nota, grau, sigla de acorde e a tabela da escala de Dó no
  Cebolão: valem igual em qualquer idioma.
- **Identificador que o motor devolve.** `'Fácil' | 'Média' | 'Difícil'` é tipo, e a suíte
  de regressão compara com ele; a tradução acontece na fronteira, em `src/i18n/musica.ts`.

### O motor não escreve frase

`src/engine/detectKey.ts` analisa a cifra e tem coisas a dizer sobre ela («ii de um ii-V
para vi», «cadência V→I tocada»). Ele devolve isso como **descritor**, não como texto: um
`id` que diz o que aconteceu, mais os valores que entram na frase. Quem escreve a frase é
`src/i18n/musica.ts`, no idioma da tela.

O ganho não é só a tradução. O teste que afirma `detalhe.id === 'subV'` está afirmando o
comportamento musical; o que afirmava a frase inteira quebrava quando alguém trocava uma
vírgula, e passava despercebido quando a regra mudava e a frase por acaso continuava a
mesma. Os nomes dos modos («jônio», «mixolídio») continuam em português dentro do motor
porque ali eles são identificadores, e `musica.ts` os mapeia para Ionian e Mixolydian na
hora de desenhar.

Os documentos jurídicos traduzidos trazem, só na versão em inglês, a nota de que o texto em
português prevalece em caso de divergência.

Para conferir que nada escapou, `scripts/` não tem varredor próprio: o teste
`src/i18n/i18n.test.ts` cobre paridade de chaves, variáveis de interpolação, ausência de
travessão e tradução esquecida (texto idêntico nos dois idiomas, com uma lista de exceções
que diz por que cada uma está lá).

## Software livre de ponta a ponta (GNU LibreJS)

Não basta o repositório ser livre: o JavaScript que chega ao navegador de quem usa o site
também precisa ser — e precisa *provar* que é, de um jeito que uma máquina entenda. É isso
que o [GNU LibreJS](https://www.gnu.org/software/librejs/) exige, e sem essa prova ele
bloqueia o bundle e o site fica em branco para quem usa a extensão.

O problema prático é que o Vite gera um nome com hash a cada build
(`assets/index-BvBM4xs7.js`), então nenhuma declaração escrita à mão sobrevive ao próximo
deploy. Por isso os rótulos são **gerados**, não mantidos:

- `scripts/librejs-labels.mjs` roda no fim do `npm run build`. Ele carimba o par
  `@license` / `@license-end` dentro de cada `.js` emitido, empacota com `git archive` o
  fonte correspondente ao commit que gerou aquele bundle e escreve `dist/jslicense.html`
  com a tabela de [Web Labels](https://www.gnu.org/licenses/javascript-labels.html).
- `index.html` traz o `<a href="/jslicense.html" rel="jslicense">` **fora de `#root`**. Tem
  que ser no HTML servido: o LibreJS decide se libera o bundle antes de o React montar, e
  um link renderizado pelo rodapé chegaria tarde demais.
- `scripts/librejs-verify.mjs` (`npm run librejs:verify`) refaz a conferência e falha o CI
  se aparecer um chunk sem rótulo, um `<script>` inline sem licença ou uma biblioteca de CDN.

Duas decisões de produto vêm junto:

- **YouTube.** A IFrame API do YouTube é software proprietário, então o script nunca é
  injetado por conta própria. O player aparece como um convite explícito, e a rolagem
  automática pergunta antes de medir a duração da música num player escondido. Recusar não
  quebra nada: a rolagem volta a deduzir o tempo pelo BPM. A resposta fica guardada e pode
  ser trocada na Política de Privacidade.
- **Sem medidor de audiência.** Nenhum script de estatísticas roda no navegador de quem
  visita. As métricas que o projeto usa são as do lado do servidor, que não dependem de
  JavaScript algum. O `script-src` em `public/_headers` é a lista completa do que pode
  executar aqui — acrescentar um host é decidir carregar código de terceiro, e a licença
  precisa ser conferida antes.

Para testar: `npm run build && npm run preview` e abra o preview com a extensão ligada.
O `npm run dev` **não** passa no LibreJS, e não deve mesmo — o servidor de desenvolvimento
serve os módulos sem bundle e ainda injeta o cliente de HMR e o React Refresh, que são
código gerado em tempo de execução. A conformidade vale para o que é publicado.

## Indexação e acessibilidade

O site é uma SPA: uma única `index.html` e todo o resto montado no cliente. Isso cria
dois problemas que não aparecem sozinhos, e ambos já morderam este projeto.

**Metadados por rota.** O `index.html` traz título, descrição e `<link rel="canonical">`
como fallback para quem não executa JavaScript. Se ficassem só nisso, toda rota se
declararia duplicata da home — foi exatamente o que aconteceu enquanto a canônica esteve
fixa. Quem resolve é o `useSeo` (`src/hooks/useSeo.ts`), que **atualiza** as tags já
existentes no `<head>` em vez de acrescentar novas, garantindo uma de cada. As seções
fixas ficam em `src/utils/seoRoutes.ts` (lá ficam os caminhos; o texto mora nos
dicionários, sob `seo.*`); as rotas de cifra montam o seu a partir da música carregada.

> Ao criar uma rota nova, chame `useSeo` nela. Sem isso ela herda os metadados da
> anterior, e o Google a trata como cópia.

**HTML inicial.** O `functions/_middleware.ts` põe no HTML servido o título, a descrição e a
canônica de cada rota, além do conteúdo da cifra e do artista. O `useSeo` cuida da navegação
depois que o site abre.

**Sitemap.** `public/sitemap.xml` é o **índice**, e `public/sitemap-N.xml` são os
pedaços (45 mil URLs cada). Tudo gerado por `npm run sitemap`, não escrito à mão — o
acervo tem 133.551 artistas e 1.021.268 cifras, e uma lista manual envelhece no dia
seguinte.

A fonte é o dump do acervo (`/api/export/musicas.ndjson.gz`): 19 MB comprimidos numa
requisição, a geração inteira em ~9 segundos. Antes a seleção vinha dos artistas em
destaque por **gênero**, e isso limitava o sitemap sem que parecesse: só 7,8% dos
artistas têm gênero, e as listas de destaque alcançam 6.358 — 4,76% do acervo. O teto de
6.000 URLs não era estratégia, era o tamanho do balde.

A seleção agora é por **rodízio**: a 1ª cifra de cada artista, depois a 2ª de cada, e
assim por diante, com os rankings na frente. Percorrer o dump na ordem gastaria a cota
nos primeiros milhares de artistas — um com 500 cifras levaria 500 vagas. Com o rodízio,
as 200 mil URLs dão uma cifra a **cada um dos 133.551 artistas**. As páginas de artista
entram com o que sobra: são índices, e o Google as acha pelos links de qualquer jeito.

O teto continua em variável de ambiente (`SITEMAP_MAX_URLS`), e continua sendo escolha:
despejar o milhão inteiro gastaria o
orçamento de rastreio em páginas que o Google não vai indexar.

O gerador **não** roda no `npm run build`, de propósito: o sitemap muda quando o acervo
muda, não quando o CSS muda. Se a API não responder, ele preserva os arquivos existentes
em vez de escrever um curto — e compara o que o dump trouxe com o que o
`/api/export/status` anuncia, porque um sitemap truncado tem aparência saudável e diz ao
Google que as URLs ausentes saíram do ar. Quem mantém os arquivos atualizados é o cron em
`.github/workflows/sitemap.yml`.

`npm run sitemap:verify` roda no CI e cruza o sitemap com o `robots.txt`. Essa checagem
existe por um bug que ficou vivo vários deploys: o `robots.txt` trazia `Disallow: /cifras`
e mantinha o acervo inteiro fora do Google. Anunciar uma URL no sitemap e proibir seu
rastreio é contradição, e agora ela reprova o build.

**Acessibilidade.** O tema Windows XP usa `select-none` e bordas em relevo, o que
historicamente levou a `focus:outline-none` espalhado por ~40 pontos sem nada no lugar.
A regra `:focus-visible` em `src/index.css` é o piso: ela usa `!important` de propósito,
porque a utility do Tailwind tem especificidade maior e venceria. Não a remova para
"limpar" o CSS — ela é a única coisa que dá indicador de foco a quem navega por teclado.
