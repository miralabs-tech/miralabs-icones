// The drawings that take the shapes of Mira Sans: square ends and corners, one true arch, one cut slope.
// Same names and same layers as src/data.ts, drawn on the same 24 grid. Not exported by the package yet.

import type { SymbolData, SymbolName, SymbolSource } from "./types.js";
import { byName, circle } from "./data.js";

/** The one cut of Mira Sans: it runs along (1, -SLOPE), rising to the right. */
const SLOPE = 0.64;

type Point = readonly [x: number, y: number];
interface Segment { from: Point; to: Point; start: Point; end: Point; arc?: { r: number; large: number; turn: 1 | -1 } }

const trim = (n: number, digits: number): string => String(+n.toFixed(digits)).replace(/^(-?)0\./, "$1.");
/** A number of a path that follows the stroke width: a + k·sw. */
const lin = (a: number, k: number): string => (Math.abs(k) < 0.0005 ? trim(a, 3) : `[${trim(a, 3)} ${trim(k, 3)}]`);

function lines(d: string): Segment[][] {
  const all: Segment[][] = [];
  let at: Point = [0, 0];
  for (const [, cmd, args] of d.matchAll(/([MLHVA])([^MLHVA]*)/g)) {
    const n = args.trim().split(/[\s,]+/).map(Number);
    if (cmd === "M") {
      at = [n[0], n[1]];
      all.push([]);
    } else if (cmd === "A") {
      const [r, , , large, sweep, x, y] = n;
      const dx = x - at[0], dy = y - at[1], chord = Math.hypot(dx, dy), turn = sweep ? 1 : -1;
      if (chord > 1.95 * r) throw new Error(`write a half turn as two quarters: a rounded radius moves its centre, in ${d}`);
      const rise = Math.sqrt(r * r - (chord * chord) / 4) * (large === sweep ? -1 : 1);
      const cx = (at[0] + x) / 2 - (dy / chord) * rise, cy = (at[1] + y) / 2 + (dx / chord) * rise;
      const tangent = (p: Point): Point => [(-turn * (p[1] - cy)) / r, (turn * (p[0] - cx)) / r];
      all.at(-1)!.push({ from: at, to: [x, y], start: tangent(at), end: tangent([x, y]), arc: { r, large, turn } });
      at = [x, y];
    } else {
      for (let i = 0; i < n.length; i += cmd === "L" ? 2 : 1) {
        const to: Point = cmd === "L" ? [n[i], n[i + 1]] : cmd === "H" ? [n[i], at[1]] : [at[0], n[i]];
        const l = Math.hypot(to[0] - at[0], to[1] - at[1]), u: Point = [(to[0] - at[0]) / l, (to[1] - at[1]) / l];
        all.at(-1)!.push({ from: at, to, start: u, end: u });
        at = to;
      }
    }
  }
  return all;
}

/**
 * The outline of open strokes (absolute M L H V A), every vertex linear in the stroke width, its ends square or
 * cut along the slope. An arc meets its neighbours on their tangent, and is cut only where its radius runs along
 * the slope: elsewhere the vertices would not be linear.
 */
export function out(d: string, cut: "" | "start" | "end" | "both" = ""): string {
  return lines(d).map((line) => {
    const vertex = (i: number, side: 1 | -1): string => {
      const before = line[i - 1], after = line[i], p = after ? after.from : before.to;
      let v: Point;
      if (before && after) {
        const a: Point = [-before.end[1], before.end[0]], b: Point = [-after.start[1], after.start[0]];
        const dot = a[0] * b[0] + a[1] * b[1];
        if ((before.arc || after.arc) && dot < 0.9999) throw new Error(`arc off its tangent in ${d}`);
        v = [(a[0] + b[0]) / (1 + dot), (a[1] + b[1]) / (1 + dot)];
      } else {
        const u = after ? after.start : before.end;
        v = [-u[1], u[0]];
        if (cut === "both" || cut === (after ? "start" : "end")) {
          const across = v[0] - SLOPE * v[1];
          if ((after ?? before).arc && Math.abs(across) < Math.hypot(1, SLOPE) - 0.001) throw new Error(`arc cut off the slope in ${d}`);
          v = [1 / across, -SLOPE / across];
        }
      }
      return `${lin(p[0], (side * v[0]) / 2)} ${lin(p[1], (side * v[1]) / 2)}`;
    };
    const step = ({ arc }: Segment, to: number, side: 1 | -1): string => {
      if (!arc) return `L${vertex(to, side)}`;
      const turn = side * arc.turn, r = lin(arc.r, -turn / 2);
      return `A${r} ${r} 0 ${arc.large} ${(turn + 1) / 2} ${vertex(to, side)}`;
    };
    const there = line.map((s, i) => step(s, i + 1, 1)), back = line.map((s, i) => step(s, i, -1)).reverse();
    return `M${vertex(0, 1)}${there.join("")}L${vertex(line.length, -1)}${back.join("")}z`;
  }).join("");
}

