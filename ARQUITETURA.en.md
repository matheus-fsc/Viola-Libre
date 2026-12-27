# Architecture and technical decisions

[Português](./ARQUITETURA.md) · [English](./ARQUITETURA.en.md)

Details for people changing the code. To get to know and run the project, start with the
[README](./README.en.md).

## Architecture

The code separates the **music engine** (pure logic, no UI) from **presentation** (React
components). `App.tsx` is a single "window" that swaps its content per tab, based on the
current route.

```
src/
├── engine/       # PURE music engine (no React): chords, intervals, tunings, audio
├── i18n/         # Interface language: dictionaries, typed keys, language store
│   └── locales/  #   pt-BR.ts (source of truth) and en.ts
├── components/   # Reusable UI (neck, diagrams, selectors, timing editor…)
│   ├── timing/   #   Timing editor: timeline, tracks, assisted mode, wizards
│   └── MelodySequenceEditor/  # Piano roll and melody sequencer
├── pages/        # One folder per route (cifras, minhasCifras, preferencias, termos)
├── services/     # API client and data helpers
├── stores/       # Global state (Zustand): player, timing, wizards, chart text
├── hooks/        # Hooks (artist/song filter, auto-scroll, isMobile…)
├── utils/        # Helpers (preferences, line classification)
├── App.tsx       # Application shell (window + tab navigation)
└── main.tsx      # Entry point
```

### Module map (feature → where it lives)

| Feature                   | Main files |
| ------------------------- | ---------- |
| Chord and tuning engine   | `src/engine/chordCalculator.ts`, `intervals.ts`, `tunings.ts`, `types.ts` |
| Audio                     | `src/engine/AudioEngine.ts` (voice registry: oscillator, string, soundfont) |
| Chord Dictionary          | `src/components/ChordFinder.tsx`, `FretboardDiagram.tsx`, `InteractiveFretboard.tsx` |
| Explore Charts            | `src/pages/cifras/*` (`ArtistList`, `SongList`, `CifraViewer`, `CifrasApp`) |
| Timing Editor             | `src/components/TimingEditor.tsx`, `src/components/timing/*`, `src/stores/useTiming*` |
| Chart ↔ audio (grid)      | `src/components/timing/CifraGridEditor.tsx`, `src/services/cifraUtils.ts` |
| Playing by Ear            | `src/components/EarTranscription.tsx`, `src/components/MelodySequenceEditor/*` |
| Practice and Theory       | `src/components/ScaleTrainer.tsx`, `ViolaDuets.tsx`, `TheoryGuide.tsx`, `InteractivePiano.tsx` |
| Tab transposition         | `src/engine/tabTransposer.ts`, `src/components/TabTransposerBlock.tsx` |
| Interface language        | `src/i18n/*`, `src/components/SeletorDeIdioma.tsx` |
| Preferences               | `src/pages/preferencias/Preferencias.tsx` (gathers the selectors that already existed) |
| API / data                | `src/services/api.ts`, `authApi.ts`, `timingApi.ts` |
| Chart from a video        | `src/pages/cifras/Gerar*.tsx`, `src/services/gerar.ts` (request and result only; processing is external) |
| Mashups                   | `src/engine/mashup*.ts`, `src/pages/cifras/Mashup*.tsx`, `src/pages/cifras/mashup/*` |
| Auto-scroll               | `src/hooks/useAutoScroll.ts`, `src/engine/scroll*.ts`, `lineScroll.ts`, `timingPlayback.ts` |
| Line check (sync review)  | `src/engine/conferencia.ts`, `src/hooks/use*Conferencia.ts`, `src/services/conferenciaLocal.ts`, `src/pages/cifras/ConferenciaDeVersos.tsx` |
| Tuner                     | `src/pages/afinador/*`, `src/engine/pitchDetect.ts`, `alvosDoAfinador.ts` |

### Core abstractions (start here)

These are the most connected nodes in the codebase, and understanding them unlocks the rest:

- **`Tuning`** (`src/engine/types.ts`) — the tuning (the notes of the strings). Everything
  in the engine revolves around it.
- **`chordCalculator.ts`** — generates the voicings (shapes) of a chord for a given tuning.
- **`noteNameToPitchClass()` / `midiToNoteName()`** (`src/engine/`) — note ↔ number
  conversion, the basis of nearly everything.
