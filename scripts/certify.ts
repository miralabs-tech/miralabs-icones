/**
 * Writes the drawings and a certificate for each of them, read by the proved checker (proofs/README.md):
 * bun scripts/certify.ts <out.txt>, for the default drawings, then the round ones. It gives the strokes only, and
 * counts for each symbol what it leaves out.
 * Nothing here is trusted to be right: a wrong certificate is refused.
 */
import { writeFileSync } from "node:fs";
import svgpath from "svgpath";
import { SYMBOLS } from "../src/data.js";
import { SYMBOLS as ROUND } from "../src/data.round.js";
import type { SymbolSource } from "../src/types.js";
import { whites } from "./audit.js";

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

/** The way a line goes at one end of a piece: a segment has its handles on its two ends. */
function heading([a, b, c, d]: Piece, end: "start" | "stop"): number {
  const all = end === "start" ? [a, b, c, d] : [d, c, b, a], from = all[0]!, to = all.find((p) => far(p, from) > 1) ?? from;
  const turn = end === "start" ? 1 : -1;
  return Math.atan2(turn * (to[1] - from[1]), turn * (to[0] - from[0]));
}

/** The corners of a line, where a mitred join adds a point that the proof does not know. */
function corners(line: Line): number {
  const closed = far(line[0]![0], line.at(-1)![3]) === 0;
  return line.filter((piece, i) => {
    const next = line[i + 1] ?? (closed ? line[0] : undefined);
    if (!next) return false;
    const turn = Math.abs(heading(next, "start") - heading(piece, "stop"));
    return Math.min(turn, 2 * Math.PI - turn) > Math.PI / 180;
  }).length;
}

const subpaths = (d = ""): string[] => d.match(/[Mm][^Mm]*/g) ?? [];

/** One row: the name, what the checker is not given, the lines, a point in each white, and what proves each end. */
function certify(symbol: SymbolSource, set: string): string {
  const layers = [symbol.e, symbol.c, symbol.p].flatMap((d) => d ?? []), weighted = layers.flatMap(subpaths).filter((d) => d.includes("["));
  const lines = layers.map((d) => weighted.reduce((rest, w) => rest.replace(w, ""), d)).flatMap(linesOf);
  const unread = [
    symbol.sq ? lines.reduce((sum, line) => sum + corners(line), 0) : 0,
    [symbol.po, symbol.co].flatMap(subpaths).length,
    subpaths(symbol.f).length,
    weighted.length,
  ];
  const spots = whites(symbol).map(({ at }) => grid(...at));
  const proofs = lines.flatMap((line, i) => {
    const others = lines.filter((_, k) => k !== i);
    return far(line[0]![0], line.at(-1)![3]) ? [endProof(line, others), endProof(flip(line), others)] : [MISSING, MISSING];
  });
  return [`${symbol.name}${set}`, ...unread, lines.length, ...lines.flatMap((line) => [line.length, ...line.flat(2)]), spots.length, ...spots.flat(), ...proofs].join(" ");
}

const [out] = process.argv.slice(2);
if (!out) throw new Error("usage: bun scripts/certify.ts <out.txt>");
writeFileSync(out, `${[...SYMBOLS.map((s) => certify(s, "")), ...ROUND.map((s) => certify(s, "/round"))].join("\n")}\n`);
