# Changelog

All notable changes to `@miralabs-tech/icones`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [semver](https://semver.org/) from the consumer's side: a new symbol is a minor, a corrected path is a patch, a renamed or removed symbol is a major.

## [Unreleased]

## [0.8.2] - 2026-12-30

### Changed

- The letters and signs come from the generator of Mira Sans, at every weight, and no longer from a copy made by hand. `number`, `percent`, `paragraphsign` and `eurosign.circle` keep the white of the typeface between their bars and in their rings: it shows most in Thin and Light. `bold` moves by 0.1 unit, to the middle of the grid. The 34 other symbols that hold a letter or a sign change by 2.2 % of their ink at most.
- `dist/` is no longer in the repository, only in the npm package, which is unchanged. An install from GitHub (`github:miralabs-tech/miralabs-icones`) no longer works: take the package from npm.
- `bold`, `character`, `textformat` and `textformat.size` are now in the layer `po`, as outlines, instead of `p`. The bowl of `paragraphsign` goes from `f` to `po`.

## [0.8.1] - 2026-12-30

### Fixed

- The letters and figures are the ones of Mira Sans, with its heights and its proportions: in a label they share one head and one foot at every weight, and the label sits in the middle of its frame. It concerns the buttons and triggers of the controllers, `2g` to `5g`, `lte`, `edge`, `list.number`, `bold`, `underline`, `strikethrough`, `character`, `textformat`, `textformat.size`, `dollarsign.circle` and `bitcoinsign.circle`.
- The signs € ¶ # % ? ! are the ones of Mira Sans as well: `eurosign.circle`, `paragraphsign`, `number`, `percent`, `questionmark.circle` and the three `exclamationmark` symbols. The rings of `percent` are oval, `number` is narrower, and the bowl of `paragraphsign` is full.
- The cut end of a horizontal line no longer makes a spike: it goes back by 0.64 × the thickness, as on an upright, where it went back by 1.56. It concerns arrow tails, the last line of texts and lists, `cart`, `headset`, `shuffle`, `terminal`, `wind` and `cloud.fog`.
- `bun run audit` measures the edges of the ink as well: cuts, heads and feet of the letters, middle of the labels.

## [0.8.0] - 2026-12-30

### Added

- `@miralabs-tech/icones/round`: the round drawings the set had until now, one export per icon under the same names. An app that wants to keep them changes its import and nothing else.
- `cap` in the paint operations of `ir.json` and of the C data: with it, the ends and the joins of a stroke are square. In a path, a number written `[a k]` is a + k × the stroke width. The layers `po` and `co` of `symbols.json` are `p` and `c` given as the outline of their strokes, and `sq` marks a square drawing.

### Changed

- The 457 symbols are redrawn with the shapes of the Mira Sans typeface: square ends and corners, one arch at the top right, ends cut along one slope. They are the default everywhere: the icons, the tag with every icon, the sprites, the JSON files, the font and the C engine. Names, tags and codepoints are unchanged.
- An engine of your own that reads `ir.json` or `symbols.json` has to handle `cap` and `[a k]`, or the new drawings come out wrong. The web and C engines of the package do.

## [0.7.1] - 2026-12-30

### Added

- `bun run audit` measures three laws on every drawing (line ends, closed whites, margins), and the test suite holds them.
- `proofs/` holds a checker of the same laws, proved in Lean. It is for the repository only: the package does not carry it.

### Fixed

- 124 symbols redrawn or corrected. Some line ends stuck out of the line they meet or stopped just short of it, some details filled up in Bold or left a pinhole in Regular, and a few drawings ran over the margin. The smallest and densest ones (weapons, controllers, d-pads, bicycle, motorcycle) are simpler; `calendar.badge.clock` carries its clock in the corner, and the digits of `list.number` are taller and read in Bold. Names, tags and codepoints are unchanged. The whites of `gift`, `dollarsign.circle`, `underwear`, `hat`, `shirt`, `ammo` and `jerrycan` are a little larger, so that they show in Bold.

## [0.7.0] - 2026-12-30

### Added

- 20 symbols, most of them drawn by hand or worked around until now in the apps that use the set:
  - calls: `phone.down`, `phone.arrow.down.left`, `phone.arrow.up.right`, `video.slash`;
  - weather: `cloud.sun`, `cloud.moon`, `cloud.fog`, `cloud.snow`;
  - files and people: `doc.badge.plus`, `arrow.up.doc`, `folder.badge.minus`, `person.badge.minus`;
  - views and code: `plusminus`, `rectangle.split.3x1`, `rectangle.split.1x2`, `chevron.down.chevron.up`;
  - money, power and states: `piggybank`, `powerplug`, `progress.indicator` (an open ring, made to be spun), `circle.dashed`.

### Changed

- The badge of the READMEs counts the symbols by itself, from `dist/metadata.json`.

The set grows from 437 to 457 symbols; existing names and codepoints are unchanged.

## [0.6.1] - 2026-12-29

### Changed

- READMEs rewritten: the examples give a size in pixels, because `size: "md"` needs its CSS variable, and the weight of the web engine is right (1.9 kB gzipped). `native/README.md` is in English, with `native/README.fr.md` beside it.

### Fixed

- Tags: eight arrows (`arrow.up.right`, `arrow.down.to.line`, `arrow.{up,down,left,right}.circle`, `arrowshape.{left,right}`) now carry their direction in French, so a search for « flèche haut » or « flèche gauche » finds them.

The set stays at 437 symbols; existing names and codepoints are unchanged.

## [0.6.0] - 2026-12-29

### Added

- `miralabs-m.css` and `miralabs-m.ttf`, to write the miralabs m as a letter on the baseline of Mira Sans: class `miralabs-m`, codepoint U+E1B4 (the same as in the icon font). Like `m.shard`, it is not covered by the MIT licence ([LICENSE-BRANDS](./LICENSE-BRANDS)).

### Changed

- Vue adapter: needs Vue 3.5 or later (`useId`). Svelte adapter: written with runes, needs Svelte 5.20 or later (`$props.id`).

### Fixed

- Vue, Svelte and Angular adapters: each instance has its own mask ids, as in the React adapter since 0.5.0. A second instance of a symbol with another weight, or one placed after a hidden one, was drawn with the wrong mask.

The set stays at 437 symbols; existing names and codepoints are unchanged.

## [0.5.0] - 2026-12-29

### Added

- `m.shard`, the miralabs.tech « m » with its detached shard, drawn from its construction grid. It is the only logo in the set: fixed filled shape, not covered by the MIT licence ([LICENSE-BRANDS](./LICENSE-BRANDS)).

### Removed

- The `docs` script (`bun x serve`, an undeclared download that duplicated `bun run dev`).

### Fixed

- `package.json`: `repository` is now an object, as npm expects (it was auto-corrected at publish time).
- Size tokens read `--sui-icon-size-*` first, with `--mira-icon-size-*` as the fallback: without an explicit length, icons filled their container under a theme that only defines the new names.
- React adapter: each instance has its own mask ids (`useId`, React 18 or later). Two instances of a symbol shared them, so a second one with another weight, or one placed after a hidden one, was drawn with the wrong mask.

The set grows from 436 to 437 symbols; existing names and codepoints are unchanged.

## [0.4.0] - 2026-11-06

### Added

- **Clothing & accessories** collection (36 symbols): `figure.stand`, `hair`, `helmet`, `tshirt`, `jacket`, `gloves`, `pants`, `shoe`, `underwear`, `eyeglasses`, `earring`, `necklace`, `bracelet`, `anklet`, `ring`, `vest`, `parachute`, `hat`, `cap`, `beanie`, `helmet.motorcycle`, `helmet.motocross`, `vest.armor`, `boot`, `shoe.heel`, `shorts`, `skirt`, `hoodie`, `shirt`, `sunglasses`, `goggles`, `mask`, `backpack`, `beard`, `tattoo`, `dress`.
- **Weapons** collection (18 symbols): `pistol`, `pistol.m1911`, `pistol.magnum`, `revolver`, `rifle.ak47`, `rifle.m4a1`, `rifle.m16`, `rifle.kar98k`, `rifle.sniper`, `shotgun`, `smg`, `smg.drum`, `launcher.rpg`, `knife`, `bat`, `grenade`, `ammo`, `crosshair`. Brand names live in tags only.
- **Survival** collection (14 symbols): `skull`, `sword`, `axe`, `pickaxe`, `tent`, `campfire`, `flashlight`, `pill`, `syringe`, `bandage`, `bottle`, `can`, `jerrycan`, `binoculars`.
- Vehicles in **Maps & places**: `bicycle`, `motorcycle`, `sailboat`, `helicopter`, `truck.box`.
- Interface symbols: `square.and.pencil`, `checklist`, `clock.arrow.circlepath`, `paintpalette`.
- English README with badges and a preview sheet, `README.fr.md`, `CONTRIBUTING.md`, and `scripts/preview.ts`.

### Changed

- Releases run from a manual workflow (`workflow_dispatch`) and publish through npm trusted publishing, with a provenance attestation and no token.

The set grows from 359 to 436 symbols and from 22 to 25 collections; existing names and codepoints are unchanged.

## [0.3.0] - 2026-09-06

### Added

- First public release under the `@miralabs-tech` scope: layered source on a 24 grid, six weights, outline and fill, mono and hierarchical tones; web renderer, `<mira-symbol>` web component, sprites, font, JSON data, framework adapters and the C99 native engine.

[Unreleased]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.8.2...HEAD
[0.8.2]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.6.1...v0.7.0
[0.6.1]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/miralabs-tech/miralabs-icones/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/miralabs-tech/miralabs-icones/releases/tag/v0.3.0
