# Miralabs Icônes

[![npm](https://img.shields.io/npm/v/@miralabs-tech/icones)](https://www.npmjs.com/package/@miralabs-tech/icones)
[![CI](https://github.com/miralabs-tech/miralabs-icones/actions/workflows/ci.yml/badge.svg)](https://github.com/miralabs-tech/miralabs-icones/actions/workflows/ci.yml)
[![icons](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmiralabs-tech%2Fmiralabs-icones%2Fmain%2Fdist%2Fmetadata.json&query=%24.symbols.length&label=icons&color=purple)](https://miralabs-tech.github.io/miralabs-icones/)
[![native](https://img.shields.io/badge/native-C99-blue)](./native/README.md)
[![license](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

> Icons drawn by hand on a grid of 24. Each one is drawn once and comes in six weights, outline and fill, on the web and in native code.

📖 English · [Français](./README.fr.md) · [Site](https://miralabs-tech.github.io/miralabs-icones/)

<p align="center"><a href="https://miralabs-tech.github.io/miralabs-icones/"><img src="docs/preview.png" alt="The m of miralabs filled with every icon of the set, a large rocket in its right arch and the names of the six weights beside it" width="100%"></a></p>

They are all in the m. The [site](https://miralabs-tech.github.io/miralabs-icones/) finds them by name or by French word, shows each one in every variant and gives the code to copy: SVG, React, HTML or C.

## One drawing, every variant

<p align="center"><img src="docs/variants.png" alt="The camera icon in six weights, from thin to bold: in outline, filled, and in two tones" width="100%"></p>

An icon is described once, in layers. The variants are computed when it is displayed.

- **Six weights**, from `thin` to `bold`. They follow `font-weight` 200 to 700, so an icon can take the weight of the text beside it.
- **Two shapes**, `outline` and `fill`. The fill is cut out of the same layers.
- **Two tones**, `mono` and `hier`. The second one fades one of the layers to 42%.
- **The colour of the text**, always (`currentColor`).

The drawings take the shapes of the [Mira Sans](https://github.com/miralabs-tech/miralabs-font) typeface: square ends and corners, one arch at the top right, ends cut along one slope. The round drawings the set had until 0.7 are still there, under the same names, in `@miralabs-tech/icones/round`.

The names follow the SF convention, `object.modifier`: `square.and.arrow.up`. The collections go from navigation and files to weather, clothes and game controllers. No path comes from another set.

## Use it

```sh
bun add @miralabs-tech/icones
```

**In JavaScript.** Only the icons you import end up in your bundle, with an engine of 2.1 kB gzipped.

```js
import { trash } from "@miralabs-tech/icones";
import { symbolToString } from "@miralabs-tech/icones/render";

button.innerHTML = symbolToString(trash, { weight: "semibold", shape: "fill", size: "24px", label: "Delete" });
```

**With the round drawings**, change the import and nothing else.

```js
import { trash } from "@miralabs-tech/icones/round";
```

**In React.** Vue, Svelte and Angular have their own component in [`adapters/`](./adapters).

```tsx
import { Symbol } from "@miralabs-tech/icones/adapters/react/Symbol.tsx";
import { magnifyingglass } from "@miralabs-tech/icones";

<Symbol symbol={magnifyingglass} weight="medium" tone="hier" size="24px" label="Search" />
```

**In HTML**, with a tag and no framework.

```html
<script type="module" src="node_modules/@miralabs-tech/icones/dist/mira-symbol.all.js"></script>
<mira-symbol name="trash" weight="semibold" shape="fill" size="24px" label="Delete"></mira-symbol>
```

**Without JavaScript**, with a sprite.

```html
<svg width="24" height="24" role="img" aria-label="Delete">
  <use href="node_modules/@miralabs-tech/icones/dist/sprite/semibold-fill.svg#trash"/>
</svg>
```

**In C**, and in any language that can call C, with a single header: see [`native/`](./native/README.md).

### Good to know

- **Size**: `size` takes any CSS length. It also takes `sm`, `md` and `lg`, which read the variables `--sui-icon-size-*`, then `--mira-icon-size-*`. `md` is the default: define its variable, or the icon fills its container.
- **Accessibility**: `label` is what a screen reader says. Without it, the icon is hidden from screen readers.
- **Right to left**: `<mira-symbol>` and the adapters flip arrows and lists in a right-to-left page. With the engine alone, pass `mirror: true`.
- **Names in JavaScript**: `square.and.arrow.up` becomes `squareAndArrowUp`, and `5g` becomes `_5g`.

### What the package holds

| Import | Content |
| --- | --- |
| `@miralabs-tech/icones` | the icons, one export each |
| `…/round` | the same icons in their round drawings; the tags with every icon, the sprites, the JSON files and the C engine hold the default drawings |
| `…/render` | the web engine: `symbolToString`, `symbolToElement`, `symbolTree` |
| `…/mira-symbol` | the tag alone; `MiraSymbol.register(trash)` adds the icons you use |
| `…/mira-symbol.all` | the tag with every icon |
| `…/adapters/*` | the React, Vue, Svelte and Angular components |
| `…/sprite/<weight>-<shape>.svg` | twelve sprites |
| `…/symbols.json`, `…/ir.json`, `…/metadata.json` | the layers, the paint operations, the names and tags, for other tools |
| `…/miralabs-m.css` | the m of miralabs as a letter |

Each [release](https://github.com/miralabs-tech/miralabs-icones/releases) also comes with every variant as a separate SVG file and with the icon font.

### The m as a letter

A page set in [Mira Sans](https://github.com/miralabs-tech/miralabs-font) can write the m of miralabs on the baseline, with a font of 1.7 kB. It has one weight, the SemiBold.

```css
@import "@miralabs-tech/icones/miralabs-m.css";
```

```html
<span class="miralabs-m"></span>iralabs
```

## How it is made

<p align="center"><img src="docs/engines.png" alt="src/data.ts holds the layers and src/ir.ts turns them into paint operations, read by render.js for the web, by mira_symbols.h for C, Rust and Python, and by any other engine through ir.json" width="100%"></p>

The layers of an icon become a list of paint operations. The web engine and the C engine both read that list, so they draw the same icon.

[CONTRIBUTING.md](./CONTRIBUTING.md) explains how to draw an icon and what the build writes. A new icon makes a minor version, a corrected drawing a patch, a renamed or removed icon a major: see the [changelog](./CHANGELOG.md).

| Branch | What it holds |
| --- | --- |
| `main` | the icons and their engines |
| [`site`](https://github.com/miralabs-tech/miralabs-icones/tree/site) | the site |

## License

[MIT](./LICENSE) for the drawings, the code and the data. The m of miralabs is a logo and is not covered by it.

The set holds no third-party logo: [LICENSE-BRANDS](./LICENSE-BRANDS) says what the brand names in the search words mean. To have something changed or removed, [open an issue](https://github.com/miralabs-tech/miralabs-icones/issues). The C engine embeds [nanosvg](https://github.com/memononen/nanosvg), under the zlib license.