/** The dot of the i: upright sides, both ends on the slope. `y` is its middle, its foot or its top; sizes in stroke widths. */
export function shard(x: number, y: number, on: "middle" | "foot" | "top" = "middle", wide = 1.2, high = 1): string {
  const lean = (SLOPE * wide) / 2, top = on === "middle" ? -high / 2 : on === "foot" ? -high : 0;
  return `M${lin(x, -wide / 2)} ${lin(y, top + high + lean)}L${lin(x, wide / 2)} ${lin(y, top + high - lean)}V${lin(y, top - lean)}L${lin(x, -wide / 2)} ${lin(y, top + lean)}z`;
}

/** The corner of two outlined strokes, filled up to a chosen edge where a mitre would be a spike: offsets in stroke widths, turning as `out` does. */
const corner = (x: number, y: number, ...offsets: Point[]): string => `M${offsets.map(([dx, dy]) => `${lin(x, dx)} ${lin(y, dy)}`).join("L")}z`;

/** Outlines at a share of the stroke width: small figures that stay open in Bold. */
const lighter = (d: string, share: number): string => d.replace(/\[(\S+) ([^\]]+)\]/g, (_, a, k) => lin(Number(a), Number(k) * share));

/** A disc of radius r + k·sw. */
export function disc(x: number, y: number, r: number, k: number): string {
  const quarter = `A${lin(r, k)} ${lin(r, k)} 0 0 0 `, [left, right] = [lin(x - r, -k), lin(x + r, k)], [top, bottom] = [lin(y - r, -k), lin(y + r, k)];
  return `M${left} ${y}${quarter}${x} ${bottom}${quarter}${right} ${y}${quarter}${x} ${top}${quarter}${left} ${y}z`;
}

/** A square of half side a + k·sw, for the modules of a code. */
export const block = (x: number, y: number, a: number, k: number): string =>
  `M${lin(x - a, -k)} ${lin(y - a, -k)}H${lin(x + a, k)}V${lin(y + a, k)}H${lin(x - a, -k)}z`;

/** A surface: square corners and one arch, top right, of a third of the short side rounded up to the half grid. */
export function surface(x0: number, y0: number, x1: number, y1: number, r: number = Math.ceil((2 * Math.min(x1 - x0, y1 - y0)) / 3) / 2): string {
  return `M${x0} ${y1}V${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${y1}z`;
}

const polar = (r: number, deg: number, cy = 12): string => `${trim(12 + r * Math.cos((deg * Math.PI) / 180), 2)} ${trim(cy + r * Math.sin((deg * Math.PI) / 180), 2)}`;

/** Flat teeth, `top` wide at their head and `bottom` wide where they leave a true circle. */
function gear(teeth: number, rOut: number, rIn: number, top: number, bottom: number): string {
  const deg = 180 / Math.PI, foot = Math.asin(bottom / 2 / rIn) * deg, head = Math.atan(top / 2 / rOut) * deg, far = Math.hypot(rOut, top / 2);
  const tooth = (a: number) => `${polar(rIn, a - foot)}L${polar(far, a - head)}L${polar(far, a + head)}L${polar(rIn, a + foot)}`;
  const arc = `A${rIn} ${rIn} 0 0 1 `;
  return `M${Array.from({ length: teeth }, (_, i) => tooth((i * 360) / teeth - 90)).join(arc)}${arc}${polar(rIn, -90 - foot)}z`;
}

const star = (r: number, cy: number, ratio = 0.48): string =>
  `M${Array.from({ length: 10 }, (_, i) => polar(i % 2 ? r * ratio : r, i * 36 - 90, cy)).join("L")}z`;

