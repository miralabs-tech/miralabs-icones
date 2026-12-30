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

/** A disc of radius r + k·sw. */
export function disc(x: number, y: number, r: number, k: number): string {
  const quarter = `A${lin(r, k)} ${lin(r, k)} 0 0 0 `, [left, right] = [lin(x - r, -k), lin(x + r, k)], [top, bottom] = [lin(y - r, -k), lin(y + r, k)];
  return `M${left} ${y}${quarter}${x} ${bottom}${quarter}${right} ${y}${quarter}${x} ${top}${quarter}${left} ${y}z`;
}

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

const CIRCLE = circle(12, 12, 9);
const DOC = surface(5, 3, 19, 21), FOLD = "M14 3V8H19";
const DOOR = "V14H12.25A2 2 0 0 1 14.25 16V";
const BACK = "M9.5 17H4V4H11.5A3.5 3.5 0 0 1 15 7.5V8.5";
const BOX = "M8.5 10H5V21H19V13.5A3.5 3.5 0 0 0 15.5 10";

type Layers = Omit<SymbolData, "name" | "tags" | "rtl" | "sq">;

const DRAWINGS: Partial<Record<SymbolName, Layers>> = {
  house: { e: "M4.5 20.5V10.5L12 4.25 19.5 10.5V20.5z", p: `M9.75 20.5${DOOR}20.5`, h: `M9.75 21${DOOR}21z`, fade: "p" },
  magnifyingglass: { p: circle(10.5, 10.5, 6.5), po: out("M15.1 15.1L20.5 20.5", "end") },
  gearshape: { e: gear(8, 9.3, 7.3, 2.7, 3.6) + circle(12, 12, 3.2) },
  xmark: { p: "M5.75 5.75L18.25 18.25M18.25 5.75L5.75 18.25" },
  plus: { p: "M12 4.5V19.5M4.5 12H19.5" },
  minus: { p: "M4.5 12H19.5" },
  checkmark: { po: out("M4.5 12.5L9.5 17.5L19.5 6.5", "start") },
  ellipsis: { po: [5.5, 12, 18.5].map((x) => shard(x, 12, "middle", 1.4, 1.2)).join("") },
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
  folder: { e: "M3.5 19.5V5.5H9.5L12 8H16.5A4 4 0 0 1 20.5 12V19.5z", c: "M3.5 12H20.5" },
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
};

export const SYMBOLS_MIRA: readonly SymbolSource[] = Object.entries(DRAWINGS).map(([name, layers]) => {
  const { cat, tags, rtl } = byName[name as SymbolName];
  return { name: name as SymbolName, cat, tags, ...(rtl && { rtl }), ...layers, sq: true };
});
