/** Measures the five laws of the drawings (CONTRIBUTING.md): bun scripts/audit.ts [name…]; with --fix, moves the line ends it safely can. */
import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import svgpath from "svgpath";
import { SYMBOLS, WORDS } from "../src/data.js";
import { SYMBOLS as ROUND } from "../src/data.round.js";
import { symbolToString, WEIGHT_STROKE } from "../src/render.js";
import type { SymbolShape, SymbolSource, SymbolWeight } from "../src/types.js";

type Point = readonly [number, number];
interface Line {
  /** The subpath as written in the layer, from its M to the next one. */
  readonly text: string;
  readonly points: readonly Point[];
  readonly closed: boolean;
}
interface End {
  readonly line: Line;
  readonly side: "start" | "end";
  readonly target: Point | undefined;
}
export interface Defect {
  readonly symbol: string;
  readonly kind: "sticks out" | "falls short" | "nearly touches" | "clogs" | "margin" | "wrong cut" | "uneven letters" | "off centre";
  readonly at: string;
  readonly size: number;
  readonly end?: End;
}

/** The one law that a symbol cannot hold without losing its drawing: name and kind of defect → reason. */
export const ACCEPTED: Readonly<Record<string, string>> = {
  "textformat uneven letters": "a small letter is lower than its capital",
  "textformat.size uneven letters": "a small letter is lower than its capital",
  "eurosign.circle falls short": "the typeface keeps the white between its two bars the same at every weight, 0.82",
  "exclamationmark.triangle off centre": "a triangle is wide at its base, where the sign stands",
};
export const accepted = (d: Defect): string | undefined => ACCEPTED[`${d.symbol} ${d.kind}`];

const STROKE = WEIGHT_STROKE.regular, BOLD = WEIGHT_STROKE.bold;
const LANDED = 0.08, CLEAR = STROKE + 0.5, CROSSED = 1.25;
const WHITE = 1.33, MIN_FILL_WHITE = 0.4;
const [LOW, HIGH] = [1.75, 22.25];
const CUT = 0.64, SAME = 0.03, BESIDE = 0.2;

const round = (n: number) => Math.round(n * 100) / 100;
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const length = (points: readonly Point[]) => points.slice(1).reduce((sum, p, i) => sum + far(points[i]!, p), 0);

/** A path at one stroke width: its numbers written [a k] are a + k·sw. */
const atWidth = (d: string, sw: number): string => d.replace(/\[(\S+) ([^\]]+)\]/g, (_, a, k) => String(round(+a + k * sw)));

const subpaths = (d: string): string[] => d.match(/[Mm][^Mm]*/g) ?? [];

/** The subpaths of a layer, flattened. */
function linesOf(d: string): Line[] {
  const texts = subpaths(d);
  const lines: { text: string; points: Point[]; closed: boolean }[] = [];
  svgpath(d).abs().unshort().unarc().iterate((s, _i, x, y) => {
    const v = s.slice(1) as number[];
    if (s[0] === "M") return void lines.push({ text: texts[lines.length]!, points: [[v[0]!, v[1]!]], closed: false });
    const { points } = lines.at(-1)!;
    if (s[0] === "Z") {
      lines.at(-1)!.closed = true;
      points.push(points[0]!);
    } else if (s[0] === "H") points.push([v[0]!, y]);
    else if (s[0] === "V") points.push([x, v[0]!]);
    else if (s[0] === "L") points.push([v[0]!, v[1]!]);
    else {
      const from: Point = [x, y], to: Point = [v.at(-2)!, v.at(-1)!], a: Point = [v[0]!, v[1]!];
      const b: Point = s[0] === "Q" ? a : [v[2]!, v[3]!];
      const n = Math.max(4, Math.ceil((far(from, a) + far(a, b) + far(b, to)) / 0.1));
      for (let i = 1; i <= n; i++) {
        const t = i / n, ab = between(a, b, t);
        const [p, q] = s[0] === "Q" ? [between(from, a, t), between(a, to, t)] : [between(between(from, a, t), ab, t), between(ab, between(b, to, t), t)];
        points.push(between(p, q, t));
      }
    }
  });
  return lines;
}

