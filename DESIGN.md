# Design guideline

The agreed visual direction for the portfolio: a dark Swiss grid. It was chosen from five candidates on 2026-12-02.

Reference mockup (private): <https://claude.ai/artifact/VznkPzyfJrpJz49jyKg1gk#artboard-A-Swiss-Dark>

## Principles

- One loud thing per screen. The published, peer-reviewed paper gets the orange block; nothing else does.
- Structure comes from the grid, type size and rules. No decoration: no fake window chrome, glows, background grids or boot animations.
- Dark only. Near-black ground, warm off-white text.
- Publication status is always stated in words, never by colour alone.

## Colour

| Token       | Value     | Use                                                         |
| ----------- | --------- | ----------------------------------------------------------- |
| `ground`    | `#0E0E0E` | Page background; text on the orange block                   |
| `off-white` | `#F3EEE6` | Primary text, headline, links, thick rules, outlined blocks |
| `body`      | `#D0D0CA` | Long-form paragraph text                                    |
| `muted`     | `#B4B4AE` | Secondary labels and metadata                               |
| `rule`      | `#5C5C57` | Hairline dividers                                           |
| `accent`    | `#FF5A1F` | The single accent: the published-paper block                |
| `accent-hi` | `#FF8A5C` | Link hover                                                  |

- Text on `accent` is always `ground`, never off-white.
- Do not introduce a second accent colour.

## Type

- Family: Inter Tight, self-hosted (the site ships no remote fonts). Fallback: Helvetica, Arial, sans-serif.
- Weights: 400 body, 500 navigation and links, 700 labels and names, 800 headlines.

| Role              | Size | Weight | Line height | Letter spacing |
| ----------------- | ---- | ------ | ----------- | -------------- |
| Headline          | 88px | 800    | 0.96        | -0.04em        |
| Block title       | 31px | 800    | 1.08        | -0.02em        |
| Secondary title   | 22px | 700    | 1.15        | -0.01em        |
| Lead paragraph    | 20px | 400    | 1.45        | 0              |
| Navigation, label | 17px | 500    | normal      | 0              |
| Metadata          | 15px | 400    | 1.4         | 0              |

- Sentence case everywhere. No all-caps and no monospace labels.
- Minimum text size is 15px.
- Scale the headline down with the viewport; it must never clip or overflow.

## Layout

- 12-column grid, 24px gutters, 56px side margins at desktop width.
- Main content spans 8 columns; the block column spans 4.
- The header sits above a 4px `off-white` rule. Footers and dividers use a 1px `rule` line.
- Square corners. No border radius, shadows or gradients.
- At phone width the columns stack and the side margin drops to 16px.

## Components

- **Published block:** solid `accent`, `ground` text, index number top left, status top right, title and venue at the bottom.
- **Working block:** `ground` fill with a 1px `off-white` outline and `off-white` text. Same anatomy, smaller title. On hover and focus it inverts to an `off-white` fill with `ground` text.
- **Header row:** the name as an 800-weight wordmark linking Home (katakana beside it in `muted` in Japanese), then the page navigation right-aligned, the current page marked with `aria-current`.
- **Home links row:** four 3-column cells, each a bold page name over one `muted` line, linking to Research, Demo, Publications and About.
- **Footer:** the contact links (email, GitHub, LinkedIn) on every page, then the privacy line.

## Motion

Motion makes the grid and the type feel deliberate. It is structural, happens once and never loops.

- Tokens (CSS custom properties): `--ease` `cubic-bezier(0.22, 1, 0.36, 1)`, `--dur-fast` 160ms, `--dur` 240ms, `--dur-slow` 600ms.
- Once only. Entrance animations run on load or the first time an element enters view (`useReveal` sets `data-revealed`, then stops observing). They never replay.
- Animate only `transform`, `opacity` and `clip-path`. The one exception is the colour swap on the working block's hover and focus, 160ms.
- Hidden start states exist only while `<html>` carries the `motion` class that `src/main.tsx` sets before rendering, and only on screen. Without JavaScript, in server-rendered markup and in print, everything is visible with no transform.
- Under `prefers-reduced-motion: reduce` there are no start states, no animation and no smooth scroll; the language switch changes instantly. Everything shows at once.
- What it covers: the headline rising word by word (English) or phrase by phrase (Japanese, split after 、), rules drawing left to right, the published block wiping in, section and figure reveals, nav underline, block hover and focus, a flash on changed demo distances, a fade when the Gate verdict flips, bit-difference cells, and a 200ms cross-fade on the language switch.
- Excluded: parallax, cursor effects, loading screens, scroll hijacking, looping or ambient motion, count-up numbers and any animation library.
- The accent stays on the published-paper block only. The bit-difference grids use off-white and `rule`.

## Kept from the current site

- Skip link, visible focus rings, 44px minimum touch targets and reduced-motion support.
- Honest status labels, backed by a local source ledger that is not committed.
- Print styles for the CV.

## Maintenance notes

- All public text lives in `src/content/site.ts`. Every user-visible string is a `Localized` value (`{ en, ja }`, see `src/content/i18n.ts`), so a missing translation is a type error. Use `same("text")` for text identical in both languages.
- Publication status wording and peer-review truth live once, in `STATUS`. Add a publication by adding an entry to `publications` with a status.
- `src/i18n/LanguageProvider.tsx` owns the language, stores it in `localStorage` key `lang`, falls back to the browser language, and sets `<html lang>`. Components read text with `useT()`.
- `src/demo/hashes.ts` holds the hash functions and the Gate rule; `inspect` returns the intermediate steps drawn by `src/demo/SeesPanel.tsx`. `src/demo/HashDemo.tsx` is the demo UI.
- `PRESETS` in `src/demo/manipulate.ts` holds the Gate demo's one-click examples as partial settings over `NEUTRAL`; the preset row, its `aria-pressed` state and the unit test all read that table. Add an example by adding a row.
- The resolver demo is `src/demo/ResolverDemo.tsx` over the pure `src/demo/resolver.ts` (SHA-256, an in-memory registry, seed records with placeholder addresses). Nothing leaves the browser and a reload resets the registry. The Demo page shows it before the Gate demo, each as an h2 section (`#resolver`, `#gate`).
- Inter Tight is self-hosted through `@fontsource-variable/inter-tight`.
- The CV is `public/cv/Samuel_Sanjaya_CV.pdf`.
- Pages are routes. `src/routes.json` owns the paths (`""` is Home); `src/routes.tsx` is the route table (id, path, localized nav label, localized `document.title`, page component) that the nav, the title, the active link and `scripts/copy-routes.mjs` all derive from. Page components live in `src/pages.tsx`.
- Routing is a small pushState router in `src/App.tsx`, with no library. Links are real `<a href>` with the base prefix; same-origin clicks to a known route are intercepted, and navigation scrolls to the top (or the `#anchor`) and focuses `<main>`. GitHub Pages has no rewrites, so `npm run build` copies `dist/index.html` into `dist/<path>/index.html` for every route and to `dist/404.html`.
- To add a page: add its path to `src/routes.json`, its label to `pages` in `src/content/site.ts`, a component in `src/pages.tsx` (first block is a `Section` with `level={1}`), and an entry in `src/routes.tsx`. Add it to `scripts/browser-check.mjs`'s `h1Of` map.
- Every page has one h1: the name on Home, the page title elsewhere. Contact lives in the footer, not in a section.
