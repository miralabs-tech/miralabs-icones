// Both engines draw the same thing: the C one, compiled on the spot, against the web one through resvg.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { generateNativeHeader } from "../scripts/build-core.js";
import { CATEGORIES, SYMBOLS as SET, WEIGHTS } from "../src/data.js";
import { SYMBOLS as ROUND } from "../src/data.round.js";
import * as render from "../src/render.js";

const SYMBOLS = [...SET, ...ROUND.filter((s) => ["house", "trash", "eye", "person.2"].includes(s.name))];
const SHAPES = ["outline", "fill"] as const;
const SIZE = 96;
/** One square end left out in Regular, 0.75 × 1.5 on the 24 grid, is 18 pixels. */
const MISSING_CAP = 18;
const cc = Bun.which("gcc") ?? Bun.which("cc");

const MAIN = `#define MIRA_SYMBOLS_IMPLEMENTATION
#include "mira_symbols.h"
int main(int argc, char **argv) {
  static unsigned char out[${SIZE} * ${SIZE}];
  FILE *f = fopen(argv[argc - 1], "wb");
  int id, w, shape;
  for (id = 0; id < mira_symbol_count(); id++) for (w = 0; w < 6; w++) for (shape = 0; shape < 2; shape++) {
    if (mira_symbol_raster(id, (MiraWeight)w, (MiraShape)shape, ${SIZE}, out, ${SIZE}) != 0) return 1;
    fwrite(out, 1, sizeof out, f);
  }
  return fclose(f);
}
`;

describe.skipIf(!cc)("native engine", () => {
  let dir = "", masks = new Uint8Array();
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "mira-native-"));
    await cp("native/vendor", join(dir, "vendor"), { recursive: true });
    await cp("native/mira_symbols.h", join(dir, "mira_symbols.h"));
    await Bun.write(join(dir, "mira_symbols_data.h"), generateNativeHeader({ SYMBOLS, WEIGHTS, CATEGORIES }, render));
    await Bun.write(join(dir, "main.c"), MAIN);
    for (const cmd of [[cc!, "-std=c99", "-O1", "main.c", "-o", "raster.exe", "-lm"], [join(dir, "raster.exe"), "masks"]]) {
      const run = Bun.spawnSync(cmd, { cwd: dir });
      if (run.exitCode) throw new Error(run.stderr.toString());
    }
    masks = new Uint8Array(await Bun.file(join(dir, "masks")).arrayBuffer());
  }, 60_000);
  afterAll(() => rm(dir, { recursive: true, force: true }));

  SYMBOLS.forEach((symbol, id) => it(`${symbol.name}${symbol.sq ? "" : " (round)"}`, () => {
    WEIGHTS.forEach((weight, w) => SHAPES.forEach((shape, s) => {
      const start = ((id * WEIGHTS.length + w) * SHAPES.length + s) * SIZE * SIZE, mask = masks.subarray(start, start + SIZE * SIZE);
      const svg = render.symbolToString(symbol, { weight: weight.id, shape }).replaceAll("currentColor", "#000").replace(/ style="[^"]*"/, "");
      const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false }, fitTo: { mode: "width", value: SIZE } }).render();
      const ink = mask.reduce((sum, v) => sum + v, 0), apart = mask.filter((v, i) => Math.abs(v - pixels[i * 4 + 3]!) > 100).length;
      expect(ink, `${weight.id} ${shape} empty`).toBeGreaterThan(0);
      expect(apart, `${weight.id} ${shape}: pixels that are not anti-aliasing`).toBeLessThan(MISSING_CAP);
    }));
  }));
});