/** The centre line of an outlined stroke: drawn at no width, its outline goes along it and comes back, from whichever corner it starts. */
function folded(line: Line): Line {
  const around = line.points.slice(0, -1), n = around.length, at = (i: number) => around[i % n]!;
  const start = around.findIndex((_, s) => around.every((_, i) => far(at(s + i), at(s + n - 1 - i)) < 0.02));
  return start < 0 ? line : { ...line, points: around.map((_, i) => at(start + i)).slice(0, n / 2), closed: false };
}

function nearest(points: readonly Point[], p: Point): { gap: number; at: Point } {
  let best = { gap: Infinity, at: p };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!, size = far(a, b) ** 2;
    const t = size ? Math.min(1, Math.max(0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / size)) : 0;
    const at = between(a, b, t), gap = far(p, at);
    if (gap < best.gap) best = { gap, at };
  }
  return best;
}

/**
 * Follows a line from its tip for as long as it comes closer to the other one: where they meet, and after which length.
 * `leaves` is where a line leaves its own tip: it always goes through there, so that is no meeting.
 */
function meeting(points: readonly Point[], other: readonly Point[], gap: number, leaves?: Point): { after: number; at: Point } | undefined {
  let gone = 0;
  for (let i = 1; i < points.length; i++) {
    const size = far(points[i - 1]!, points[i]!), n = Math.ceil(size / 0.05);
    for (let k = 1; k <= n; k++) {
      const near = nearest(other, between(points[i - 1]!, points[i]!, k / n));
      if (near.gap < 0.04 && !(leaves && far(near.at, leaves) < 0.25)) return { after: gone + (size * k) / n, at: near.at };
      if (near.gap > gap + 0.25) return undefined;
    }
    gone += size;
  }
  return undefined;
}

/** Where a tip that falls short should land: straight ahead within 1.5, else on the nearest point. */
function landing(points: readonly Point[], other: readonly Point[]): Point {
  const tip = points[0]!, back = points.find((p) => far(p, tip) > 0.05)!, size = far(tip, back);
  for (let step = 0.01; step <= 1.5; step += 0.01) {
    const ahead = between(back, tip, 1 + step / size), near = nearest(other, ahead);
    if (near.gap < 0.006) return ahead;
  }
  return nearest(other, tip).at;
}

/** Law 1: an end lands on the line it aims at, crosses it on purpose, or stays clear of it. */
function ends(symbol: string, lines: readonly Line[]): Defect[] {
  const long = lines.filter((l) => length(l.points) >= 0.5);
  const found: Defect[] = [];
  for (const line of long.filter((l) => !l.closed)) {
    for (const side of ["start", "end"] as const) {
      const points = side === "start" ? line.points : [...line.points].reverse();
      const tip = points[0]!, left = points.findIndex((p) => far(p, tip) >= CLEAR);
      const own = left < 0 ? [] : points.slice(left), others = [...long.filter((l) => l !== line).map((l) => l.points), own];
      const near = others.map((other) => ({ other, gap: nearest(other, tip).gap }));
      if (near.some(({ gap }) => gap <= LANDED)) continue;
      const meets = (other: readonly Point[], gap: number) => (other === own ? meeting(points.slice(0, left + 1), own, gap, own[0]) : meeting(points, other, gap));
      const bad = near.filter(({ gap }) => gap < CLEAR).map(({ other, gap }) => ({ other, gap, met: meets(other, gap) })).filter(({ met }) => !met || met.after < CROSSED);
      const worst = bad.sort((a, b) => a.gap - b.gap)[0];
      if (!worst) continue;
      const { other, gap, met } = worst, at = tip.map(round).join(" ");
      if (met) found.push({ symbol, kind: "sticks out", at, size: round(met.after), end: { line, side, target: met.at } });
      else if (gap < STROKE) found.push({ symbol, kind: "falls short", at, size: round(gap), end: { line, side, target: landing(points, other) } });
      else found.push({ symbol, kind: "nearly touches", at, size: round(gap - STROKE) });
    }
  }
  return found;
}

const SCALE = 16, SIZE = 24 * SCALE;
/** The ink of a variant, one byte a pixel. */
function ink(symbol: SymbolSource, weight: SymbolWeight, shape: SymbolShape): Uint8Array {
  const svg = symbolToString(symbol, { weight, shape, size: `${SIZE}px` }).replaceAll("currentColor", "#000");
  const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false }, fitTo: { mode: "width", value: SIZE } }).render();
  const image = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < image.length; i++) image[i] = pixels[i * 4 + 3]! > 127 ? 1 : 0;
  return image;
}