- **`App()`** (`src/App.tsx`) — the shell; understand how tabs and routes are resolved.
- **`CifraViewer()`** (`src/pages/cifras/CifraViewer.tsx`) — the chart rendering hub (the
  most connected component in the project).
- **`TimingEditor()`** + **`PlayerState`** — the sync editor and its playback state.

## Interface language (i18n)

The interface speaks **Portuguese (pt-BR)** and **English**. The chord chart collection
itself is not translated: song titles, artist names, lyrics and chord names belong to the
source, and translating them would be inventing data that does not exist. What changes is
the frame around the content.

### How it works

- `src/i18n/locales/pt-BR.ts` is the **source of truth**. The `Dicionario` type is derived
  from it, so `en.ts` is checked against it: a missing or misspelled key fails `tsc -b`.
  There is no silent fallback, and therefore no way to ship a half-translated screen
  without noticing.
- `src/i18n/index.ts` holds the language store and the `t()` function. Inside a component
  use `useT()`, which re-renders on a language change; outside one (helpers, metadata), the
  standalone `t` reads the current language without subscribing.
- `useIdioma()` returns the active language. The choice is kept in `localStorage`, and only
  the first visit falls back to the browser's `navigator.language`.
- The selector lives in `src/components/SeletorDeIdioma.tsx`, rendered inside the About
  dialog, which is the one door that exists at every screen width.
- Switching the language also updates `<html lang>` and the `og:locale` meta tag.

No i18n library is used, on purpose. Every dependency that reaches the browser needs a
license label for GNU LibreJS (see below), and what this site needs from i18n is a table
lookup plus `{variable}` substitution. The typed `Chave` union already provides what a
library would really buy here: a compile error when a key does not exist.

### Adding a string

1. Add the key to `src/i18n/locales/pt-BR.ts`, in the namespace that matches the screen.
2. Run `npx tsc -b`. It will fail, naming the key missing from `en.ts`.
3. Add the English text and use it with `t('namespace.key')`.

### Writing rules

- **No em dashes.** Interface text is read on narrow screens and by screen readers, where
  an em dash becomes a long pause with no function. Use a comma, a colon or a full stop.
  When translating an existing Portuguese string, strip the em dash from the Portuguese
  side too, as part of the same change.
- **Interpolate, do not concatenate.** `t('key', { count: n })` with `{count}` inside the
  text, never `t('a') + n + t('b')`: word order differs between languages.
- **Keys describe the place, not the text.** `filtros.casaMinima`, not `casaInicialMinima`.

### Coverage

The whole interface goes through the dictionary: tabs and window chrome, the desktop home,
the chart explorer, the chart viewer, the chord dictionary, practice and theory, playing by
ear, the timing editor, favorites, the print sheet, preferences and the three documents
(terms, privacy, acknowledgements).

What stays out, on purpose:

- **The lyrics and the body of a chart.** They belong to the source, not to the reader.
- **Proper names.** Artists, songs, companies, projects, and the viola tunings
  ("Cebolão", "Rio Abaixo").
- **Musical data.** Note names, degrees, chord symbols and the C major scale table on
  Cebolão: they are the same in any language.
- **Identifiers the engine returns.** `'Fácil' | 'Média' | 'Difícil'` is a type, and the
  regression suite compares against it; translation happens at the boundary, in
  `src/i18n/musica.ts`.

### The engine does not write sentences

