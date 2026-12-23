<p align="center">
  <img src="./public/android-chrome-192x192.png" alt="" width="128">
</p>

<h1 align="center">Viola Libre</h1>

<p align="center">
  <strong>The Open, Mathematical Chord Book</strong> for viola caipira, guitar,
  cavaquinho and other string instruments.
</p>

<p align="center">
  <a href="https://violalibre.com.br"><strong>violalibre.com.br</strong></a>
  ·
  <a href="./README.en.md">English</a>
  ·
  <a href="./README.md">Português</a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg"></a>
</p>

Viola Libre **computes** chord positions from intervals instead of looking them up in a fixed table.
You can switch tunings (Cebolão Ré, Cebolão Mi, Rio Abaixo…) or change the note of a single string
and see everything recalculated right away.

It is a free, community, non-profit project: no ads and no charges.

## Screens

Desktop and mobile each have their own look: a classic desktop and the Cordel (woodcut) theme.

| | Desktop | Mobile |
| --- | --- | --- |
| **Chord chart** | <img src="./.github/prints/cifra-desktop.webp" alt="Chord chart, desktop" width="560"> | <img src="./.github/prints/cifra-celular.webp" alt="Chord chart, mobile" width="190"> |
| **Practice mode** | <img src="./.github/prints/treino-desktop.webp" alt="Practice mode, desktop" width="560"> | <img src="./.github/prints/treino-celular.webp" alt="Practice mode, mobile" width="190"> |
| **Artist** | <img src="./.github/prints/artista-desktop.webp" alt="Artist, desktop" width="560"> | <img src="./.github/prints/artista-celular.webp" alt="Artist, mobile" width="190"> |

## What you can do

- **Chord charts:** browse by artist, song, genre or ranking, transpose, and see the chords on your
  instrument. Tabs are converted to your tuning too.
- **Practice mode:** play along with the song, seeing the current and next chord, with adjustable speed
  and section loops.
- **Artist wiki:** biography, photo, origin, genres and links, with source and license. Data comes from
  Wikipedia, Wikidata, Wikimedia Commons and MusicBrainz.
- **Chord dictionary:** inversions, slash chords, and shapes ranked by how easy they are to play.
- **Tuner:** by microphone, with audio processed on your device, or by ear.
- **Favorites:** save songs and chord voicings.
- **Taking part:** vote for the best timing, rate mashups and report mistakes in a chart.

### Under construction

These are usable but still changing a lot. If something goes wrong, [open an issue](https://github.com/matheus-fsc/Viola-Libre/issues).

| Feature | What it does | Status |
| --- | --- | --- |
| **[Chart from a video](https://violalibre.com.br/cifras/gerar)** | Pick a YouTube recording and get chords, beat, lyrics and melody timed to the video. | Site in beta, pipeline in pre-alpha |
| **Synced scrolling** | The chart scrolls along with the recording, with section loops and a timing editor. | Alpha |
| **[Mashups](https://violalibre.com.br/cifras/mashup)** | Compares the harmony of two songs and shows where one fits inside the other. | In development |
| **Practice and theory** | Scales, viola duets and intervals on the fretboard. | Work in progress |
| **Playing by ear** | Melody sequencer and key detector. | Work in progress |
| **My Charts** | Editor for writing your own charts. | Work in progress |

**How a chart is generated:** open models separate the audio tracks and detect the beat, chords,
lyrics and melody. The result is a machine-made draft: it does better on simple harmony, so check it
by ear.

## Running locally

You need **Node.js** 20.19+, 22.13+ or 24+.

```bash
git clone https://github.com/matheus-fsc/Viola-Libre.git
cd Viola-Libre
npm install
cp .env.example .env   # fill in the variables below
npm run dev            # http://localhost:5173
```

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the API. |
| `VITE_VIOLA_PUBLIC_KEY` | Public key for simple write routes (views, favorites). It ships in the bundle: never put a secret here. |

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type check and production build |
| `npm run test` | Tests (Vitest) |
| `npm run lint` | ESLint |

## Under the hood

React 19, TypeScript, Vite, Tailwind CSS 4, Zustand and Zod.

```
src/
├── engine/      # Pure music engine, no React: chords, tunings, key, mashup, scrolling
├── pages/       # Screens
├── components/  # Reusable interface
├── services/    # API and data
├── stores/      # Global state
└── i18n/        # Portuguese and English text
```

This repository is the **website**. The API and the pipelines, including the one that generates
charts, live in separate repositories.

> [!NOTE]
> **The API and the pipelines will be open source soon.** Before publishing them, I am documenting,
> organizing and reviewing the security of the project.

The module map, translation, GNU LibreJS compliance, SEO and accessibility are covered in
[ARQUITETURA.en.md](./ARQUITETURA.en.md).

## Contributing

Chord corrections, translations, bug reports and new features are welcome.

1. Fork the repository and branch off `main`.
2. Music logic goes in `src/engine/`, with a test. Interface text goes in `src/i18n/`.
3. Follow the look of the neighboring components.
4. Check everything before opening the PR:
   ```bash
   npm run lint && npm run test && npm run build && npm run librejs:verify && npm run sitemap:verify
   ```

Details are in [CONTRIBUTING.md](./CONTRIBUTING.md) (in Portuguese). For vulnerabilities, see
[SECURITY.md](./SECURITY.md).

## License and content

The code is under the **[AGPL-3.0](./LICENSE)**: modified versions, including those hosted as a web
service, must keep their source open. Copyright (C) 2026 Matheus Coelho.

Lyrics and charts may belong to third parties, and Viola Libre claims no ownership over them. Rights
holders can request removal through the email in the [Terms of Use](https://violalibre.com.br/termos).
