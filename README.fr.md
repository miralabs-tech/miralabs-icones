# Miralabs Icônes

[![npm](https://img.shields.io/npm/v/@miralabs-tech/icones)](https://www.npmjs.com/package/@miralabs-tech/icones)
[![CI](https://github.com/miralabs-tech/miralabs-icones/actions/workflows/ci.yml/badge.svg)](https://github.com/miralabs-tech/miralabs-icones/actions/workflows/ci.yml)
[![icônes](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmiralabs-tech%2Fmiralabs-icones%2Fmain%2Fdist%2Fmetadata.json&query=%24.symbols.length&label=ic%C3%B4nes&color=purple)](https://miralabs-tech.github.io/miralabs-icones/)
[![natif](https://img.shields.io/badge/natif-C99-blue)](./native/README.fr.md)
[![licence](https://img.shields.io/badge/licence-MIT-blue)](./LICENSE)

> Des icônes dessinées à la main sur une grille de 24. Chacune est dessinée une seule fois et existe en six graisses, en contour et pleine, sur le web et en code natif.

📖 [English](./README.md) · Français · [Site](https://miralabs-tech.github.io/miralabs-icones/)

<p align="center"><a href="https://miralabs-tech.github.io/miralabs-icones/"><img src="docs/preview.png" alt="Le m de miralabs rempli de toutes les icônes du jeu, une grande fusée dans son arche droite et le nom des six graisses à côté" width="100%"></a></p>

Elles sont toutes dans le m. Le [site](https://miralabs-tech.github.io/miralabs-icones/) les trouve par leur nom ou par un mot français, montre chacune dans toutes ses variantes et donne le code à copier : SVG, React, HTML ou C.

## Un dessin, toutes les variantes

<p align="center"><img src="docs/variants.png" alt="L'icône d'appareil photo en six graisses, de thin à bold : en contour, pleine, et en deux tons" width="100%"></p>

Une icône est décrite une seule fois, en couches. Les variantes sont calculées à l'affichage.

- **Six graisses**, de `thin` à `bold`. Elles suivent `font-weight` de 200 à 700 : une icône peut prendre la graisse du texte à côté d'elle.
- **Deux formes**, `outline` (contour) et `fill` (pleine). La forme pleine est découpée dans les mêmes couches.
- **Deux tons**, `mono` et `hier`. Le second atténue une des couches à 42 %.
- **La couleur du texte**, toujours (`currentColor`).

Les dessins prennent les formes de la police [Mira Sans](https://github.com/miralabs-tech/miralabs-font) : des bouts et des coins francs, un seul arrondi en haut à droite, des bouts coupés selon une même pente. Les dessins ronds, ceux du jeu jusqu'à la 0.7, sont toujours là, sous les mêmes noms, dans `@miralabs-tech/icones/round`.

Les noms suivent la convention SF, `objet.modificateur` : `square.and.arrow.up`. Les collections vont de la navigation et des fichiers à la météo, aux vêtements et aux manettes. Aucun tracé ne vient d'un autre jeu d'icônes.

## Les utiliser

```sh
bun add @miralabs-tech/icones
```

**En JavaScript.** Seules les icônes importées finissent dans votre bundle, avec un moteur de 2,1 ko compressé.

```js
import { trash } from "@miralabs-tech/icones";
import { symbolToString } from "@miralabs-tech/icones/render";

button.innerHTML = symbolToString(trash, { weight: "semibold", shape: "fill", size: "24px", label: "Supprimer" });
```

**Avec les dessins ronds**, changez l'import et rien d'autre.

```js
import { trash } from "@miralabs-tech/icones/round";
```

**En React.** Vue, Svelte et Angular ont leur propre composant dans [`adapters/`](./adapters).

```tsx
import { Symbol } from "@miralabs-tech/icones/adapters/react/Symbol.tsx";
import { magnifyingglass } from "@miralabs-tech/icones";

<Symbol symbol={magnifyingglass} weight="medium" tone="hier" size="24px" label="Rechercher" />
```

**En HTML**, avec une balise et sans framework.

```html
<script type="module" src="node_modules/@miralabs-tech/icones/dist/mira-symbol.all.js"></script>
<mira-symbol name="trash" weight="semibold" shape="fill" size="24px" label="Supprimer"></mira-symbol>
```

**Sans JavaScript**, avec un sprite.

```html
<svg width="24" height="24" role="img" aria-label="Supprimer">
  <use href="node_modules/@miralabs-tech/icones/dist/sprite/semibold-fill.svg#trash"/>
</svg>
```

**En C**, et dans tout langage qui sait appeler du C, avec un seul en-tête : voir [`native/`](./native/README.fr.md).

### Bon à savoir

- **Taille** : `size` prend n'importe quelle longueur CSS. Il prend aussi `sm`, `md` et `lg`, qui lisent les variables `--sui-icon-size-*`, puis `--mira-icon-size-*`. `md` est la valeur par défaut : définissez sa variable, sinon l'icône remplit son conteneur.
- **Accessibilité** : `label` est ce que dit un lecteur d'écran. Sans lui, l'icône est cachée aux lecteurs d'écran.
- **De droite à gauche** : `<mira-symbol>` et les composants retournent les flèches et les listes dans une page qui se lit de droite à gauche. Avec le moteur seul, passez `mirror: true`.
- **Noms en JavaScript** : `square.and.arrow.up` devient `squareAndArrowUp`, et `5g` devient `_5g`.

### Ce que contient le paquet

| Import | Contenu |
| --- | --- |
| `@miralabs-tech/icones` | les icônes, un export chacune |
| `…/round` | les mêmes icônes dans leur dessin rond ; la balise avec toutes les icônes, les sprites, les fichiers JSON et le moteur C portent les dessins par défaut |
| `…/render` | le moteur web : `symbolToString`, `symbolToElement`, `symbolTree` |
| `…/mira-symbol` | la balise seule ; `MiraSymbol.register(trash)` ajoute les icônes utilisées |
| `…/mira-symbol.all` | la balise avec toutes les icônes |
| `…/adapters/*` | les composants React, Vue, Svelte et Angular |
| `…/sprite/<graisse>-<forme>.svg` | douze sprites |
| `…/symbols.json`, `…/ir.json`, `…/metadata.json` | les couches, les opérations de dessin, les noms et étiquettes, pour d'autres outils |
| `…/miralabs-m.css` | le m de miralabs comme lettre |

Chaque [version publiée](https://github.com/miralabs-tech/miralabs-icones/releases) fournit aussi toutes les variantes en fichiers SVG séparés et la police d'icônes.

### Le m comme lettre

Une page composée en [Mira Sans](https://github.com/miralabs-tech/miralabs-font) peut écrire le m de miralabs sur la ligne de base, avec une police de 1,7 ko. Il n'a qu'une graisse, le SemiBold.

```css
@import "@miralabs-tech/icones/miralabs-m.css";
```

```html
<span class="miralabs-m"></span>iralabs
```

## Comment c'est fait

<p align="center"><img src="docs/engines.fr.png" alt="src/data.ts contient les couches et src/ir.ts les change en opérations de dessin, lues par render.js pour le web, par mira_symbols.h pour C, Rust et Python, et par tout autre moteur à travers ir.json" width="100%"></p>

Les couches d'une icône deviennent une liste d'opérations de dessin. Le moteur web et le moteur C lisent tous deux cette liste : ils dessinent donc la même icône.

[CONTRIBUTING.md](./CONTRIBUTING.md) (en anglais) explique comment dessiner une icône et ce que produit le build. Une nouvelle icône donne une version mineure, un dessin corrigé un correctif, une icône renommée ou retirée une version majeure : voir le [changelog](./CHANGELOG.md).

| Branche | Ce qu'elle contient |
| --- | --- |
| `main` | les icônes et leurs moteurs |
| [`site`](https://github.com/miralabs-tech/miralabs-icones/tree/site) | le site |

## Licence

[MIT](./LICENSE) pour les dessins, le code et les données. Le m de miralabs est un logo et n'est pas couvert par elle.

Le jeu ne contient aucun logo de tiers : [LICENSE-BRANDS](./LICENSE-BRANDS) dit ce que signifient les noms de marques dans les mots de recherche. Pour faire modifier ou retirer un élément, [ouvrez une issue](https://github.com/miralabs-tech/miralabs-icones/issues). Le moteur C embarque [nanosvg](https://github.com/memononen/nanosvg), sous licence zlib.
