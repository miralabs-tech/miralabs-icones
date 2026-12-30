# The C engine

> One C99 header that draws the icons into an 8-bit mask.

📖 English · [Français](./README.fr.md) · [Miralabs Icônes](../README.md)

`mira_symbols.h` is the only header you include. It is built on [nanosvg](https://github.com/memononen/nanosvg), kept in `vendor/` under the zlib license. The data come from `mira_symbols_data.h`: `bun run build` generates it from `src/data.ts`, so never edit it by hand.

The engine returns a coverage mask, where 0 is transparent and 255 is full, as FreeType does for a glyph. Colour, pixel format, blending and GPU stay with the host. It has no global state and no lasting allocation, and it runs on the CPU only. Cache the mask by (icon, weight, shape, size).

## Build it

With CMake, from the root of the repository:

```sh
cd native
cmake -B build
cmake --build build --config Release
./build/mira_demo trash 96 fill semibold
```

The demo writes the icon to `out.pgm`. With Visual Studio, the binaries are in `build/Release/`, so run `./build/Release/mira_demo`.

For a shared library:

```sh
cmake -B build-shared -DBUILD_SHARED_LIBS=ON
cmake --build build-shared --config Release
```

It writes `libmira_symbols.so` on Linux, `libmira_symbols.dylib` on macOS and `libmira_symbols.dll` with MinGW, in `build-shared/`. With Visual Studio, it writes `build-shared/Release/mira_symbols.dll`.

Without CMake, put this in one `.c` file of your project:

```c
#define MIRA_SYMBOLS_IMPLEMENTATION
#include "mira_symbols.h"
```

Keep `mira_symbols_data.h` and `vendor/` next to the header. With MSVC, compile with `/utf-8`, because the tags are in UTF-8. On Linux, link with `-lm`.

## The functions

```c
int mira_symbol_count(void);
int mira_symbol_find(const char *name);
const MiraSymbolInfo *mira_symbol_info(int id);
float mira_weight_stroke(MiraWeight weight);
int mira_symbol_raster(int id, MiraWeight weight, MiraShape shape, int size_px, unsigned char *out, int stride);
int mira_symbol_raster_stroke(int id, float stroke_width, MiraShape shape, int size_px, unsigned char *out, int stride);
```

- `mira_symbol_find` returns the index of an icon, or -1.
- `mira_symbol_info` returns the name, collection, tags and right-to-left flag of an icon, or `NULL`.
- `MiraWeight` goes from `MIRA_THIN` to `MIRA_BOLD`: `MIRA_THIN`, `MIRA_LIGHT`, `MIRA_REGULAR`, `MIRA_MEDIUM`, `MIRA_SEMIBOLD`, `MIRA_BOLD`. Their stroke widths are 1, 1.25, 1.5, 1.75, 2 and 2.4 on the grid of 24.
- `MiraShape` is `MIRA_OUTLINE` or `MIRA_FILL`.
- `out` receives `size_px` rows of `size_px` bytes.
- `stride` is the number of bytes from one row to the next, at least `size_px`.
- The two raster functions return 0, or -1 when an argument is wrong or memory runs out.
- `mira_symbol_raster_stroke` takes any stroke width instead of a weight.

## Draw the mask in colour

This function draws `trash` at 24 px into a buffer of 32-bit `0x00RRGGBB` pixels.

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

## From another language

**Python**, with `ctypes`. Build the shared library, then run this from `native/`. The script picks the file for your system. With MinGW, replace `Release/mira_symbols.dll` with `libmira_symbols.dll`.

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

The numbers `2` and `0` are `MIRA_REGULAR` and `MIRA_OUTLINE`.

**Rust**: prefer [tiny-skia](https://github.com/linebender/tiny-skia) on `dist/ir.json`, with no FFI. Otherwise, run `bindgen` on the header.

## Without C

`dist/ir.json`, written by `bun run build`, describes each icon in each shape as a list of operations `{ kind, d, w: [k, c], cut, cap }`. Any path renderer can draw it, for example Skia, Cairo, tiny-skia or `<canvas>`.

- `kind` is `fill` or `stroke`, and `d` is an SVG path on the grid of 24.
- A stroke is `k·sw + c` wide, where `sw` is the width of the weight. When the result is 0 or less, draw nothing.
- Each shape in `cut` multiplies the coverage of its operation by `1 − coverage(cut)`.
- The operations are joined in order: `a + b − a·b`.
- Without `cap`, the ends and the joins of a stroke are round. With `cap`, they are square: `butt` or `square` ends, as in SVG, and mitred joins with a limit of 4.
- In `d`, a number written `[a k]` is `a + k·sw`: it follows the weight. The fill rule is nonzero.