const AROUND = [-SIZE - 1, -SIZE, -SIZE + 1, -1, 1, SIZE - 1, SIZE, SIZE + 1];
/** The white areas closed in by the ink, each as the list of its pixels; two pixels that touch by a corner are one area. */
function closedAreas(image: Uint8Array): number[][] {
  const seen = image.slice(), closed: number[][] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    const area = [start];
    let open = false;
    seen[start] = 1;
    for (let k = 0; k < area.length; k++) {
      const i = area[k]!, x = i % SIZE;
      if (!x || x === SIZE - 1 || i < SIZE || i >= seen.length - SIZE) open = true;
      for (const j of AROUND.map((by) => i + by)) if (seen[j] === 0) area.push(j), (seen[j] = 1);
    }
    if (!open) closed.push(area);
  }
  return closed;
}

function middle(area: readonly number[]): string {
  const mean = (of: (i: number) => number) => (area.reduce((sum, i) => sum + of(i), 0) / area.length / SCALE).toFixed(1);
  return `${mean((i) => i % SIZE)} ${mean((i) => Math.floor(i / SIZE))}`;
}

/** A disc in a white: its centre, and the distance from there to the nearest line. */
interface White {
  readonly at: Point;
  readonly gap: number;
}

/** A disc of an area that is large enough, or else the largest one. Moving by `h` changes the distance by `h` at most, so a pixel too far below the best is dropped. */
function largestDisc(area: readonly number[], gapAt: (p: Point) => number): White {
  const disc = (at: Point): White => ({ at, gap: gapAt(at) });
  const pixel = (i: number) => disc([((i % SIZE) + 0.5) / SCALE, (Math.floor(i / SIZE) + 0.5) / SCALE]);
  const larger = (x: White, y: White) => (y.gap > x.gap ? y : x);
  const every = Math.ceil(area.length / 300);
  let best = area.filter((_, k) => k % every === 0).map(pixel).reduce(larger);
  if (best.gap >= WHITE + 0.01) return best;
  let cells = area.map(pixel);
  for (let half = 0.5 / SCALE; half > 0.0005; half /= 2) {
    best = cells.reduce(larger, best);
    cells = cells.filter(({ gap }) => gap + half * Math.SQRT2 > best.gap)
      .flatMap(({ at: [x, y] }) => [-half / 2, half / 2].flatMap((dx) => [-half / 2, half / 2].map((dy) => disc([x + dx, y + dy]))));
  }
  return cells.reduce(larger, best);
}

/**
 * The whites closed in Thin, then the ones that close on the way to Regular. An outlined part has no centre line that
 * tells its ink (a cut end, a dot): it counts by its edge in Bold, and a square drawing only where Bold leaves white,
 * since a mitred corner reaches further than its line.
 */
export function whites(symbol: SymbolSource): White[] {
  const lines = centres(symbol), edges = [symbol.co, symbol.po].flatMap((d) => (d ? linesOf(atWidth(d, BOLD)) : []));
  const gapAt = (p: Point) => Math.min(...lines.map((l) => nearest(l.points, p).gap), ...edges.map((l) => nearest(l.points, p).gap + BOLD / 2));
  const bold = symbol.sq ? ink(symbol, "bold", "outline") : undefined;
  const thin = closedAreas(ink(symbol, "thin", "outline")), known = new Set(thin.flat());
  const late = closedAreas(ink(symbol, "regular", "outline")).filter((area) => !area.some((i) => known.has(i)));
  return [...thin, ...late].map((area) => {
    const left = bold ? area.filter((i) => !bold[i]) : area;
    return left.length ? largestDisc(left, gapAt) : { ...largestDisc(area, gapAt), gap: 0 };
  });
}