/** A star of four straight points. */
const spark = (x: number, y: number, r: number, waist: number): string =>
  `M${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, l = i % 2 ? waist * Math.SQRT2 : r; return `${trim(x + l * Math.sin(a), 2)} ${trim(y - l * Math.cos(a), 2)}`; }).join("L")}z`;

const CIRCLE = circle(12, 12, 9), SQUARE = surface(3.5, 3.5, 20.5, 20.5);
const DOC = surface(5, 3, 19, 21), FOLD = "M14 3V8H19";
const PLUS = "M12 7.5V16.5M7.5 12H16.5", CROSS = "M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5";
const FOLDER = "M3.5 19.5V5.5H9.5L12 8H16.5A4 4 0 0 1 20.5 12V19.5z", TRAY = "M4 13H8.5L10 15.5H14L15.5 13H20V20H4z";
const EXIT = "M14 17V20.5H4V3.5H10.5A3.5 3.5 0 0 1 14 7";
const LENS = circle(10.5, 10.5, 6.5), HANDLE = out("M15.1 15.1L20.5 20.5", "end");
const FIGURES = lighter([
  "M2.75 [3.28 1.187]L4.75 [2 1.187]V2L2.75 3.28z", out("M4.75 2V6.75", "start"),
  out("M2.5 9.5H4.65A1.5 1.5 0 0 1 5.71 12.06L3.27 14.5"), out("M3.27 14.5H6.75"), corner(3.27, 14.5, [-0.354, -0.354], [-0.65, -0.057], [-0.65, 0.5], [0, 0.5], [0, 0]),
  out("M2.5 17.4H5.7"), out("M5.7 17.4L4.3 19.25"), out("M4.3 19.25H4.75A1.5 1.5 0 0 1 6.25 20.75A1.5 1.5 0 0 1 4.75 22.25H2.5"),
  corner(5.7, 17.4, [0, -0.5], [0, 0], [0.399, 0.302], [0.65, -0.031], [0.65, -0.5]), corner(4.3, 19.25, [-0.399, -0.302], [-0.5, -0.168], [-0.5, 0.5], [0, 0.5], [0, 0]),
].join(""), 0.8);
const DOOR = "V14H12.25A2 2 0 0 1 14.25 16V";
const BACK = "M9.5 17H4V4H11.5A3.5 3.5 0 0 1 15 7.5V8.5";
const BOX = "M8.5 10H5V21H19V13.5A3.5 3.5 0 0 0 15.5 10";

type Layers = Omit<SymbolData, "name" | "tags" | "rtl" | "sq">;

