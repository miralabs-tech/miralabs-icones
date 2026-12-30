/**
 * Writes the drawings and a certificate for each of them, read by the proved checker (proofs/README.md):
 * bun scripts/certify.ts <out.txt> [data.ts]
 * Nothing here is trusted to be right: a wrong certificate is refused.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import svgpath from "svgpath";
import { symbolToString } from "../src/render.js";
import type { SymbolSource, SymbolWeight } from "../src/types.js";

/** In ten-thousandths of a unit, whole numbers only. */
type Point = readonly [number, number];
/** Start, two handles, stop; a segment has its handles on its two ends. */
type Piece = readonly [Point, Point, Point, Point];
type Line = readonly Piece[];
/** A place on a line: piece number, then 4096ths of its parameter. */
type Place = readonly [number, number];

const UNIT = 10000, STEPS = 4096;
const LANDED = 0.08 * UNIT, CLEAR = 1.99 * UNIT, CROSSED = 1.25 * UNIT, STRAY = 0.25 * UNIT;

const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const grid = (x: number, y: number): Point => [Math.round(x * UNIT), Math.round(y * UNIT)];

function linesOf(d: string): Line[] {
  const lines: Piece[][] = [];
  let at: Point = [0, 0], first = at;
  const segment = (to: Point) => {
    if (far(at, to) > 0) lines.at(-1)!.push([at, at, to, to]);
    at = to;
  };
  svgpath(d).abs().unshort().unarc().iterate((s, _i, x, y) => {
    const command = s[0], v = s.slice(1) as number[];
    if (command === "M") {
      lines.push([]);
      at = first = grid(v[0]!, v[1]!);
    } else if (command === "Z") segment(first);
    else if (command === "H") segment(grid(v[0]!, y));
    else if (command === "V") segment(grid(x, v[0]!));
    else if (command === "L") segment(grid(v[0]!, v[1]!));
    else {
      const to = grid(v.at(-2)!, v.at(-1)!), third = (p: number, q: number) => p + (2 / 3) * (q - p);
      const [a, b] = command === "Q"
        ? [grid(third(x, v[0]!), third(y, v[1]!)), grid(third(v[2]!, v[0]!), third(v[3]!, v[1]!))]
        : [grid(v[0]!, v[1]!), grid(v[2]!, v[3]!)];
      lines.at(-1)!.push([at, a, b, to]);
      at = to;
    }
  });
  return lines.filter((line) => line.length);
}

function pointAt(line: Line, [piece, step]: Place): Point {
  const t = step / STEPS, u = 1 - t, [a, b, c, d] = line[piece]!;
  const on = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  return [on(0), on(1)];
}

const COARSE = STEPS / 64;
/** The place of a line closest to a point, from the place `from` on. */
function nearest(line: Line, p: Point, from: Place = [0, 0]): { gap: number; at: Place } {
  let best = { gap: Infinity, at: from };
  const look = (piece: number, step: number) => {
    const gap = far(p, pointAt(line, [piece, step]));
    if (gap < best.gap) best = { gap, at: [piece, step] };
  };
  for (let piece = from[0]; piece < line.length; piece++) {
    const low = piece === from[0] ? from[1] : 0;
    for (let step = low; step < STEPS; step += COARSE) look(piece, step);
    look(piece, STEPS);
  }
  for (let by = COARSE / 2; by >= 1; by /= 2) {
    const [piece, step] = best.at, low = piece === from[0] ? from[1] : 0;
    look(piece, Math.max(low, step - by));
    look(piece, Math.min(STEPS, step + by));
  }
  return best;
}

const flip = (line: Line): Line => line.map(([a, b, c, d]): Piece => [d, c, b, a]).reverse();

/** The first place of a line that is CLEAR of its start. */
function exit(line: Line): Place | undefined {
  for (let piece = 0; piece < line.length; piece++)
    for (let step = 0; step <= STEPS; step++) if (far(line[0]![0], pointAt(line, [piece, step])) >= CLEAR + 0.01) return [piece, step];
  return undefined;
}

/** Follows a line from its start to where it meets the other one, for as long as it does not stray from it. */
function crossing(line: Line, other: Line, leaves: Place | undefined): string | undefined {
  const tip = line[0]![0], { gap } = nearest(other, tip, leaves);
  const comesBack = (there: Place) => !leaves || far(pointAt(line, leaves), pointAt(other, there)) >= STRAY;
  let met: Point | undefined;
  for (let piece = 0; piece < line.length; piece++) {
    for (let step = 0; step <= STEPS; step += COARSE / 16) {
      if (leaves && (piece > leaves[0] || (piece === leaves[0] && step >= leaves[1]))) return undefined;
      const here = pointAt(line, [piece, step]), near = nearest(other, here, leaves);
      if (near.gap > gap + STRAY || (met && far(met, here) > LANDED)) return undefined;
      if (near.gap > LANDED / 2 || !comesBack(near.at)) continue;
      met ??= here;
      if (far(tip, here) >= CROSSED) return `1 ${piece} ${step} ${near.at.join(" ")} ${Math.floor(gap + STRAY) - 1}`;
    }
  }
  return undefined;
}