/** Law 2: the largest disc of a closed white has its centre at WHITE from every line, or more; none is a pinhole in the fill. */
function clogs(symbol: SymbolSource): Defect[] {
  const defect = (at: string, size: number): Defect => ({ symbol: symbol.name, kind: "clogs", at, size: round(size) });
  const tight = whites(symbol).filter(({ gap }) => gap < WHITE).map(({ at, gap }) => defect(`${at.map((v) => v.toFixed(1)).join(" ")} outline`, gap));
  const pinholes = closedAreas(ink(symbol, "regular", "fill")).filter((area) => area.length < MIN_FILL_WHITE * SCALE ** 2).map((area) => defect(`${middle(area)} regular fill`, area.length / SCALE ** 2));
  return [...tight, ...pinholes];
}

/** Law 3: the centre lines keep the margins. */
function margins(symbol: string, lines: readonly Line[]): Defect[] {
  return (["x", "y"] as const).flatMap((axis, k) => {
    const all = lines.flatMap((l) => l.points.map((p) => p[k]!));
    const over = Math.max(LOW - Math.min(...all), Math.max(...all) - HIGH);
    return over > 0.01 ? [{ symbol, kind: "margin" as const, at: axis, size: round(over) }] : [];
  });
}

/** A corner of an outline: where it is at no stroke width, and what it moves by for each unit of it. */
interface Corner {
  readonly at: Point;
  readonly by: Point;
  readonly arc: boolean;
}

function corners(outline: string): Corner[] {
  const found: Corner[] = [];
  for (const [, command, args] of outline.matchAll(/([MLHVA])([^MLHVAz]*)/g)) {
    const n = (args!.match(/\[[^\]]+\]|-?(?:\d*\.)?\d+/g) ?? []).map((t) => (t[0] === "[" ? (t.slice(1, -1).split(" ").map(Number) as [number, number]) : ([Number(t), 0] as const)));
    for (let i = command === "A" ? 5 : 0; i < n.length; i += command === "H" || command === "V" ? 1 : 2) {
      const last = found.at(-1), x = command === "V" ? ([last!.at[0], last!.by[0]] as const) : n[i]!, y = command === "H" ? ([last!.at[1], last!.by[1]] as const) : n[command === "V" ? i : i + 1]!;
      found.push({ at: [x[0], y[0]], by: [x[1], y[1]], arc: command === "A" });
    }
  }
  return found;
}

/** Law 4: the end of an upright or of a bar is square, or its cut goes back by CUT × the thickness. */
function cuts(symbol: SymbolSource): Defect[] {
  return [symbol.co, symbol.po].flatMap((d) => subpaths(d ?? "")).flatMap((outline) => {
    const all = corners(outline), next = (i: number) => all[(i + all.length) % all.length]!;
    return all.flatMap((p, i) => {
      const q = next(i + 1), from = next(i - 1), to = next(i + 2);
      if (far(p.at, q.at) > 0.001 || p.arc || to.arc) return [];
      const along: Point = [p.at[0] - from.at[0], p.at[1] - from.at[1]], back: Point = [q.at[0] - to.at[0], q.at[1] - to.at[1]];
      const upright = Math.abs(along[0]) < 0.001 && Math.abs(back[0]) < 0.001 && along[1] * back[1] > 0, level = Math.abs(along[1]) < 0.001 && Math.abs(back[1]) < 0.001 && along[0] * back[0] > 0;
      if (!upright && !level) return [];
      const edge = [Math.abs(q.by[0] - p.by[0]), Math.abs(q.by[1] - p.by[1])] as const, size = upright ? edge[1] / edge[0] : edge[0] / edge[1];
      return size < 0.01 || Math.abs(size - CUT) < 0.01 ? [] : [{ symbol: symbol.name, kind: "wrong cut" as const, at: p.at.map(round).join(" "), size: round(size) }];
    });
  });
}

const spread = (n: readonly number[]) => Math.max(...n) - Math.min(...n);
/** What the ink of an outline covers along x or y. */
function reach(outline: string, sw: number, axis: 0 | 1): readonly [number, number] {
  const n = linesOf(atWidth(outline, sw)).flatMap((l) => l.points.map((p) => p[axis]));
  return [Math.min(...n), Math.max(...n)];
}

/**
 * Law 5: the letters of a label have one head and one foot, and a label alone in its frame has its ink in the middle.
 * It reads the edges of the ink: a stem and a bar that end on one centre line look level there, and are half a stroke apart.
 */
