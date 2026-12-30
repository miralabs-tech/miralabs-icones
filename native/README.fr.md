# Le moteur C

> Un seul en-tête C99 qui dessine les icônes dans un masque 8 bits.

📖 [English](./README.md) · Français · [Miralabs Icônes](../README.fr.md)

`mira_symbols.h` est le seul en-tête à inclure. Il repose sur [nanosvg](https://github.com/memononen/nanosvg), placé dans `vendor/` sous licence zlib. Les données viennent de `mira_symbols_data.h` : `bun run build` le génère à partir de `src/data.ts`, ne le modifiez jamais à la main.

Le moteur rend un masque de couverture, où 0 est transparent et 255 plein, comme FreeType le fait pour un glyphe. La couleur, le format de pixel, la composition et le GPU restent du côté de l'hôte. Il n'a aucun état global ni aucune allocation persistante, et tourne sur le CPU seulement. Mettez le masque en cache par (icône, graisse, forme, taille).

## Compiler

Avec CMake, depuis la racine du dépôt :

```sh
cd native
cmake -B build
cmake --build build --config Release
./build/mira_demo trash 96 fill semibold
```

La démo écrit l'icône dans `out.pgm`. Avec Visual Studio, les binaires sont dans `build/Release/` : lancez `./build/Release/mira_demo`.

Pour une bibliothèque partagée :

```sh
cmake -B build-shared -DBUILD_SHARED_LIBS=ON
cmake --build build-shared --config Release
```

Elle écrit `libmira_symbols.so` sous Linux, `libmira_symbols.dylib` sous macOS et `libmira_symbols.dll` avec MinGW, dans `build-shared/`. Avec Visual Studio, elle écrit `build-shared/Release/mira_symbols.dll`.

Sans CMake, mettez ceci dans un seul fichier `.c` de votre projet :

```c
#define MIRA_SYMBOLS_IMPLEMENTATION
#include "mira_symbols.h"
```

Gardez `mira_symbols_data.h` et `vendor/` à côté de l'en-tête. Avec MSVC, compilez avec `/utf-8`, car les étiquettes sont en UTF-8. Sous Linux, liez avec `-lm`.

## Les fonctions

```c
int mira_symbol_count(void);
int mira_symbol_find(const char *name);
const MiraSymbolInfo *mira_symbol_info(int id);
float mira_weight_stroke(MiraWeight weight);
int mira_symbol_raster(int id, MiraWeight weight, MiraShape shape, int size_px, unsigned char *out, int stride);
int mira_symbol_raster_stroke(int id, float stroke_width, MiraShape shape, int size_px, unsigned char *out, int stride);
```

- `mira_symbol_find` rend l'index d'une icône, ou -1.
- `mira_symbol_info` rend le nom, la collection, les étiquettes et l'indicateur droite à gauche d'une icône, ou `NULL`.
- `MiraWeight` va de `MIRA_THIN` à `MIRA_BOLD` : `MIRA_THIN`, `MIRA_LIGHT`, `MIRA_REGULAR`, `MIRA_MEDIUM`, `MIRA_SEMIBOLD`, `MIRA_BOLD`. Leurs largeurs de trait sont 1, 1,25, 1,5, 1,75, 2 et 2,4 sur la grille de 24.
- `MiraShape` vaut `MIRA_OUTLINE` (contour) ou `MIRA_FILL` (pleine).
- `out` reçoit `size_px` lignes de `size_px` octets.
- `stride` est le nombre d'octets d'une ligne à la suivante, au moins `size_px`.
- Les deux fonctions de rendu rendent 0, ou -1 quand un argument est faux ou que la mémoire manque.
- `mira_symbol_raster_stroke` prend une largeur de trait libre au lieu d'une graisse.

## Dessiner le masque en couleur

Cette fonction dessine `trash` à 24 px dans un tampon de pixels 32 bits `0x00RRGGBB`.

```c
#include <stdint.h>
#include "mira_symbols.h"

void draw_trash(uint32_t *pixels, int width, int height, int x, int y, uint32_t rgb) {
  unsigned char mask[24 * 24];
  if (mira_symbol_raster(mira_symbol_find("trash"), MIRA_REGULAR, MIRA_OUTLINE, 24, mask, 24) != 0) return;
  for (int j = 0; j < 24; j++) for (int i = 0; i < 24; i++) {
    int px = x + i, py = y + j, a = mask[j * 24 + i];
    if (px < 0 || py < 0 || px >= width || py >= height) continue;
    uint32_t old = pixels[py * width + px], mixed = 0;
    for (int s = 0; s < 24; s += 8) {
      int from = (old >> s) & 255, to = (rgb >> s) & 255;
      mixed |= (uint32_t)(from + (to - from) * a / 255) << s;
    }
    pixels[py * width + px] = mixed;
  }
}
```

## Depuis un autre langage

**Python**, avec `ctypes`. Compilez la bibliothèque partagée, puis lancez ce script depuis `native/`. Il choisit le fichier selon votre système. Avec MinGW, remplacez `Release/mira_symbols.dll` par `libmira_symbols.dll`.

```python
import ctypes
import sys
from pathlib import Path

files = {"win32": "Release/mira_symbols.dll", "darwin": "libmira_symbols.dylib"}
path = Path("build-shared").resolve() / files.get(sys.platform, "libmira_symbols.so")
lib = ctypes.CDLL(str(path))

icon = lib.mira_symbol_find(b"trash")
mask = (ctypes.c_ubyte * (24 * 24))()
if icon < 0 or lib.mira_symbol_raster(icon, 2, 0, 24, mask, 24) != 0:
    sys.exit("render failed")
print(sum(value > 0 for value in mask), "pixels drawn")
```

Les nombres `2` et `0` sont `MIRA_REGULAR` et `MIRA_OUTLINE`.

**Rust** : préférez [tiny-skia](https://github.com/linebender/tiny-skia) sur `dist/ir.json`, sans FFI. Sinon, lancez `bindgen` sur l'en-tête.

## Sans C

`dist/ir.json`, écrit par `bun run build`, décrit chaque icône dans chaque forme comme une liste d'opérations `{ kind, d, w: [k, c], cut, cap }`. Tout moteur de rendu de tracés peut la dessiner, par exemple Skia, Cairo, tiny-skia ou `<canvas>`.

- `kind` vaut `fill` ou `stroke`, et `d` est un chemin SVG sur la grille de 24.
- Un trait mesure `k·sw + c` de large, où `sw` est la largeur de la graisse. Quand le résultat vaut 0 ou moins, ne dessinez rien.
- Chaque forme de `cut` multiplie la couverture de son opération par `1 − couverture(cut)`.
- Les opérations s'unissent dans l'ordre : `a + b − a·b`.
- Sans `cap`, les extrémités et les jointures d'un trait sont rondes. Avec `cap`, elles sont franches : extrémités `butt` ou `square`, comme en SVG, et jointures à onglet avec une limite de 4.
- Dans `d`, un nombre écrit `[a k]` vaut `a + k·sw` : il suit la graisse. Le remplissage est nonzero.
