# Contributing to Miralabs Icônes

📖 [README](./README.md) · [Français](./README.fr.md)

## 🧬 How a symbol is described

A symbol is a set of **layers** in `src/data.ts`; the twelve variants (6 weights × 2 shapes) and the two tones are derived from them.

| Layer | Outline | Fill | Hierarchical |
| --- | --- | --- | --- |
| `p` primary glyph | stroke | stroke, or cut out of `e` (`cut`), or kept on top (`keep`, halo) | primary |
| `e` envelope | stroke | filled | faded (42 %) |
| `c` lines to cut | stroke | cut out of `e` | follows `e` |
| `f` always filled | filled | filled | primary |
| `h` hole | cut out of `f` | cut out of `e` and `f` | — |
| `pf` filled glyph path | — | filled (`"="` = close `p`) | — |

Six weights are six stroke widths aligned with `font-weight` (200 → 700: 1 → 2.4).

Between the source and the engines sits an **IR** (`src/ir.ts`): one symbol × one shape = a list of operations `{ kind: fill|stroke, d, w: [k, c], cut }`. The web engine (`src/render.ts`) turns it into SVG with masks; the native engine (`native/mira_symbols.h`, C99) rasterises it into a coverage mask.

## ✏️ Adding or fixing a symbol

1. Add one entry to `src/data.ts`, **at the end of `DRAWINGS`** (font codepoints are assigned in order): SF-style name, tags (French synonyms, what people type in search), layers. Then add its round drawing, layers only, to `src/data.round.ts`: the types refuse a symbol that lacks one.
2. Drawing rules: 24 grid, optical margins ≈ 3, 1.5 stroke, arcs over free curves, points on the half grid (x.5) for a sharp render at 12 px. The shapes follow the next section; in a round drawing, a dot is a stroke of length 0.01 (it grows with the weight), and the helpers are `circle`, `rr` and `txt`. Eyes, letters and inner lines go in `c`. Three laws on the centre lines, measured by `bun run audit` in Regular: the free end of a line lands on the centre line of another one (0.08 at most), crosses it by 1.25 or more, or stays 2 units away from it; the largest disc that fits in a white closed in Thin or in Regular has its centre at 1.33 or more from every centre line, so that the white still shows in Bold, and no white of the fill is under 0.4 square unit; centre lines stay between 1.75 and 22.25. Two more read the edges of the ink, which the centre lines do not tell (a stem and a bar that end on one centre line are half a stroke apart): the end of an upright or of a bar is square, or its cut goes back by 0.64 × the thickness; the letters of a label have one head and one foot at every weight, and a label alone in its frame has its ink in the middle. A drawing that cannot hold one of the laws is named in `ACCEPTED` (`scripts/audit.ts`), with the kind of defect and the reason; the other laws still hold for it. `bun run audit --fix` moves the ends it safely can. After a batch of drawings, you can also run the checker of the first three laws, proved in Lean, on the strokes of the whole set: it says what it does not read, it is optional and needs Lean, see [`proofs/README.md`](./proofs/README.md).
3. Brand names go in tags only, never in a symbol name ([LICENSE-BRANDS](./LICENSE-BRANDS)).
4. Run `bun run build` (it includes `codegen`), check the symbol on the site (`bun run preview` in a checkout of the [`site`](https://github.com/miralabs-tech/miralabs-icones/tree/site) branch, outline × fill × 6 weights), then `bun test`. A changed drawing updates its geometry snapshot: `bun test test/geometry.test.ts -u`.
5. A new symbol or collection changes the counts in `test/api.test.ts` and `test/build.test.ts`; the badge of the READMEs reads its own from the last version on npm. Redraw the pictures of the READMEs with `bun scripts/preview.ts` once the site shows the new set, or before with the address given by `bun run preview`: `bun scripts/preview.ts http://localhost:4174/miralabs-icones/`.

The JS identifier of a symbol comes from its name (`square.and.arrow.up` → `squareAndArrowUp`); a reserved word gets a `_` prefix (`2g` → `_2g`, `return` → `_return`).

## 📐 Drawing with the shapes of Mira Sans

The drawings of `src/data.ts` take the shapes of the [Mira Sans](https://github.com/miralabs-tech/miralabs-font) typeface. The round drawings of `src/data.round.ts` have the same names, layers, grid and laws, with round ends, joins and corners.

1. **Ends and joins** are square (`sq`). A line ends on the centre line it meets. Where the filled shape paints it over the envelope (`cut: false`), it goes 0.07 past the edge, or a hairline shows between the two.
2. **A surface** (folder, sheet, window, box, door, bubble) has square corners and one true quarter arch, top right: `surface(x0, y0, x1, y1)`. The radius of its centre line is a third of the short side, rounded up to the half grid. A header line sits at the foot of the arch. Under 4 units wide, no arch. A sheet draws its fold inside the arch. A geometric sign keeps its four square corners (`stop`, the square of a button), as □ does in the typeface. The two sides of a trigger or a bumper follow the n and the u, which is the n turned half round: arch top right, or bottom left. A cloud keeps its round lobes and one square corner, bottom left: `cloud(base)`. What is worn on a face (goggles, a balaclava, a beard) stays symmetrical.
3. **Cut ends** go back by 0.64 × the thickness of the stroke: along (1, -0.64) on an upright or a slanted stroke, and along (0.64, -1), the same cut turned, on a bar. `out` takes the one that fits. Cut the tail of an arrow, never its head (a chevron is a head); the free top of an upright that stands on something (a pin, the i, the long hand of a clock); the foot of an upright that hangs or is enclosed (the bars of the bin, the !); the free end of the last line of a text; the short arm of a tick; the end of a handle. Parallel twins count as one cut. Leave square a stroke within 30° of the slope (every `/`) and a sign with no direction (plus, minus, xmark, rays).
4. **A curve** is not cut: it stops where its radius runs along the slope (147.4° or -32.6°), where a square end is the cut. Otherwise add a short straight end and cut that. `out` cuts an arc within 20° of its radius only.
5. **A dot** of punctuation is the shard of the i: `shard(x, y)`, upright sides, both ends on the slope. A disc stays a disc, `disc(x, y, r, k)`, when it is the object itself (sun, pupil, eye, wheel, the three dots of `ellipsis`, the bullets of a list). The dots of ! and ? come with the sign, from `signs.json`.
6. **A point** under 60° reaches far: keep it above 29° (mitre limit 4) and pull its vertex in, so that Bold stays inside the grid.
7. `out(path, "start" | "end" | "both")` outlines a stroke whose end is cut; it goes in `po` or `co`, the outlined twins of `p` and `c`. Write a half turn as two quarters. A number written `[a k]` in a path is a + k × the stroke width.
8. **Letters, figures and signs** (1 to 5, A B E G L R S T U X Y Z a, € # % ! ?) are the ones of the typeface, never drawn by eye. The generator of Mira Sans writes them in `src/signs.json`, a copy of [`icons/signs.json`](https://github.com/miralabs-tech/miralabs-font/blob/main/icons/signs.json): never edit it, copy it again when the typeface changes. Lengths are in squares of one stroke: when the stroke is one square wide, a letter is the one of the SemiBold. A capital is 5.5 squares high between its outer centre lines, and its ink ends half a stroke outside that box on the four sides. `word(text, x, y, high, gap, share)` writes a label with the middle of its ink at (x, y); two letters in a frame take 0.85 of the stroke, small figures 0.75. A letter that is missing is asked for in the generator. The ¶ is still written by hand in `paragraphsign`. The outlines of a sign turn clockwise and the ones of `out` the other way: where they overlap in one layer they cancel each other, so the bars of `dollarsign.circle` are written as outlines, clockwise.
9. **The filled shape says as much as the outline**: when filling the envelope would hide what tells a symbol from another (`record.circle`, `circle.lefthalf.filled`, `battery.50`, the pressed arm of a `dpad`), `h` cuts it back out.

## 🗂️ Layout

```
src/data.ts            the source: layers, tags, collections (hand-edited)
src/signs.json         the letters and signs of Mira Sans, copied from its generator: never edited here
src/data.round.ts      the round drawings of the same symbols: layers only, published as `/round`
src/ir.ts              render IR: symbolOps(sym, shape), the engines' contract
src/render.ts          web engine (~1 kB): symbolTree / symbolToString / symbolToElement
src/mira-symbol.ts     <mira-symbol> web component (light DOM, tree-shakable registry); .all.ts = whole set
src/types.ts           public type contracts (SymbolData, SymbolOptions, SymbolOp…)
src/names.ts           GENERATED by scripts/codegen.ts: SymbolName / SymbolCollection / SymbolWeight unions
scripts/build.ts       build runner: codegen, tsc (declarations) and bun build (JS) in parallel, then build-core
scripts/build-core.ts  pure generation: metadata/symbols/ir.json, esm/*, index.d.ts, sprites, font css, C header
scripts/miralabs-m.ts  the miralabs m as a one-glyph TTF, on the metrics of Mira Sans
scripts/font.ts        `--font` step (stroke → outline → woff2, optional dependencies)
scripts/audit.ts       measures the five laws of the drawings, and moves the line ends it can with --fix
proofs/                checker of the first three laws, proved in Lean; scripts/certify.ts writes the drawings for it (optional)
scripts/preview.ts     draws the pictures of the READMEs in docs/: the m of the site, the variants, the engines (StandarGraph)
test/                  bun test (geometry audit through resvg included); test/browser/ = same audit in Chromium, opt-in
native/                mira_symbols.h (C99, nanosvg) + generated data + CMake + demo
adapters/              React, Vue, Svelte, Angular wrappers
dist/                  written by `bun run build`, not in git: build after a clone and after each pull, the tests read it
```

## 🏗️ Build outputs (`bun run build`)

- `data.js`, `ir.js`, `render.js`, `mira-symbol.js`, `mira-symbol.all.js`: direct transpilation of `src/*.ts` (`bun build --no-bundle`), but `data.js`, bundled with `signs.json`; matching `.d.ts` from `tsc` (declarations only).
- `index.d.ts`: types only, plus one typed constant per symbol (`trash: SymbolData & { name: "trash" }`). It declares no value that `esm/index.js` does not export at runtime.
- `symbols.json`: the complete, neutral data (paths, layers, tags, collections), what a non-JS engine reads.
- `ir.json`: paint operations for every symbol × shape, one line per symbol.
- `metadata.json`: no paths; for search, Figma plugin, autocompletion.
- `esm/<name>.js` + `esm/index.js`: one module per symbol, native tree-shaking.
- `round/<name>.js` + `round/index.js`: the same for the round drawings, with the types of `index.d.ts`. Every other output holds the default drawings.
- `sprite/<weight>-<shape>.svg`: 12 `<symbol>` sprites for `<use>`.
- `font/codepoints.json` + `font/mira-symbols.css`; `--font` adds `.ttf`/`.woff2` (glyphs are strokes, the outline conversion is derived and lossy).
- `font/miralabs-m.ttf` + `font/miralabs-m.css`: the miralabs m as a letter, built by every `bun run build`.
- `--static`: `svg/<weight>/<shape>/<name>.svg`, 12 files per icon.
- `native/mira_symbols_data.h`: the IR as C arrays.

Git holds two generated files, `src/names.ts` (the types need it) and `native/mira_symbols_data.h` (the C engine works from a plain copy of `native/`). `npm pack` and `npm publish` build `dist/` first (`prepack`). The `svg/` tree and font binaries are not exported by the package; they ship as release artifacts. The one exception is `font/miralabs-m.ttf`.

The npm tarball is trimmed with negations in `files` of `package.json` (`"!dist/font/codepoints.json"`, `"!dist/font/mira-symbols.*"`), not through `.npmignore`.

## ⌨️ Commands

| Command | What it does |
| --- | --- |
| `bun run build` | full build |
| `bun run build:static` | + `dist/svg/**` |
| `bun run build:font` | + `dist/font/mira-symbols.{ttf,woff2}` |
| `bun run build:check` | writes nothing, fails when `src/names.ts` or `native/mira_symbols_data.h` is out of date |
| `bun run codegen` / `codegen:check` | regenerate / check `src/names.ts` |
| `bun run typecheck` | `src/` (isolatedDeclarations) + tooling |
| `bun run typecheck:dist` | compile a consumer against `dist/*.d.ts` |
| `bun run audit` | list the drawings that break a law (`--fix` to move the line ends it can, or names to audit only these) |
| `bun test` | unit, geometry and drawing-law suite |
| `bun run test:browser` | geometry suite in Chromium (Playwright), opt-in |

CI runs `bun test`, both typechecks, `codegen:check` and `build:check`; run `bun run build`, then all of them, before opening a pull request.

## 🚢 Releasing

1. Bump `version` in `package.json` and move the `[Unreleased]` entries of `CHANGELOG.md` under the new version, on `main` (through a pull request), after a `bun run build`: `native/mira_symbols_data.h` carries the version.
2. Actions → **Release** → Run workflow, with the same version (without the `v`).
3. The workflow replays the gates, publishes to npm through trusted publishing (no token, provenance attested), then creates the `v<version>` tag and the GitHub release with the four archives.

The npm trusted publisher is bound to `.github/workflows/release.yml` and the `npm` environment: renaming either breaks the publish until npmjs.com is updated.
