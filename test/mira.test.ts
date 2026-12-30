// The square drawings: what the paint contract gained for them, and the audits every drawing passes.
import { describe, expect, it } from "bun:test";
import { audit } from "../scripts/audit.js";
import { byName, SYMBOLS, WEIGHTS } from "../src/data.js";
import { disc, out, shard, surface, SYMBOLS_MIRA } from "../src/data.mira.js";
import { symbolOps } from "../src/ir.js";
import { symbolToString } from "../src/render.js";
import type { SymbolData } from "../src/types.js";
import { rasterize } from "./helpers/raster.js";

const SHAPES = ["outline", "fill"] as const;
const square = (layers: Partial<SymbolData>): SymbolData => ({ name: "plus", tags: [], sq: true, ...layers });
const paths = (svg: string) => [...svg.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1]!);

describe("a number written [a k] follows the stroke width", () => {
  const symbol = square({ po: "M[5 -.5] 12L[8 1.25] [-1 .5]z" });
  it("at each weight", () => {
    expect(WEIGHTS.map((w) => paths(symbolToString(symbol, { weight: w.id }))[0])).toEqual([
      "M4.5 12L9.25 -0.5z", "M4.38 12L9.56 -0.37z", "M4.25 12L9.88 -0.25z", "M4.13 12L10.19 -0.12z", "M4 12L10.5 0z", "M3.8 12L11 0.2z",
    ]);
  });
  it("at a free width", () => expect(paths(symbolToString(symbol, { weight: 1.9 }))[0]).toBe("M4.05 12L10.38 -0.05z"));
  it("inside a cut", () => expect(paths(symbolToString(square({ e: "M4 4H20V20H4z", co: "M[5 -1] 8H9V9z" }), { shape: "fill", weight: "semibold" }))[0]).toBe("M3 8H9V9z"));
});

describe("ends and joins", () => {
  it("a painted stroke is butt, a stroke that cuts is square, a halo goes round an outlined line", () => {
    const symbol = square({ e: "M4 4H20V20H4z", p: "M4 8H20", po: "M6 6H7V7z", c: "M4 12H20", co: "M9 9H10V10z", keep: true });
    expect(symbolOps(symbol, "outline").map(({ layer, kind, cap }) => [layer, kind, cap])).toEqual([["e", "stroke", "butt"], ["c", "stroke", "butt"], ["c", "fill", undefined], ["p", "stroke", "butt"], ["p", "fill", undefined]]);
    expect(symbolOps(symbol, "fill")).toEqual([
      { layer: "e", kind: "fill", d: symbol.e!, cut: [
        { kind: "stroke", d: symbol.p!, w: [1, 1.4], cap: "square" },
        { kind: "fill", d: symbol.po! },
        { kind: "stroke", d: symbol.po!, w: [0, 1.4], cap: "square" },
        { kind: "stroke", d: symbol.c!, w: [1, 0], cap: "square" },
        { kind: "fill", d: symbol.co! },
      ] },
      { layer: "p", kind: "stroke", d: symbol.p!, w: [1, 0], cap: "butt" },
      { layer: "p", kind: "fill", d: symbol.po! },
    ]);
  });
  it("the SVG leaves butt and miter to their defaults, and writes the square cap of a cut", () => {
    const symbol = square({ e: "M4 4H20V20H4z", c: "M4 12H20" });
    expect(symbolToString(symbol)).not.toMatch(/stroke-line(cap|join)/);
    expect(symbolToString(symbol, { shape: "fill" }).match(/stroke-linecap="square"/g)).toHaveLength(1);
  });
  it("round drawings carry none of it", () => {
    for (const s of SYMBOLS) for (const shape of SHAPES) for (const op of symbolOps(s, shape).flatMap((o) => [o, ...(o.cut ?? [])])) {
      expect(op.d).not.toContain("[");
      expect(op.cap).toBeUndefined();
    }
  });
});