const MISSING = "0";
/** What proves that the start of a line is lawful. */
function endProof(line: Line, others: readonly Line[]): string {
  const tip = line[0]![0], near = others.map((other) => nearest(other, tip));
  const landed = near.reduce((best, { gap }, i) => (gap < (near[best]?.gap ?? Infinity) ? i : best), 0);
  if ((near[landed]?.gap ?? Infinity) <= LANDED) return `1 ${landed} ${near[landed]!.at.join(" ")}`;
  const leaves = exit(line);
  const own = leaves && nearest(line, tip, leaves);
  if (own && own.gap <= LANDED) return `2 ${leaves.join(" ")} ${own.at.join(" ")}`;
  const answer = (gap: number, other: Line, from?: Place) => (gap >= CLEAR ? "0" : crossing(line, other, from));
  const answers = [own ? answer(own.gap, line, leaves) : "0", ...others.map((other, i) => answer(near[i]!.gap, other))];
  if (answers.includes(undefined)) return MISSING;
  return `3 ${leaves ? `1 ${leaves.join(" ")}` : "0"} ${answers.join(" ")}`;
}

const SCALE = 16, SIZE = 24 * SCALE;
const pixelOf = ([x, y]: Point) => Math.floor((y * SCALE) / UNIT) * SIZE + Math.floor((x * SCALE) / UNIT);

/** The white areas closed in by the ink, each as the set of its pixels; two pixels that touch by a corner are one area. */
function closedAreas(symbol: SymbolSource, weight: SymbolWeight): Set<number>[] {
  const svg = symbolToString(symbol, { weight, size: `${SIZE}px` }).replaceAll("currentColor", "#000");
  const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false }, fitTo: { mode: "width", value: SIZE } }).render();
  const seen = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (pixels[i * 4 + 3]! > 127 ? 1 : 0));
  const closed: Set<number>[] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    const area = [start];
    let open = false;
    seen[start] = 1;
    for (let k = 0; k < area.length; k++) {
      const i = area[k]!, x = i % SIZE;
      if (!x || x === SIZE - 1 || i < SIZE || i >= seen.length - SIZE) open = true;
      for (const j of [i - SIZE - 1, i - SIZE, i - SIZE + 1, i - 1, i + 1, i + SIZE - 1, i + SIZE, i + SIZE + 1]) if (seen[j] === 0) area.push(j), (seen[j] = 1);
    }
    if (!open) closed.push(new Set(area));
  }
  return closed;
}

/** The point of an area farthest from every line. */
function middle(area: ReadonlySet<number>, lines: readonly Line[]): Point {
  const samples = lines.flatMap((line) => line.flatMap((_, piece) => Array.from({ length: 17 }, (_, i) => pointAt(line, [piece, i * 4 * COARSE]))));
  const rough = (p: Point) => samples.reduce((least, s) => Math.min(least, far(p, s)), Infinity);
  const exact = (p: Point) => Math.min(...lines.map((line) => nearest(line, p).gap));
  const every = Math.ceil(area.size / 500);
  const start = [...area].filter((_, k) => k % every === 0).map((i) => grid(((i % SIZE) + 0.5) / SCALE, (Math.floor(i / SIZE) + 0.5) / SCALE))
    .map((at) => ({ at, gap: rough(at) })).reduce((a, b) => (b.gap > a.gap ? b : a));
  let best = { at: start.at, gap: exact(start.at) };
  for (let by = UNIT / SCALE; by >= 1; by = Math.floor(by / 2))
    for (let moved = true; moved; ) {
      const { at: [x, y], gap: before } = best;
      for (const dx of [-by, 0, by]) for (const dy of [-by, 0, by]) {
        const at: Point = [x + dx, y + dy], gap = area.has(pixelOf(at)) ? exact(at) : -1;
        if (gap > best.gap) best = { at, gap };
      }
      moved = best.gap > before;
    }
  return best.at;
}

/** A point in each white closed in Thin, then in each one that closes on the way to Regular. */
function whites(symbol: SymbolSource, lines: readonly Line[]): Point[] {
  const found = closedAreas(symbol, "thin").map((area) => middle(area, lines));
  const late = closedAreas(symbol, "regular").filter((area) => !found.some((p) => area.has(pixelOf(p))));
  return [...found, ...late.map((area) => middle(area, lines))];
}

function certify(symbol: SymbolSource): string {
  const lines = [symbol.e, symbol.c, symbol.p].flatMap((d) => (d ? linesOf(d) : []));
  const spots = whites(symbol, lines);
  const proofs = lines.flatMap((line, i) => {
    const others = lines.filter((_, k) => k !== i);
    return far(line[0]![0], line.at(-1)![3]) ? [endProof(line, others), endProof(flip(line), others)] : [MISSING, MISSING];
  });
  return [symbol.name, lines.length, ...lines.flatMap((line) => [line.length, ...line.flat(2)]), spots.length, ...spots.flat(), ...proofs].join(" ");
}

const [out, data = "src/data.ts"] = process.argv.slice(2);
if (!out) throw new Error("usage: bun scripts/certify.ts <out.txt> [data.ts]");
const { SYMBOLS } = (await import(pathToFileURL(resolve(data)).href)) as { SYMBOLS: readonly SymbolSource[] };
writeFileSync(out, `${SYMBOLS.map(certify).join("\n")}\n`);
