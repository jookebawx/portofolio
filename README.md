# Samuel Sanjaya — academic portfolio

A static React and Vite portfolio for blockchain research, publications, research software, and a downloadable CV.

## Development

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run check
npm run lint
npm test
npm run format:check
npm run build
```

The production output is written to `dist/` and can be hosted by any static web server. `npm run preview` serves that output locally.

## Content maintenance

- All public text lives in `src/content/site.ts`. Every user-visible string is a `Localized` value (`{ en, ja }`, see `src/content/i18n.ts`), so a missing translation is a type error. Use `same("text")` for text that is identical in both languages.
- Publication status wording and peer-review truth live once, in `STATUS`. Add a publication by adding an entry to `publications` with a status.
- Language switch: `src/i18n/LanguageProvider.tsx` owns the language, stores it in `localStorage` key `lang`, falls back to the browser language, and sets `<html lang>`. Components read text with `useT()`.
- Demo: `src/demo/hashes.ts` is a port of the four Python ImageHash functions the research code uses, with the Gate rule. `hashes.test.ts` checks it bit for bit against reference values from the Python library. `inspect` in the same file returns the intermediate steps (grayscale grids, HSV classes, sHash segments) that the "What the hash sees" panel (`src/demo/SeesPanel.tsx`) draws, and `src/demo/pixelDiff.ts` is its pixel difference map. `src/demo/HashDemo.tsx` is the UI. Images are processed in the browser and never uploaded.
- Design rules (colours, type, grid, components) are in `DESIGN.md` and are binding. Inter Tight is self-hosted through `@fontsource-variable/inter-tight`.
- Research claim provenance and publication status live in `RESEARCH_SOURCES.md`, which is kept locally and not committed (it names private source files). Update a row whenever a statement changes.
- The CV at `public/cv/Samuel_Sanjaya_CV.pdf` is the public build of the LaTeX CV, compiled with `\def\PublicCV{}` so the phone number is left out.
- No analytics, remote fonts, browser telemetry, or runtime data collection are included. No paper PDF is hosted.
- `npm run test:browser` checks the built page in a system Chromium browser, including the Japanese switch.