const DRAWINGS: Partial<Record<SymbolName, Layers>> = {
  house: { e: "M4.5 20.5V10.5L12 4.25 19.5 10.5V20.5z", p: `M9.75 20.5${DOOR}20.5`, h: `M9.75 21${DOOR}21z`, fade: "p" },
  magnifyingglass: { p: LENS, po: HANDLE },
  gearshape: { e: gear(8, 9.3, 7.3, 2.7, 3.6) + circle(12, 12, 3.2) },
  xmark: { p: "M5.75 5.75L18.25 18.25M18.25 5.75L5.75 18.25" },
  plus: { p: "M12 4.5V19.5M4.5 12H19.5" },
  minus: { p: "M4.5 12H19.5" },
  checkmark: { po: out("M4.5 12.5L9.5 17.5L19.5 6.5", "start") },
  ellipsis: { po: [5.5, 12, 18.5].map((x) => disc(x, 12, 0.35, 0.5)).join("") },
  "chevron.left": { p: "M15.5 5L8.5 12 15.5 19" },
  "chevron.right": { p: "M8.5 5L15.5 12 8.5 19" },
  "chevron.up": { p: "M5 15.5L12 8.5 19 15.5" },
  "chevron.down": { p: "M5 8.5L12 15.5 19 8.5" },
  "arrow.left": { po: out("M19 12H5.5", "start") + out("M11.5 6L5.5 12L11.5 18") },
  "arrow.right": { po: out("M5 12H18.5", "start") + out("M12.5 6L18.5 12L12.5 18") },
  "arrow.up": { po: out("M12 18.5V5.5", "start") + out("M6 11.5L12 5.5L18 11.5") },
  "arrow.down": { po: out("M12 5.5V18.5", "start") + out("M6 12.5L12 18.5L18 12.5") },
  "arrow.up.right": { po: out("M5 19L19 5") + out("M7.5 5H19V16.5") },
  "arrow.clockwise": { po: out("M19.78 11.2V12A7.78 7.78 0 1 1 17.5 6.5", "start") + out("M17.5 2V6.5H13") },
  trash: { e: "M18 7L17 20.5H7L6 7", p: "M3.5 7H20.5M9 7V3.75H13A2 2 0 0 1 15 5.75V7", co: out("M10 10.5V17", "end") + out("M14 10.5V17", "end"), keep: true, fade: "p" },
  pencil: { e: "M4 20L5 15.5 15.5 5 19 8.5 8.5 19z", c: "M13 7.5L16.5 11" },
  folder: { e: FOLDER, c: "M3.5 12H20.5" },
  doc: { e: DOC, c: FOLD },
  "doc.text": { e: DOC, c: FOLD, co: out("M8.5 13H15.5") + out("M8.5 16.5H13", "end") },
  "doc.on.doc": { e: surface(9.5, 8.5, 20, 21), p: BACK, pf: `${BACK}H9.5z`, fade: "p" },
  "square.and.arrow.up": { e: BOX, po: out("M12 15V4", "start") + out("M8 8L12 4L16 8"), keep: true, fade: "e" },
  "square.and.arrow.down": { e: BOX, po: out("M12 3.5V16", "start") + out("M8.5 12.5L12 16L15.5 12.5"), keep: true, fade: "e" },
  paperplane: { e: "M20.5 3.5L4 10.25 10.65 13.35 13.75 20z", p: "M10.65 13.35L16.5 7.5", fade: "p" },
  envelope: { e: surface(3.5, 5, 20.5, 19), c: "M3.5 5L12 13.5 19.04 6.46" },
  bell: { e: "M6 15V10A6 6 0 0 1 18 10V15L19.5 17.5H4.5zM9.75 17.5V18A2.25 2.25 0 0 0 14.25 18V17.5" },
  "bubble.left": { e: "M3.5 19.5V4.5H15.5A5 5 0 0 1 20.5 9.5V16H8.97z" },
  phone: { p: "M4.5 3.5H9.5L11 7.5 9 9A12.75 12.75 0 0 0 15 15L16.5 13 20.5 14.5V19.5A16 16 0 0 1 4.5 3.5z", pf: "=" },
  person: { e: `${circle(12, 7.5, 4)}M4.5 20.5A7.5 7.5 0 0 1 19.5 20.5z` },
  "person.2": { e: `${circle(9, 8, 3.5)}M2.5 19.5A6.5 6.5 0 0 1 15.5 19.5z`, p: "M15.5 4.5A3.5 3.5 0 0 1 15.5 11.5M17.55 13.86A6 6 0 0 1 21.5 19.5V[19.5 .5]", keep: true, fade: "p" },
  calendar: { e: surface(3.5, 5.5, 20.5, 20.5), c: "M3.5 10.5H20.5", po: out("M8 5.5V2.75", "end") + out("M16 5.5V2.75", "end"), cut: false },
  clock: { e: CIRCLE, co: out("M12 7V12.5L15.5 14.75", "start") },
  lock: { e: surface(5, 10.5, 19, 20.5), p: "M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5", cut: false, fade: "p" },
  eye: { e: "M2.5 12A10.75 10.75 0 0 1 21.5 12A10.75 10.75 0 0 1 2.5 12z", p: circle(12, 12, 3) },
  star: { p: star(8.25, 12.9), pf: star(9, 12.9) },
  heart: { p: "M12 19.25L5.64 12.89A4.5 4.5 0 0 1 12 6.52A4.5 4.5 0 0 1 18.36 12.89z", pf: "=" },
  play: { p: "M6.5 5V19L17.75 12z", pf: "=" },
  pause: { p: "M7 5H10.5V19H7zM13.5 5H17V19H13.5z", pf: "=" },
  photo: { e: surface(3.5, 4.5, 20.5, 19.5), c: "M3.5 16.5L8.5 11.5 13.5 16.5 17 13 20.5 16.5", co: disc(15.5, 9.25, 0.6, 0.35) },
  camera: { e: "M3.5 19V7H7.5L9 4.5H15L16.5 7A4 4 0 0 1 20.5 11V19z", p: circle(12, 12.75, 3.25) },
  terminal: { e: surface(2.5, 4, 21.5, 20), co: out("M6.5 9L9.5 12L6.5 15") + out("M12 15H17", "end") },
  link: { po: out("M9.46 13.33A4 4 0 0 0 15.66 14L18.49 11.17A4 4 0 0 0 18.49 5.51A4 4 0 0 0 12.83 5.51L11.65 6.69", "start") + out("M14.54 10.67A4 4 0 0 0 8.34 10L5.51 12.83A4 4 0 0 0 5.51 18.49A4 4 0 0 0 11.17 18.49L12.35 17.31", "start") },
  "sidebar.left": { e: surface(3.5, 4.5, 20.5, 19.5), p: "M9.5 4.5V19.5" },
  "info.circle": { e: CIRCLE, po: shard(12, 8.5, "foot", 1, 1.15) + out("M12 10.75V17", "start") },
  "exclamationmark.triangle": { e: "M12 4.5L20.66 19.5H3.34z", po: out("M12 9.75V12.75", "end") + shard(12, 15, "top", 1.1, 0.9) },
  "checkmark.circle": { e: CIRCLE, po: out("M8 12.25L10.75 15L16 9.25", "start") },
  "sun.max": { e: circle(12, 12, 4), p: "M12 2V5M12 19V22M2 12H5M19 12H22M4.93 4.93L7.05 7.05M16.95 16.95L19.07 19.07M4.93 19.07L7.05 16.95M16.95 7.05L19.07 4.93", cut: false, fade: "p" },
  moon: { p: "M20 14.5A8.25 8.25 0 0 1 9.5 4A8.25 8.25 0 1 0 20 14.5z", pf: "=" },

  "chevron.up.chevron.down": { p: "M7.5 10L12 5.5 16.5 10M7.5 14L12 18.5 16.5 14" },
  "chevron.down.chevron.up": { p: "M7.5 5L12 9.5 16.5 5M7.5 19L12 14.5 16.5 19" },
  "chevron.left.2": { p: "M11.5 5L4.5 12 11.5 19M20 5L13 12 20 19" },
  "chevron.right.2": { p: "M12.5 5L19.5 12 12.5 19M4 5L11 12 4 19" },
  "sidebar.right": { e: surface(3.5, 4.5, 20.5, 19.5), p: "M14.5 4.5V19.5" },
  "line.3.horizontal": { p: "M3.5 7H20.5M3.5 12H20.5M3.5 17H20.5" },
  "square.grid.2x2": { e: surface(3.5, 3.5, 10.5, 10.5) + surface(13.5, 3.5, 20.5, 10.5) + surface(3.5, 13.5, 10.5, 20.5) + surface(13.5, 13.5, 20.5, 20.5) },
  "rectangle.portrait.and.arrow.right": { p: EXIT, po: out("M9 12H20", "start") + out("M16 8L20 12L16 16") },
  "rectangle.portrait.and.arrow.left": { p: EXIT, po: out("M20 12H8.5", "start") + out("M12 8.5L8.5 12L12 15.5") },

  "arrow.up.left": { po: out("M19 19L5 5", "start") + out("M5 16.5V5H16.5") },
  "arrow.down.right": { po: out("M5 5L19 19", "start") + out("M19 7.5V19H7.5") },
  "arrow.down.left": { po: out("M19 5L5 19") + out("M16.5 19H5V7.5") },
  "arrow.left.arrow.right": { po: out("M4 8H17", "start") + out("M13.5 4.5L17 8L13.5 11.5") + out("M20 16H7", "start") + out("M10.5 12.5L7 16L10.5 19.5") },
  "arrow.up.arrow.down": { po: out("M8 20V4", "start") + out("M4.5 7.5L8 4L11.5 7.5") + out("M16 4V20", "start") + out("M12.5 16.5L16 20L19.5 16.5") },
  "arrow.turn.up.left": { po: out("M19.5 19V15A4.5 4.5 0 0 0 15 10.5H4.5", "start") + out("M9 6L4.5 10.5L9 15") },
  "arrow.uturn.backward": { po: out("M8.5 18.5H13.5A4.5 4.5 0 0 0 18 14A4.5 4.5 0 0 0 13.5 9.5H6.5", "start") + out("M10.5 5.5L6.5 9.5L10.5 13.5") },
  "arrow.uturn.forward": { po: out("M15.5 18.5H10.5A4.5 4.5 0 0 1 6 14A4.5 4.5 0 0 1 10.5 9.5H17.5", "start") + out("M13.5 5.5L17.5 9.5L13.5 13.5") },
  "arrow.counterclockwise": { po: out("M4.22 11.2V12A7.78 7.78 0 1 0 6.5 6.5", "start") + out("M6.5 2V6.5H11") },
  "arrow.triangle.2.circlepath": { po: out("M4.22 12.8V12A7.78 7.78 0 0 1 17.5 6.5", "start") + out("M17.5 2V6.5H13") + out("M19.78 11.2V12A7.78 7.78 0 0 1 6.5 17.5", "start") + out("M6.5 22V17.5H11") },
  "arrow.down.to.line": { p: "M5 20.5H19", po: out("M12 3.5V15.5", "start") + out("M6 9.5L12 15.5L18 9.5") },
  "arrow.up.to.line": { p: "M5 3.5H19", po: out("M12 20.5V8.5", "start") + out("M6 14.5L12 8.5L18 14.5") },
  "arrow.up.and.down.and.arrow.left.and.right": { p: "M12 3.5V20.5M3.5 12H20.5M9 6.5L12 3.5 15 6.5M9 17.5L12 20.5 15 17.5M6.5 9L3.5 12 6.5 15M17.5 9L20.5 12 17.5 15" },
  "arrow.up.left.and.arrow.down.right": { po: out("M10 10L4 4", "start") + out("M4 10.5V4H10.5") + out("M14 14L20 20", "start") + out("M20 13.5V20H13.5") },
  "arrow.down.right.and.arrow.up.left": { po: out("M4 4L10 10", "start") + out("M10 3.5V10H3.5") + out("M20 20L14 14", "start") + out("M14 20.5V14H20.5") },
  "arrow.right.circle": { e: CIRCLE, po: out("M7.5 12H16.5", "start") + out("M12.5 8L16.5 12L12.5 16") },
  "arrow.left.circle": { e: CIRCLE, po: out("M16.5 12H7.5", "start") + out("M11.5 8L7.5 12L11.5 16") },
  "arrow.up.circle": { e: CIRCLE, po: out("M12 16.5V7.5", "start") + out("M8 11.5L12 7.5L16 11.5") },
  "arrow.down.circle": { e: CIRCLE, po: out("M12 7.5V16.5", "start") + out("M8 12.5L12 16.5L16 12.5") },
  "arrowshape.right": { p: "M13.5 5L20.5 12 13.5 19V15H3.5V9H13.5z", pf: "=" },
  "arrowshape.left": { p: "M10.5 5L3.5 12 10.5 19V15H20.5V9H10.5z", pf: "=" },

  "plus.circle": { e: CIRCLE, p: PLUS },
  "minus.circle": { e: CIRCLE, p: "M7.5 12H16.5" },
  "xmark.circle": { e: CIRCLE, p: CROSS },
  "plus.square": { e: SQUARE, p: PLUS },
  "xmark.square": { e: SQUARE, p: CROSS },
  "checkmark.square": { e: SQUARE, po: out("M8 12.25L10.75 15L16 9.25", "start") },
  bookmark: { p: "M6.5 20.25V3.5H13.5A4 4 0 0 1 17.5 7.5V20.25L12 15.75z", pf: "=" },
  sparkles: { p: spark(9.5, 9.5, 5.5, 1.7) + spark(17.25, 17.25, 3.25, 1.15), pf: spark(9.5, 9.5, 6.75, 2) + spark(17.25, 17.25, 4.25, 1.4) },
  scissors: { e: circle(6.5, 6.5, 2.5) + circle(6.5, 17.5, 2.5), p: "M8.27 8.27L20 19.5M8.27 15.73L20 4.5", cut: false },
  crop: { p: "M6 3V18H21M3 6H14A4 4 0 0 1 18 10V21" },
  "plus.magnifyingglass": { p: `${LENS}M10.5 7V14M7 10.5H14`, po: HANDLE },
  "minus.magnifyingglass": { p: `${LENS}M7 10.5H14`, po: HANDLE },
  "square.and.pencil": { p: "M11 4.5H4V20H19.5V13M17.25 3.5L20.25 6.5 12 14.75 8.5 15.25 9 11.75z" },

  bold: { p: "M7 4.5H12.5A3.5 3.5 0 0 1 12.5 11.5H7zM7 11.5H13.5A4 4 0 0 1 13.5 19.5H7z" },
  italic: { p: "M9.25 4.5H16.75M7.25 19.5H14.75M13.5 4.5L10.5 19.5" },
  underline: { p: "M4.5 20H19.5", po: out("M6.5 3.5V10A5.5 5.5 0 0 0 12 15.5A5.5 5.5 0 0 0 17.5 10V3.5") },
  strikethrough: { p: "M4.5 12H19.5", po: out("M16 5.5H10.75A3.25 3.25 0 0 0 7.5 8.75A3.25 3.25 0 0 0 10.75 12", "start") + out("M13.25 12A3.25 3.25 0 0 1 16.5 15.25A3.25 3.25 0 0 1 13.25 18.5H8", "end") },
  "text.alignleft": { p: "M3.5 6H20.5M3.5 10H14.5M3.5 14H20.5", po: out("M3.5 18H13", "end") },
  "text.aligncenter": { p: "M3.5 6H20.5M6.5 10H17.5M3.5 14H20.5", po: out("M6.5 18H16.5", "end") },
  "text.alignright": { p: "M3.5 6H20.5M9.5 10H20.5M3.5 14H20.5", po: out("M11 18H20.5", "start") },
  "text.justify": { p: "M3.5 6H20.5M3.5 10H20.5M3.5 14H20.5M3.5 18H20.5" },
  "list.bullet": { p: "M8.5 6H20.5M8.5 12H20.5", po: [6, 12, 18].map((y) => disc(4.75, y, 0.55, 0.5)).join("") + out("M8.5 18H17", "end") },
  "list.number": { p: "M10.5 4.5H21M10.5 12H21", po: FIGURES + out("M10.5 19.5H18.5", "end") },
  "increase.indent": { p: "M3.5 6H20.5M10.5 10H20.5M10.5 14H20.5M3.5 9.25L6.25 12 3.5 14.75", po: out("M3.5 18H17", "end") },
  "decrease.indent": { p: "M3.5 6H20.5M10.5 10H20.5M10.5 14H20.5M7 9.25L4.25 12 7 14.75", po: out("M3.5 18H17", "end") },
  textformat: { p: "M3.5 18.25V6H7.5A4 4 0 0 1 11.5 10V18.25M3.5 13H11.5M15 10.25A2.75 2.75 0 0 1 20.5 11.5V17.5H17.25A2.13 2.13 0 0 1 17.25 13.25H20.5" },
  "textformat.size": { p: "M12.5 18.25V6H16.5A4 4 0 0 1 20.5 10V18.25M12.5 13H20.5M3.5 10.25A2.75 2.75 0 0 1 9 11.5V17.5H5.75A2.13 2.13 0 0 1 5.75 13.25H9" },
  character: { p: "M6 19.5V4.5H12.5A5.5 5.5 0 0 1 18 10V19.5M6 13.5H18" },
  "text.quote": { p: "M9.5 8A4 4 0 0 0 5.5 12V16H9.5V12H5.5M18.5 8A4 4 0 0 0 14.5 12V16H18.5V12H14.5" },
  paragraphsign: { p: "M18 4H10A3.75 3.75 0 0 0 10 11.5H11", po: out("M11 4V20", "end") + out("M15 4V20", "end") },
  checklist: { p: "M10.5 6H21M10.5 12H21", po: [6, 12, 18].map((y) => out(`M3.5 ${y}L5 ${y + 1.5}L7.5 ${y - 1}`, "start")).join("") + out("M10.5 18H18", "end") },

  "doc.zipper": { e: DOC, c: `${FOLD}M8.25 10.5H11.25M8.25 13H11.25M8.25 15.5H11.25M8.25 18H11.25` },
  "arrow.down.doc": { e: DOC, c: FOLD, co: out("M12 10.5V17.5", "start") + out("M9 14.5L12 17.5L15 14.5") },
  "arrow.up.doc": { e: DOC, c: FOLD, co: out("M12 17.5V10.5", "start") + out("M9 13.5L12 10.5L15 13.5") },
  "doc.badge.plus": { e: DOC, c: `${FOLD}M12 10.75V17.75M8.5 14.25H15.5` },
  "folder.badge.plus": { e: FOLDER, c: "M12 10.5V17M8.75 13.75H15.25" },
  "folder.badge.minus": { e: FOLDER, c: "M8.75 13.75H15.25" },
  clipboard: { e: "M5 20.5V5.5H9V3.5H15V5.5A4 4 0 0 1 19 9.5V20.5z", c: "M9 5.5V7.5H15V5.5M8.5 12H15.5", co: out("M8.5 16H13", "end") },
  archivebox: { e: `${surface(3.5, 4, 20.5, 8.5)}M4.5 8.5H19.5V20H4.5z`, c: "M3.5 8.5H20.5M10 12.5H14" },
  "tray.and.arrow.down": { e: TRAY, po: out("M12 3.5V12.5", "start") + out("M8 8.5L12 12.5L16 8.5"), cut: false },
  "tray.and.arrow.up": { e: TRAY, po: out("M12 12.5V3.5", "start") + out("M8 7.5L12 3.5L16 7.5"), cut: false },
  externaldrive: { e: surface(3.5, 8.5, 20.5, 15.5), c: "M15 12H17.25" },
  "cylinder.split.1x2": { e: "M5 6.5A9.67 9.67 0 0 1 19 6.5V17.5A9.67 9.67 0 0 1 5 17.5z", c: "M5 6.5A9.67 9.67 0 0 0 19 6.5M5 12A9.67 9.67 0 0 0 19 12" },
  "server.rack": { e: surface(4, 3, 20, 10) + surface(4, 14, 20, 21), c: "M7 6.5H9.5M7 17.5H9.5" },
  tablecells: { e: surface(3.5, 4.5, 20.5, 19.5), c: "M3.5 9.5H20.5M3.5 14.5H20.5M9 4.5V19.5M15 4.5V19.5" },
  "chart.bar": { e: "M4.5 19.5V11H7.5V19.5zM10.5 19.5V4.5H13.5V19.5zM16.5 19.5V13.5H19.5V19.5z" },
  "chart.pie": { e: CIRCLE, c: "M12 3V12L18.36 18.36M12 12H21" },
  "chart.line.uptrend.xyaxis": { p: "M7.5 15.5L11 10.5 14 13.5 19 6.5M14.75 6.5H19V10.75", po: out("M4 4V20H20", "start") },
  paperclip: { p: "M16.5 6.5L9 14A2.12 2.12 0 0 0 12 17L19.5 9.5A4.24 4.24 0 0 0 13.5 3.5L6 11A6.36 6.36 0 0 0 15 20L21 14" },
  printer: { e: "M7 17H3.5V9.5H18A2.5 2.5 0 0 1 20.5 12V17H17", p: "M7 9.5V4H15A2 2 0 0 1 17 6V9.5M7 14H17V20.5H7z", h: "M7 14H17V18H7z", cut: false, fade: "p" },
  qrcode: { e: surface(3.5, 3.5, 10.5, 10.5) + surface(13.5, 3.5, 20.5, 10.5) + surface(3.5, 13.5, 10.5, 20.5), co: block(7, 7, 0.1, 0.5) + block(17, 7, 0.1, 0.5) + block(7, 17, 0.1, 0.5), p: "M12.75 13.5H17V17M17 20.5H20.5V17", po: block(20.5, 13.5, 0, 0.5) + block(13.5, 20.5, 0, 0.5), cut: false },
  barcode: { p: "M3.5 5.5V18.5M7 5.5V18.5M9.5 5.5V18.5M13 5.5V18.5M16.5 5.5V18.5M20.5 5.5V18.5" },
};

export const SYMBOLS_MIRA: readonly SymbolSource[] = Object.entries(DRAWINGS).map(([name, layers]) => {
  const { cat, tags, rtl } = byName[name as SymbolName];
  return { name: name as SymbolName, cat, tags, ...(rtl && { rtl }), ...layers, sq: true };
});