function labels(symbol: SymbolSource): Defect[] {
  const layer = symbol.co ?? symbol.po ?? "", words = [...WORDS].filter(([outline]) => layer.includes(outline));
  const alone = words.length === 1 && words[0]![0] === layer && !symbol.p && !symbol.c;
  const worst = (kind: Defect["kind"], at: string, limit: number, sizes: readonly number[]): Defect[] => (Math.max(0, ...sizes) > limit ? [{ symbol: symbol.name, kind, at, size: round(Math.max(...sizes)) }] : []);
  const ends = [WEIGHT_STROKE.thin, BOLD].map((sw) => words.map(([, letters]) => letters.map((letter) => reach(letter, sw, 1))));
  const middle = (axis: 0 | 1) => (symbol.e ? reach(symbol.e, 0, axis).reduce((a, b) => a + b) / 2 : 12);
  const aside = (axis: 0 | 1) => (alone ? [WEIGHT_STROKE.thin, BOLD].map((sw) => Math.abs(reach(layer, sw, axis).reduce((a, b) => a + b) / 2 - middle(axis))) : []);
  return [
    ...worst("uneven letters", "head", SAME, ends.flatMap((all) => all.map((word) => spread(word.map(([top]) => top))))),
    ...worst("uneven letters", "foot", SAME, ends.flatMap((all) => all.map((word) => spread(word.map(([, low]) => low))))),
    ...worst("uneven letters", "height", SAME, words.length ? ends.map((all) => spread(all.flat().map(([top, low]) => low - top))) : []),
    ...worst("off centre", "x", BESIDE, aside(0)),
    ...worst("off centre", "y", SAME, aside(1)),
  ];
}

const centres = (symbol: SymbolSource) => [symbol.e, symbol.c, symbol.p].flatMap((d) => (d ? linesOf(atWidth(d, STROKE)) : []));
const strokes = (symbol: SymbolSource) => [...centres(symbol), ...[symbol.co, symbol.po].flatMap((d) => (d ? linesOf(atWidth(d, 0)).map(folded) : []))];

export function audit(symbol: SymbolSource): Defect[] {
  const lines = strokes(symbol);
  return [...ends(symbol.name, lines), ...clogs(symbol), ...margins(symbol.name, lines), ...cuts(symbol), ...labels(symbol)];
}

const DATA = new URL("../src/data.ts", import.meta.url);
const ARITY: Readonly<Record<string, number>> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7 };

/** The subpath with one end moved and nothing else, by its numbers only; undefined when its commands cannot say it. */
function moved(text: string, side: End["side"], to: Point): string | undefined {
  const numbers = [...text.matchAll(/([a-z])|-?(?:\d*\.\d+|\d+)/gi)].reduce<{ command: string; value: number; index: number; size: number }[]>((all, m) => {
    const command = m[1] ?? all.at(-1)!.command;
    return [...all, { command, value: m[1] ? NaN : Number(m[0]), index: m.index, size: m[0].length }];
  }, []).filter((n) => !Number.isNaN(n.value));
  const line = linesOf(text)[0]!, tip = side === "start" ? line.points[0]! : line.points.at(-1)!;
  const by = [to[0] - tip[0], to[1] - tip[1]] as const;
  const edits = new Map<number, number>();
  const shift = (at: number, amount: number) => edits.set(at, numbers[at]!.value + amount);

  const at = side === "start" ? 2 : numbers.length - ARITY[numbers.at(-1)!.command.toLowerCase()]!;
  const { command } = numbers[at]!, name = command.toLowerCase(), arity = ARITY[name]!;
  if ((name === "h" && Math.abs(by[1]) > 0.005) || (name === "v" && Math.abs(by[0]) > 0.005)) return undefined;
  const sign = side === "start" ? -1 : 1;
  if (side === "start") shift(0, by[0]), shift(1, by[1]);
  if (side === "end" || command === name) {
    if (name === "h") shift(at, sign * by[0]);
    else if (name === "v") shift(at, sign * by[1]);
    else {
      const first = side === "start" && name !== "a" ? 0 : name === "c" || name === "s" ? arity - 4 : arity - 2;
      for (let k = first; k < arity; k++) shift(at + k, sign * by[(arity - k) % 2]!);
    }
  }
  return [...edits].sort(([a], [b]) => b - a).reduce((out, [k, value]) => {
    const { index, size } = numbers[k]!, before = out.slice(0, index), after = out.slice(index + size), shown = `${round(value)}`;
    return `${before}${/[\d.]$/.test(before) && !shown.startsWith("-") ? " " : ""}${shown}${after.startsWith(".") ? " " : ""}${after}`;
  }, text);
}

