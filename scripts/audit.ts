/** Measures the defects of the drawings on the 24 grid: bun scripts/audit.ts [name…]. Exits 1 when one is found. */
import svgpath from "svgpath";
import { SYMBOLS } from "../src/data.js";
import { symbolToString, WEIGHT_STROKE } from "../src/render.js";
import type { SymbolSource } from "../src/types.js";
import { Resvg } from "@resvg/resvg-js";

type Point = readonly [number, number];
interface Line {
  readonly layer: "p" | "e" | "c";
  readonly points: readonly Point[];
  readonly closed: boolean;
}

export interface Defect {
  readonly symbol: string;
  readonly kind: "sticks out" | "falls short" | "nearly touches" | "clogs" | "margin";
  readonly at: string;
  readonly size: number;
}

const STEP = 0.05;
const STROKE = WEIGHT_STROKE.regular;
const round = (n: number) => Math.round(n * 100) / 100;
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function flatten(layer: Line["layer"], d: string): Line[] {
  const lines: Line[] = [];
  let points: Point[] = [];
  let closed = false;
  const end = () => {
    if (points.length > 1) lines.push({ layer, points, closed });
    points = [];
    closed = false;
  };
  const straight = (a: Point, b: Point) => {
    const n = Math.max(1, Math.ceil(far(a, b) / STEP));
    for (let i = 1; i <= n; i++) points.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  svgpath(d).abs().unshort().unarc().iterate((s, _i, x, y) => {
    const v = s.slice(1) as number[];
    const from: Point = [x, y];
    if (s[0] === "M") {
      end();
      points = [[v[0]!, v[1]!]];
    } else if (s[0] === "Z") {
      straight(points.at(-1)!, points[0]!);
      closed = true;
      const first = points[0]!;
      end();
      points = [first];
    } else if (s[0] === "H") straight(from, [v[0]!, y]);
    else if (s[0] === "V") straight(from, [x, v[0]!]);
    else if (s[0] === "L") straight(from, [v[0]!, v[1]!]);
    else {
      const [a, b, c, e, f, g] = (s[0] === "Q" ? [x + (2 / 3) * (v[0]! - x), y + (2 / 3) * (v[1]! - y), v[2]! + (2 / 3) * (v[0]! - v[2]!), v[3]! + (2 / 3) * (v[1]! - v[3]!), v[2]!, v[3]!] : v) as [number, number, number, number, number, number];
      const n = Math.max(4, Math.ceil((far(from, [a, b]) + far([a, b], [c, e]) + far([c, e], [f, g])) / STEP));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        points.push([u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * f, u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * g]);
      }
    }
  });
  end();
  return lines;
}

const length = (points: readonly Point[]) => points.slice(1).reduce((sum, p, i) => sum + far(points[i]!, p), 0);

/** An end is judged against every other line, and against its own line past its first two units. */
function ends(symbol: SymbolSource, lines: readonly Line[]): Defect[] {
  const found: Defect[] = [];
  for (const line of lines) {
    if (line.closed || length(line.points) < 0.5) continue;
    for (const points of [line.points, [...line.points].reverse()]) {
      const tip = points[0]!;
      let gone = 0;
      const own = points.filter((p, i) => (gone += i ? far(points[i - 1]!, p) : 0) > 2.5);
      const others = [...lines.filter((l) => l !== line && length(l.points) >= 0.5).map((l) => l.points), own].filter((l) => l.length > 1);
      const gap = Math.min(...others.map((l) => Math.min(...l.map((p) => far(p, tip)))));
      if (gap <= 0.08 || gap >= STROKE + 0.5) continue;
      gone = 0;
      let crossing: number | undefined;
      for (let i = 0; i < points.length && gone <= 1.6; i++) {
        if (i) gone += far(points[i - 1]!, points[i]!);
        if (others.some((l) => l.some((p) => far(p, points[i]!) < STEP * 0.75))) {
          crossing = gone;
          break;
        }
      }
      const at = `${round(tip[0])} ${round(tip[1])}`;
      if (crossing !== undefined && crossing > 0.1 && crossing < 1.25) found.push({ symbol: symbol.name, kind: "sticks out", at, size: round(crossing) });
      else if (crossing === undefined && gap < STROKE) found.push({ symbol: symbol.name, kind: "falls short", at, size: round(gap) });
      else if (crossing === undefined) found.push({ symbol: symbol.name, kind: "nearly touches", at, size: round(gap - STROKE) });
    }
  }
  return found;
}

const SCALE = 16;
/** The white areas closed in by the ink: their number, and the area of the smallest in square units. */
function whites(symbol: SymbolSource, weight: "thin" | "regular" | "bold", shape: "outline" | "fill") {
  const size = 24 * SCALE;
  const image = new Resvg(symbolToString(symbol, { weight, shape, size: `${size}px` }).replaceAll("currentColor", "#000"), { font: { loadSystemFonts: false }, fitTo: { mode: "width", value: size } }).render();
  const { pixels, width, height } = image;
  const seen = new Uint8Array(width * height);
  const areas: number[] = [];
  let edge = 0;
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || pixels[start * 4 + 3]! > 127) continue;
    const stack = [start];
    seen[start] = 1;
    let area = 0, open = false;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % width, y = (i / width) | 0;
      area++;
      if (!x || !y || x === width - 1 || y === height - 1) open = true;
      for (const j of [x ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (j < 0 || j >= seen.length || seen[j] || pixels[j * 4 + 3]! > 127) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    if (open) edge++;
    else areas.push(area / SCALE ** 2);
  }
  return { areas, edge };
}

export function audit(symbol: SymbolSource): Defect[] {
  const lines = (["e", "c", "p"] as const).flatMap((layer) => (symbol[layer] ? flatten(layer, symbol[layer]) : []));
  const found = ends(symbol, lines);
  const [xs, ys] = [0, 1].map((k) => lines.flatMap((l) => l.points.map((p) => p[k]!)));
  for (const [axis, all] of [["x", xs!], ["y", ys!]] as const) {
    if (!all.length) continue;
    const over = Math.max(1.75 - Math.min(...all), Math.max(...all) - 22.25);
    if (over > 0.01) found.push({ symbol: symbol.name, kind: "margin", at: axis, size: round(over) });
  }
  for (const shape of ["outline", "fill"] as const) {
    const [thin, bold] = [whites(symbol, "thin", shape), whites(symbol, "bold", shape)];
    const lost = thin.areas.length - bold.areas.length;
    const tiny = whites(symbol, "regular", shape).areas.filter((a) => a < 0.4);
    if (lost > 0) found.push({ symbol: symbol.name, kind: "clogs", at: `${shape}, bold`, size: lost });
    if (tiny.length) found.push({ symbol: symbol.name, kind: "clogs", at: `${shape}, regular`, size: tiny.length });
  }
  return found;
}

if (import.meta.main) {
  const names = process.argv.slice(2);
  const all = SYMBOLS.filter((s) => !names.length || names.includes(s.name)).flatMap(audit);
  for (const d of all) console.log(`${d.symbol.padEnd(34)} ${d.kind.padEnd(15)} ${d.at.padEnd(18)} ${d.size}`);
  console.log(`${all.length} defects in ${new Set(all.map((d) => d.symbol)).size} symbols`);
  process.exit(all.length ? 1 : 0);
}