describe("out: the outline of a stroke", () => {
  it("square ends", () => expect(out("M4 12H20")).toBe("M4 [12 .5]L20 [12 .5]L20 [12 -.5]L4 [12 -.5]z"));
  it("ends cut along the slope, whatever the direction of the stroke", () => {
    for (const [d, side] of [["M4 12H20", "end"], ["M4 12H20", "start"], ["M12 20V4", "end"], ["M6 6L18 18", "both"]] as const) {
      const at = (weight: number) => [...paths(symbolToString(square({ po: out(d, side) }), { weight }))[0]!.matchAll(/([-\d.]+) ([-\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      for (const weight of [1, 2.4]) {
        const [a, b, c, e] = at(weight) as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]];
        const slope = ([x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number]) => (y1 - y0) / (x1 - x0);
        if (side !== "start") expect(slope(b, c)).toBeCloseTo(-0.64, 1);
        if (side !== "end") expect(slope(a, e)).toBeCloseTo(-0.64, 1);
      }
    }
  });
  it("a mitred corner and concentric arcs", () => {
    expect(out("M4 20V4H20")).toBe("M[4 .5] 20L[4 .5] [4 .5]L20 [4 .5]L20 [4 -.5]L[4 -.5] [4 -.5]L[4 -.5] 20z");
    expect(out("M4 4H10A4 4 0 0 1 14 8V20")).toContain("A[4 -.5] [4 -.5] 0 0 1 [14 -.5] 8");
  });
  it("refuses what would not be linear, or not be the same in both engines", () => {
    expect(() => out("M4 4H10A4 4 0 0 0 14 8")).toThrow("off its tangent");
    expect(() => out("M4 8A4 4 0 0 1 8 4", "start")).toThrow("off the slope");
    expect(() => out("M4 8A4 4 0 0 1 12 8")).toThrow("two quarters");
  });
  it("covers the ink of the stroke it stands for", () => {
    const d = "M5 19V9A4 4 0 0 1 9 5H15L19 12";
    for (const { id } of WEIGHTS) {
      const [a, b] = [{ p: d }, { po: out(d) }].map((layers) => rasterize(symbolToString(square(layers), { weight: id }), 960));
      for (const k of ["x0", "y0", "x1", "y1"] as const) expect(Math.abs(b![k] - a![k])).toBeLessThanOrEqual(1);
      expect(Math.abs(a!.n - b!.n) / a!.n).toBeLessThan(0.01);
    }
  });
});

describe("the parts of the drawings", () => {
  it("the arch of a surface is a third of its short side, rounded up to the half grid", () => {
    for (const [w, h, r] of [[17, 15, 5], [14, 18, 5], [17, 14, 5], [14, 10, 3.5], [10.5, 12.5, 3.5], [19, 16, 5.5]] as const) expect(surface(0, 0, w, h)).toContain(`A${r} ${r} `);
  });
  it("a dot keeps its foot, and a disc its centre", () => {
    const ink = (po: string, weight: number) => rasterize(symbolToString(square({ po }), { weight }), 240);
    expect(ink(shard(12, 12), 1).cx).toBeCloseTo(ink(shard(12, 12), 2.4).cx, 1);
    expect(ink(shard(12, 12, "foot"), 2.4).y1).toBeLessThan(ink(shard(12, 12), 2.4).y1);
    for (const weight of [1, 2.4]) expect([ink(disc(12, 12, 1, 0.5), weight).cx, ink(disc(12, 12, 1, 0.5), weight).cy].map((v) => Math.abs(v) < 0.1)).toEqual([true, true]);
  });
});

describe("the drawings", () => {
  it("have the name, tags, collection and direction of the round ones", () => {
    for (const { name, cat, tags, rtl } of SYMBOLS_MIRA) {
      const round = byName[name];
      expect([cat, tags, rtl]).toEqual([round.cat, round.tags, round.rtl]);
    }
    expect(new Set(SYMBOLS_MIRA.map((s) => s.name)).size).toBe(SYMBOLS_MIRA.length);
  });
  for (const symbol of SYMBOLS_MIRA) {
    it(symbol.name, () => {
      for (const { id: weight } of WEIGHTS) for (const shape of SHAPES) {
        const m = rasterize(symbolToString(symbol, { weight, shape }));
        expect(m.n, `${weight} ${shape} empty`).toBeGreaterThan(0);
        expect(m.x0 > 0 && m.y0 > 0 && m.x1 < 95 && m.y1 < 95, `${weight} ${shape} clipped`).toBe(true);
      }
      const { cx, cy } = rasterize(symbolToString(symbol));
      expect(Math.abs(cx), "off centre in x").toBeLessThanOrEqual(0.6);
      expect(Math.abs(cy), "off centre in y").toBeLessThanOrEqual(0.8);
      expect(audit(symbol).filter((d) => d.kind === "clogs")).toEqual([]);
    });
  }
});