`src/engine/detectKey.ts` analyses a chart and has things to say about it ("ii of a ii-V to
vi", "V→I cadence played"). It returns those as a **descriptor**, not as text: an `id` for
what happened, plus the values that go into the sentence. The sentence is written by
`src/i18n/musica.ts`, in the language of the screen.

The gain is not only translation. A test asserting `detalhe.id === 'subV'` asserts the
musical behaviour; one asserting the whole sentence broke when somebody moved a comma, and
stayed silent when the rule changed and the sentence happened to stay the same. Mode names
("jônio", "mixolídio") stay in Portuguese inside the engine because there they are
identifiers, and `musica.ts` maps them to Ionian and Mixolydian at render time.

The translated legal documents carry, in the English version only, a note that the
Portuguese text prevails in case of any divergence.

To check that nothing slipped through, `src/i18n/i18n.test.ts` covers key parity,
interpolation variables, absence of em dashes, and forgotten translations (identical text
in both languages, with an exception list that says why each entry is there).

## Free software end to end (GNU LibreJS)

It is not enough for the repository to be free: the JavaScript that reaches the visitor's
browser has to be free as well, and it has to *prove* it in a way a machine can read. That
is what [GNU LibreJS](https://www.gnu.org/software/librejs/) requires, and without that
proof it blocks the bundle and the site goes blank for anyone using the extension.

The practical problem is that Vite emits a hashed filename on every build
(`assets/index-BvBM4xs7.js`), so no hand-written declaration survives the next deploy. That
is why the labels are **generated**, not maintained:

- `scripts/librejs-labels.mjs` runs at the end of `npm run build`. It stamps the
  `@license` / `@license-end` pair inside every emitted `.js`, packs the source matching the
  commit that produced that bundle with `git archive`, and writes `dist/jslicense.html` with
  the [Web Labels](https://www.gnu.org/licenses/javascript-labels.html) table.
- `index.html` carries `<a href="/jslicense.html" rel="jslicense">` **outside `#root`**. It
  has to be in the served HTML: LibreJS decides whether to release the bundle before React
  mounts, and a link rendered by the footer would arrive far too late.
- `scripts/librejs-verify.mjs` (`npm run librejs:verify`) redoes the check and fails CI if an
  unlabeled chunk, an inline `<script>` without a license, or a CDN library shows up.

Two product decisions follow from this:

- **YouTube.** The YouTube IFrame API is proprietary software, so the script is never
  injected on its own initiative. The player appears as an explicit invitation, and
  auto-scroll asks before measuring the song's duration in a hidden player. Declining breaks
  nothing: scrolling goes back to inferring time from the BPM. The answer is stored and can
  be changed from the Privacy Policy.
- **No analytics.** No statistics script runs in a visitor's browser. The metrics this
  project uses are server-side and do not depend on any JavaScript. The `script-src` in
  `public/_headers` is the complete list of what may execute here: adding a host means
  deciding to load third-party code, and its license has to be checked first.

To test: `npm run build && npm run preview`, then open the preview with the extension on.
`npm run dev` does **not** pass LibreJS, and it should not: the dev server serves unbundled
modules and injects the HMR client and React Refresh, which are code generated at runtime.
Compliance applies to what is published.

## Indexing and accessibility

The site is an SPA: one `index.html` and everything else mounted on the client. That creates
two problems that do not announce themselves, and both have already bitten this project.

**Per-route metadata.** `index.html` carries a title, a description and a
`<link rel="canonical">` as a fallback for anyone who does not run JavaScript. If that were
all, every route would declare itself a duplicate of the home page, which is exactly what
happened while the canonical was fixed. The fix is `useSeo` (`src/hooks/useSeo.ts`), which
**updates** the tags already in the `<head>` instead of appending new ones, guaranteeing one
of each. The fixed sections live in `src/utils/seoRoutes.ts` (paths there, text in the
dictionaries under `seo.*`); chart routes build theirs from the loaded song.

> When you add a route, call `useSeo` in it. Without that it inherits the previous route's
> metadata, and Google treats it as a copy.

**Initial HTML.** `functions/_middleware.ts` puts each route's title, description and canonical
into the served HTML, along with the chart and artist content. `useSeo` handles navigation once
the site is open.

**Sitemap.** `public/sitemap.xml` is the index and `public/sitemap-N.xml` are its parts, all
generated by `npm run sitemap` from the collection export. Selection is round-robin: one chart
per artist, then a second one, and so on, with the rankings first. The ceiling is set by
`SITEMAP_MAX_URLS`.

The generator does **not** run inside `npm run build`, on purpose: the sitemap changes when the
collection changes. If the API does not answer, the existing files are kept. The cron in
`.github/workflows/sitemap.yml` keeps them fresh.

`npm run sitemap:verify` runs in CI and cross-checks the sitemap against `robots.txt`. That
check exists because of a bug that survived several deploys: `robots.txt` carried
`Disallow: /cifras` and kept the entire collection out of Google. Announcing a URL in the
sitemap while forbidding its crawl is a contradiction, and now it fails the build.

**Accessibility.** The Windows XP theme uses `select-none` and beveled borders, which
historically led to `focus:outline-none` scattered across some 40 places with nothing put in
its stead. The `:focus-visible` rule in `src/index.css` is the floor: it uses `!important`
deliberately, because the Tailwind utility has higher specificity and would win. Do not
remove it to "clean up" the CSS. It is the only thing giving a focus indicator to anyone
navigating by keyboard.