/** Replaces a subpath in the entry of its symbol, else in the one constant that holds it. */
function replaced(source: string, name: string, from: string, to: string): { source: string; shared: boolean } | undefined {
  const whole = new RegExp(`${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[M"\`$])`, "g");
  const start = source.indexOf(`{ name: "${name}"`), end = source.indexOf("\n", start), own = source.slice(start, end);
  if (own.match(whole)) return { source: source.slice(0, start) + own.replace(whole, () => to) + source.slice(end), shared: false };
  const list = source.indexOf("const DRAWINGS"), constants = source.slice(0, list);
  return constants.match(whole)?.length === 1 ? { source: constants.replace(whole, () => to) + source.slice(list), shared: true } : undefined;
}

const LAYERS = ["p", "e", "c", "pf"] as const;
const holds = (symbol: SymbolSource, text: string) => LAYERS.some((layer) => subpaths(symbol[layer] ?? "").includes(text));
const patched = (symbol: SymbolSource, from: string, to: string): SymbolSource =>
  LAYERS.reduce((s, layer) => (s[layer] ? { ...s, [layer]: subpaths(s[layer]!).map((text) => (text === from ? to : text)).join("") || s[layer]! } : s), symbol);

/** Moves the ends that can be moved safely: every symbol that holds the line gains, and the line keeps most of its length. */
function fix(symbols: readonly SymbolSource[]): void {
  const judge = (s: SymbolSource) => ends(s.name, strokes(s));
  const size = (text: string) => length(linesOf(text)[0]!.points);
  const shared: [string, string][] = [];
  let source = readFileSync(DATA, "utf8");
  for (const drawn of symbols) {
    let symbol = shared.reduce((s, [from, to]) => patched(s, from, to), drawn);
    for (const { at } of judge(symbol)) {
      const defect = judge(symbol).find((d) => d.at === at);
      if (!defect) continue;
      const { line, side, target } = defect.end ?? {};
      const better = target && moved(line!.text, side!, target);
      const next = better && size(better) > 0.6 * size(line!.text) ? replaced(source, symbol.name, line!.text, better) : undefined;
      const after = better ? patched(symbol, line!.text, better) : symbol;
      const holders = next?.shared ? SYMBOLS.filter((s) => holds(s, line!.text)) : [];
      const gains = (from: SymbolSource, into: SymbolSource) => judge(into).length < judge(from).length;
      const done = next && gains(symbol, after) && holders.every((s) => gains(s, patched(s, line!.text, better!)));
      if (done) {
        ({ source } = next);
        symbol = after;
        if (next.shared) shared.push([line!.text, better!]);
      }
      console.log(`${symbol.name.padEnd(34)} ${defect.kind.padEnd(15)} ${at.padEnd(14)} ${done ? `${line!.text} → ${better}` : "by hand"}`);
    }
  }
  writeFileSync(DATA, source);
}

if (import.meta.main) {
  const names = process.argv.slice(2).filter((a) => a !== "--fix");
  const chosen = (set: readonly SymbolSource[]) => set.filter((s) => (names.length ? names.includes(s.name) : true));
  if (process.argv.includes("--fix")) fix(chosen(SYMBOLS));
  else {
    const round = chosen(ROUND).flatMap(audit).map((d) => ({ ...d, symbol: `${d.symbol} (round)` }));
    const all = [...chosen(SYMBOLS).flatMap(audit), ...round], open = all.filter((d) => !accepted(d));
    for (const d of all) console.log(`${d.symbol.padEnd(34)} ${d.kind.padEnd(15)} ${d.at.padEnd(26)} ${`${d.size}`.padEnd(6)} ${accepted(d) ? `accepted: ${accepted(d)}` : ""}`.trimEnd());
    console.log(`${open.length} defects in ${new Set(open.map((d) => d.symbol)).size} symbols, ${all.length - open.length} accepted`);
    process.exit(open.length ? 1 : 0);
  }
}
