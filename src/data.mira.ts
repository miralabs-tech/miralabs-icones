// The drawings that take the shapes of Mira Sans: square ends and corners, one true arch, one cut slope.
// Same names and same layers as src/data.ts, drawn on the same 24 grid. Not exported by the package yet.

import type { SymbolData, SymbolName, SymbolSource } from "./types.js";
import { byName, circle } from "./data.js";

/** The one cut of Mira Sans: it runs along (1, -SLOPE), rising to the right. */
const SLOPE = 0.64;

type Layers = Omit<SymbolData, "name" | "tags" | "rtl" | "sq">;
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

/** Where a stroke at 45° comes down on the start of a foot. */
const FOOT: readonly Point[] = [[-0.354, -0.354], [-0.65, -0.057], [-0.65, 0.5], [0, 0.5], [0, 0]];

/** Outlines at a share of the stroke width: small figures that stay open in Bold. */
const lighter = (d: string, share: number): string => d.replace(/\[(\S+) ([^\]]+)\]/g, (_, a, k) => lin(Number(a), Number(k) * share));

type Stroke = readonly [path: string, cut?: "start" | "end"];
/** Letters and figures on a 4 × 6 box: strokes, the point of a foot, and areas written as they are. */
const GLYPHS: Readonly<Record<string, readonly (Stroke | Point | string)[]>> = {
  1: ["M.6 [1.28 1.187]L2.6 [0 1.187]V0L.6 1.28z", ["M2.6 0V6", "start"]],
  2: [["M.11 1.25A1.9 1.9 0 0 1 1.9 0A1.9 1.9 0 0 1 3.244 3.244L.49 6"], ["M.49 6H4"], [0.49, 6]],
  3: [["M.49 .99A1.5 1.5 0 0 1 1.9 0A1.5 1.5 0 0 1 3.4 1.5A1.5 1.5 0 0 1 1.9 3H.9"], ["M1.9 3A1.5 1.5 0 0 1 3.4 4.5A1.5 1.5 0 0 1 1.9 6A1.5 1.5 0 0 1 .49 5.01"]],
  4: [["M3 0V6", "start"], ["M3 1L0 4"], ["M0 4H4"], [0, 4]],
  5: [["M3.5 0H.5V2.6H1.7A1.7 1.7 0 0 1 3.4 4.3A1.7 1.7 0 0 1 1.7 6A1.7 1.7 0 0 1 .1 4.88", "start"]],
  G: [["M3.685 .922A2 2 0 0 0 2 0A2 2 0 0 0 0 2V4A2 2 0 0 0 2 6A2 2 0 0 0 4 4V3.25H2.25"]],
  L: [["M0 0V6H3.75", "start"]],
  T: [["M0 0H4", "start"], ["M2 0V6"]],
  E: [["M3.75 0H0V6H3.75"], ["M0 3H3", "end"]],
  A: [["M0 6V0H2.1A1.9 1.9 0 0 1 4 1.9V6"], ["M0 3.6H4"]],
  B: [["M0 3H2.2A1.5 1.5 0 0 0 3.7 1.5A1.5 1.5 0 0 0 2.2 0H0V6H2.3A1.5 1.5 0 0 0 3.8 4.5A1.5 1.5 0 0 0 2.3 3"]],
  R: [["M0 6V0H2.15A1.55 1.55 0 0 1 3.7 1.55A1.55 1.55 0 0 1 2.15 3.1H0"], ["M1.5 3.1A2.2 2.2 0 0 1 3.7 5.3V6"]],
  X: [["M0 0A2 2 0 0 0 0.509 1.333L3.491 4.667A2 2 0 0 1 4 6"], ["M4 0A2 2 0 0 1 3.491 1.333L0.509 4.667A2 2 0 0 0 0 6"]],
  Y: [["M0 0V1.6A2 2 0 0 0 2 3.6A2 2 0 0 0 4 1.6V0"], ["M2 3.6V6"]],
  Z: [["M0 0H4", "start"], ["M4 0L0 6"], ["M0 6H4"], "M[4 .416] [0 .277]V[0 -.5]H4V0z", "M[0 -.416] [6 -.277]V[6 .5]H0V6z"],
};

/** A word in outlined strokes: its top left, its scale and the space between two boxes. */
function word(text: string, x: number, y: number, k: number, gap = 1.4): string {
  return [...text].map((letter, i) => {
    const left = x + i * (4 + gap) * k, across = (n: number) => +(left + n * k).toFixed(3), down = (n: number) => +(y + n * k).toFixed(3);
    const moved = (n: string, to: (n: number) => number) => (n[0] === "[" ? n.replace(/[^[ ]+/, (a) => String(to(Number(a)))) : to(Number(n)));
    const placed = (d: string) => d.replace(/([MLHVA])([^MLHVAz]*)/g, (_, cmd: string, args: string) => {
      const n = args.match(/\[[^\]]+\]|[-.\d]+/g)!;
      if (cmd === "H") return `H${moved(n[0], across)}`;
      if (cmd === "V") return `V${moved(n[0], down)}`;
      if (cmd === "A") return `A${Number(n[0]) * k} ${Number(n[1]) * k} 0 ${n[3]} ${n[4]} ${moved(n[5], across)} ${moved(n[6], down)}`;
      return `${cmd}${moved(n[0], across)} ${moved(n[1], down)}`;
    });
    return GLYPHS[letter].map((part) => {
      if (typeof part === "string") return placed(part);
      return typeof part[0] === "number" ? corner(across(part[0]), down(part[1] as number), ...FOOT) : out(placed(part[0]), part[1] as Stroke[1]);
    }).join("");
  }).join("");
}

/** A disc of radius r + k·sw. */
export function disc(x: number, y: number, r: number, k: number): string {
  const quarter = `A${lin(r, k)} ${lin(r, k)} 0 0 0 `, [left, right] = [lin(x - r, -k), lin(x + r, k)], [top, bottom] = [lin(y - r, -k), lin(y + r, k)];
  return `M${left} ${y}${quarter}${x} ${bottom}${quarter}${right} ${y}${quarter}${x} ${top}${quarter}${left} ${y}z`;
}

/** A square of half side a + k·sw, for the modules of a code. */
export const block = (x: number, y: number, a: number, k: number): string =>
  `M${lin(x - a, -k)} ${lin(y - a, -k)}V${lin(y + a, k)}H${lin(x + a, k)}V${lin(y - a, -k)}z`;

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

const star = (r: number, cy: number, ratio = 0.48, points = 5): string =>
  `M${Array.from({ length: 2 * points }, (_, i) => polar(i % 2 ? r * ratio : r, (i * 180) / points - 90, cy)).join("L")}z`;

/** A star of four straight points. */
const spark = (x: number, y: number, r: number, waist: number): string =>
  `M${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, l = i % 2 ? waist * Math.SQRT2 : r; return `${trim(x + l * Math.sin(a), 2)} ${trim(y - l * Math.cos(a), 2)}`; }).join("L")}z`;

const CIRCLE = circle(12, 12, 9), SQUARE = surface(3.5, 3.5, 20.5, 20.5);
const DOC = surface(5, 3, 19, 21), FOLD = "M14 3V8H19";
const PLUS = "M12 7.5V16.5M7.5 12H16.5", CROSS = "M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5";
const FOLDER = "M3.5 19.5V5.5H9.5L12 8H16.5A4 4 0 0 1 20.5 12V19.5z", TRAY = "M4 13H8.5L10 15.5H14L15.5 13H20V20H4z";
const EXIT = "M14 17V20.5H4V3.5H10.5A3.5 3.5 0 0 1 14 7";
const LENS = circle(10.5, 10.5, 6.5), HANDLE = out("M15.1 15.1L20.5 20.5", "end");
const PHONE = "M4.5 3.5H9.5L11 7.5 9 9A12.75 12.75 0 0 0 15 15L16.5 13 20.5 14.5V19.5A16 16 0 0 1 4.5 3.5z", SLASH = "M3.5 3.5L20.5 20.5";
const BELL = "M6 15V10A6 6 0 0 1 18 10V15L19.5 17.5H4.5zM9.75 17.5V18A2.25 2.25 0 0 0 14.25 18V17.5";
const VIDEO = `${surface(3.5, 6.5, 15.5, 17.5)}M15.5 10.5L20.5 8V16L15.5 13.5z`;
const PINS = out("M8 5.57V2.75", "end") + out("M16 5.57V2.75", "end"), MONTH = surface(3.5, 5.5, 20.5, 20.5);
const BATTERY = { e: surface(2.5, 7.5, 19.5, 16.5), p: "M21.75 10.5V13.5", cut: false }, CHARGE = "M5 14.25V9.75H15.5A1.5 1.5 0 0 1 17 11.25V14.25z";
const [SAND_TOP, SAND_FOOT, PLATES] = ["M7.5 3.5H16.5V7L12 12 7.5 7z", "M7.5 20.5H16.5V17L12 12 7.5 17z", "M6 3.5H18M6 20.5H18"];
const CUBE = "M12 3L20 7.5V16.5L12 21 4 16.5V7.5z", FACES = "M4 7.5L12 12 20 7.5M12 12V21";
const FIGURES = lighter([
  "M2.75 [3.28 1.187]L4.75 [2 1.187]V2L2.75 3.28z", out("M4.75 2V6.75", "start"),
  out("M2.5 9.5H4.65A1.5 1.5 0 0 1 5.71 12.06L3.27 14.5"), out("M3.27 14.5H6.75"), corner(3.27, 14.5, ...FOOT),
  out("M2.5 17.4H5.7"), out("M5.7 17.4L4.3 19.25"), out("M4.3 19.25H4.75A1.5 1.5 0 0 1 6.25 20.75A1.5 1.5 0 0 1 4.75 22.25H2.5"),
  corner(5.7, 17.4, [0, -0.5], [0, 0], [0.399, 0.302], [0.65, -0.031], [0.65, -0.5]), corner(4.3, 19.25, [-0.399, -0.302], [-0.5, -0.168], [-0.5, 0.5], [0, 0.5], [0, 0]),
].join(""), 0.8);
const DOOR = "V14H12.25A2 2 0 0 1 14.25 16V";
const BACK = "M9.5 17H4V4H11.5A3.5 3.5 0 0 1 15 7.5V8.5";
const BOX = "M8.5 10H5V21H19V13.5A3.5 3.5 0 0 0 15.5 10";
const EYE = "M2.5 12A10.75 10.75 0 0 1 21.5 12A10.75 10.75 0 0 1 2.5 12z", TICK = out("M8 12.25L10.75 15L16 9.25", "start"), BANG = out("M12 7V12.75", "end") + shard(12, 15, "top", 1.1, 0.9);
const PERSON_LEFT = `${circle(10, 7.5, 4)}M2.5 20.5A7.5 7.5 0 0 1 17.5 20.5z`, UNDER = "M8.5 15.5H3.5V3.5H11.5A4 4 0 0 1 15.5 7.5V8.5";
const SHIELD = "M12 3L19.5 6V9A13.35 13.35 0 0 1 12 21A13.35 13.35 0 0 1 4.5 9V6z", SEAL = star(9.5, 12, 0.87, 8);
const SPEAKER = "M3.5 9H7L12 5V19L7 15H3.5z", MIC = "M9 5.5A3 3 0 0 1 15 5.5V11.75A3 3 0 0 1 9 11.75z", STAND = "M6 10.5V11.5A6 6 0 0 0 18 11.5V10.5M12 17.5V21M8.5 21H15.5";
const RECTANGLE = surface(3, 5, 21, 19), PAD = "M4.9 5H15.38A4.5 4.5 0 0 1 19.8 8.66L21.75 19H18L15.25 14.75H8.75L6 19H2.25z";
/** The n of the typeface for a trigger, its u (the n turned half round) for a bumper. */
const TRIGGER = surface(4, 5, 20, 18.5), BUMPER = "M20 5.5V19H8.5A4.5 4.5 0 0 1 4 14.5V5.5z";
const trigger = (label: string): Layers => ({ e: TRIGGER, co: lighter(word(label, 6.75, 8.75, 1, 2.5), 0.85) }), bumper = (label: string): Layers => ({ e: BUMPER, co: lighter(word(label, 6.75, 9.25, 1, 2.5), 0.85) });
const button = (letter: string, x = 9.6): Layers => ({ e: CIRCLE, co: word(letter, x, 8.4, 1.2) });
const cloud = (base: number): string => `M2.6 ${base}V${base - 4.25}A4.4 4.4 0 0 1 6.6 ${trim(base - 8.63, 2)}A6 6 0 0 1 18.2 ${trim(base - 7.94, 2)}A4 4 0 0 1 17.5 ${base}z`;
const CLOUD = cloud(18.5), CLOUD_HIGH = cloud(16), CLOUD_LOW = "M2.7 20.5V16.7A3.8 3.8 0 0 1 6.1 12.92A5.25 5.25 0 0 1 16.1 13.55A3.5 3.5 0 0 1 15.5 20.5z";
const DPAD = "M9 3H15V9H21V15H15V21H9V15H3V9H9z";
/** The arrow of an arm of the pad, `x` and `y` the way it points. */
const arm = (x: number, y: number): string => {
  const at = (ahead: number, more: number, side: number) => `${lin(12 + x * ahead - y * side * 0.9, x * more - y * side * 0.25)} ${lin(12 + y * ahead + x * side * 0.9, y * more + x * side * 0.25)}`;
  return `M${at(6.9, 0.2, 0)}L${at(5.4, -0.2, 1)}L${at(5.4, -0.2, -1)}z`;
};
const EYES = "M9.25 8.25V10.75M14.75 8.25V10.75";
/** An open hand whose first finger starts at `x`, and its filled shape, where the fingers stand apart. */
const hand = (x: number): string => `M${x} 13.75V5.5H${x + 3}V3.5H${x + 6}V5.5H${x + 9}V8H${x + 10}A2 2 0 0 1 ${x + 12} 10V16L${x + 10} 21H${x + 2.5}L${x - 4.25} 13.5 ${x - 2.25} 11.5z`;
const fingers = (x: number): string => `M${x - 0.75} 12V4.75H${x + 1.5}V12H${x + 3}V2.75H${x + 5.25}V12H${x + 6.75}V4.75H${x + 9}V12H${x + 10.5}V7.25A2.25 2.25 0 0 1 ${x + 12.75} 9.5V16.25L${x + 10.5} 21.75H${x + 2.25}L${x - 5.25} 13.5 ${x - 2.25} 10.5z`;
const BULLETS = [3.5, 10.25, 17];
const SIGHT = out("M19.5 9.5V6.75", "end"), GRIP = out("M8.75 11.43L8 15.25", "end");

const DRAWINGS: Readonly<Record<SymbolName, Layers>> = {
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
  bell: { e: BELL },
  "bubble.left": { e: "M3.5 19.5V4.5H15.5A5 5 0 0 1 20.5 9.5V16H8.97z" },
  phone: { p: PHONE, pf: "=" },
  person: { e: `${circle(12, 7.5, 4)}M4.5 20.5A7.5 7.5 0 0 1 19.5 20.5z` },
  "person.2": { e: `${circle(9, 8, 3.5)}M2.5 19.5A6.5 6.5 0 0 1 15.5 19.5z`, p: "M15.5 4.5A3.5 3.5 0 0 1 15.5 11.5M17.55 13.86A6 6 0 0 1 21.5 19.5V[19.5 .5]", keep: true, fade: "p" },
  calendar: { e: MONTH, c: "M3.5 10.5H20.5", po: PINS, cut: false },
  clock: { e: CIRCLE, co: out("M12 7V12.5L15.5 14.75", "start") },
  lock: { e: surface(5, 10.5, 19, 20.5), p: "M8 10.57V7.5A4 4 0 0 1 16 7.5V10.57", cut: false, fade: "p" },
  eye: { e: EYE, p: circle(12, 12, 3) },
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
  "checkmark.circle": { e: CIRCLE, po: TICK },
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
  "checkmark.square": { e: SQUARE, po: TICK },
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

  "envelope.open": { e: "M3.5 20V10L12 4 20.5 10V20z", c: "M3.5 10L12 16 20.5 10" },
  "bubble.left.and.bubble.right": { e: "M3.5 15.38V3.5H12A3.5 3.5 0 0 1 15.5 7V12.5H8z", p: "M17.75 8.5H18A2.5 2.5 0 0 1 20.5 11V20.38L16 17.5H9.5V15", cut: false, fade: "p" },
  video: { e: VIDEO },
  "video.slash": { e: VIDEO, p: SLASH, keep: true },
  at: { p: `${circle(12, 12, 4)}M16 8V13.5A2.5 2.5 0 0 0 21 13.5V12A9 9 0 1 0 17.5 19.1` },
  number: { p: "M9.5 4L7.5 20M16.5 4L14.5 20M4.5 9H20.5M3.5 15H19.5" },
  "bell.badge": { e: BELL, f: circle(19.5, 4.25, 1.75) },
  "bell.slash": { e: BELL, p: SLASH, keep: true },
  megaphone: { e: "M3.5 8.5H8L17 4V20L8 15.5H3.5z", p: "M8 15.43V20.5H11.5V17.18M19.5 9A4.5 4.5 0 0 1 19.5 15", cut: false, fade: "p" },
  "antenna.radiowaves.left.and.right": { p: "M12 11.35V20M6.5 5A7.8 7.8 0 0 0 6.5 16M17.5 5A7.8 7.8 0 0 1 17.5 16M9 7.5A4.3 4.3 0 0 0 9 13.5M15 7.5A4.3 4.3 0 0 1 15 13.5", po: disc(12, 10.5, 0.85, 0.5) },
  headset: { e: "M4 11.5H8V18.5H4zM16 11.5H20V18.5H16z", p: "M4 11.57V11A8 8 0 0 1 20 11V11.57", po: out("M18 18.43V21.5H13", "end"), cut: false, fade: "p" },
  headphones: { e: "M4 13H8V20H4zM16 13H20V20H16z", p: "M4 13.07V12A8 8 0 0 1 20 12V13.07", cut: false, fade: "p" },
  "phone.down": { p: "M2.5 12.25A11.53 11.53 0 0 1 21.5 12.25V16.75L16.25 15.25V12.35A7.7 7.7 0 0 0 7.75 12.35V15.25L2.5 16.75z", pf: "=" },
  "phone.arrow.down.left": { e: PHONE, po: out("M20.5 3.5L15 9") + out("M15 4.5V9H19.5"), cut: false },
  "phone.arrow.up.right": { e: PHONE, po: out("M15 9L20.5 3.5") + out("M16 3.5H20.5V8"), cut: false },

  creditcard: { e: surface(2.5, 5, 21.5, 19), c: "M2.5 10H21.5M6 15H10.5" },
  banknote: { e: surface(2.5, 6, 21.5, 18), c: `${circle(12, 12, 3)}M5.25 12H6.75M17.25 12H18.75` },
  cart: { po: out("M3 4.5H5.5L7.9 15H18.5L20.5 7.5H6.19", "start") + disc(9.5, 19.5, 0.65, 0.5) + disc(17, 19.5, 0.65, 0.5) },
  bag: { e: "M6 8.5H18L19 21H5z", p: "M9 11V7A3 3 0 0 1 15 7V11", cut: false, fade: "p" },
  tag: { e: "M3.5 3.5H12L20.75 12.25 12.25 20.75 3.5 12z", co: disc(8, 8, 0.35, 0.5) },
  percent: { e: circle(7.5, 7.5, 2.5) + circle(16.5, 16.5, 2.5), p: "M18 6L6 18", cut: false },
  gift: { e: "M4.5 11H19.5V20.5H4.5z", c: "M12 11V20.5", p: "M3 7.5H21V11H3zM12 7.5V11M12 7.5A4.5 4.5 0 0 0 7.5 3V7.5M12 7.5A4.5 4.5 0 0 1 16.5 3V7.5", cut: false, fade: "e" },
  receipt: { e: "M5.5 20.5V3.5H14A4.5 4.5 0 0 1 18.5 8V20.5L16.33 19 14.17 20.5 12 19 9.83 20.5 7.67 19z", c: "M9 8.5H14M9 12H15", co: out("M9 15.5H12", "end") },
  "wallet.pass": { e: surface(3.5, 4.5, 20.5, 19.5), c: "M3.5 9.5H20.5M14.5 14.5H17.5" },
  storefront: { e: "M4 9.87V20.5H20V9.87", p: "M16.5 8A2.25 2.25 0 0 0 21 8V7L19 3.5H5L3 7V8A2.25 2.25 0 0 0 7.5 8M7.5 8A2.25 2.25 0 0 0 12 8M12 8A2.25 2.25 0 0 0 16.5 8", c: `M9.75 20.5${DOOR}20.5`, cut: false, fade: "e" },
  "dollarsign.circle": { e: CIRCLE, po: out("M15 8H10.9A2 2 0 0 0 8.9 10A2 2 0 0 0 10.9 12H13.1A2 2 0 0 1 15.1 14A2 2 0 0 1 13.1 16H9", "both") + out("M12 5.5V8") + out("M12 16V18.5") },
  "eurosign.circle": { e: CIRCLE, p: "M16 8.6A4.6 4.6 0 1 0 16 15.4M6.75 10.75H13.5M6.75 13.25H13.5" },
  "bitcoinsign.circle": { e: CIRCLE, p: "M9 7.5H12.75A2 2 0 0 1 12.75 11.5H9zM9 11.5H13.25A2.25 2.25 0 0 1 13.25 16H9zM10.5 5.75V7.5M13 5.75V7.5M10.5 16V17.75M13 16V17.75" },
  "chart.candlestick": { e: "M5 8H8V14H5zM10.5 5H13.5V12H10.5zM16 10H19V17H16z", p: "M6.5 4.5V8.07M6.5 13.93V18M12 2V5.07M12 11.93V15.5M17.5 6.5V10.07M17.5 16.93V21", cut: false },
  "chart.line.downtrend.xyaxis": { p: "M7.5 7L11 12 14 9 19 16M14.75 16H19V11.75", po: out("M4 4V20H20", "start") },
  piggybank: { e: "M10 6.5H14.5L18 4.25V8.25L20 10.75H21.5V15H19.6L17.5 17.25V20H14V18.5H10V20H6.5V17.4A6 6 0 0 1 10 6.5z", c: "M9.5 9.5H12.5", co: disc(16.5, 11.75, 0.2, 0.5), p: "M4.5 10A2 2 0 0 1 2.5 8", cut: false },

  iphone: { e: surface(6, 2.5, 18, 21.5), c: "M10 5.5H14" },
  ipad: { e: surface(3.5, 3, 20.5, 21), c: "M10.5 18H13.5" },
  laptopcomputer: { e: surface(4, 5, 20, 16), p: "M2 19.5H22", cut: false },
  desktopcomputer: { e: surface(3, 4, 21, 16), p: "M12 15.93V20M7.5 20H16.5", cut: false },
  watch: { e: surface(7, 6, 17, 18, 2.5), p: "M9.5 6.07V3H14.5V6.07M9.5 17.93V21H14.5V17.93", cut: false },
  keyboard: { e: surface(2.5, 6.5, 21.5, 17.5), c: "M8 15H16", co: [9.5, 12.25].flatMap((y) => [6.25, 10.08, 13.92, 17.75].map((x) => block(x, y, 0.1, 0.45))).join("") },
  computermouse: { e: "M7 9A5 5 0 0 1 17 9V15A5 5 0 0 1 7 15z", co: out("M12 4V8.5", "end") },
  "battery.100": { ...BATTERY, f: CHARGE },
  "battery.50": { ...BATTERY, f: "M5 9.75H11V14.25H5z", h: "M12 9.75H17V14.25H12z" },
  "battery.25": { ...BATTERY, f: "M5 9.75H8V14.25H5z", h: "M9 9.75H17V14.25H9z" },
  "battery.100.bolt": { ...BATTERY, f: CHARGE, h: "M12.5 8.25L8.25 12.75H10.75L9.5 15.75L13.75 11.25H11.25z" },
  bolt: { p: "M10 3.5H16.5L14 9.5H18.5L8.5 19 10 13.5H6z", pf: "M9.49 2.75L17.63 2.75L15.13 8.75L20.38 8.75L7.07 21.39L9.02 14.25L4.89 14.25z" },
  power: { p: "M12 3V12M7.05 7.05A7 7 0 1 0 16.95 7.05" },
  wifi: { p: "M2.5 9A14 14 0 0 1 21.5 9M5.5 12.5A9.5 9.5 0 0 1 18.5 12.5M8.5 16A5 5 0 0 1 15.5 16", po: disc(12, 19.25, 0.35, 0.5) },
  "wifi.slash": { p: "M2.5 9A14 14 0 0 1 21.5 9M5.5 12.5A9.5 9.5 0 0 1 18.5 12.5M8.5 16A5 5 0 0 1 11.75 14.58M4 4L20 20", po: disc(12, 19.25, 0.35, 0.5) },
  bluetooth: { p: "M7 7.5L17 16 12 20V4L17 8 7 16.5" },
  cellularbars: { e: "M2.75 20V15.5H5.5V20zM8 20V12H10.75V20zM13.25 20V8.5H16V20zM18.5 20V4.5H21.25V20z" },
  edge: { p: "M16.5 5.5H8V18.5H16.5", po: out("M8 12H14.5", "end") },
  "2g": { po: word("2G", 4.5, 7.2, 1.6) },
  "3g": { po: word("3G", 4.5, 7.2, 1.6) },
  "4g": { po: word("4G", 4.5, 7.2, 1.6) },
  "5g": { po: word("5G", 4.5, 7.2, 1.6) },
  lte: { po: word("LTE", 2.75, 8.7, 1.1, 2.4) },
  cpu: { e: surface(6, 6, 18, 18), c: surface(9.5, 9.5, 14.5, 14.5), p: "M9 6.07V3M12 6.07V3M15 6.2V3M9 21V17.93M12 21V17.93M15 21V17.93M6.07 9H3M6.07 12H3M6.07 15H3M21 9H17.8M21 12H17.93M21 15H17.93", cut: false },
  memorychip: { e: surface(4, 6, 20, 16), co: [8, 12, 16].map((x) => out(`M${x} 9.5V12.75`, "end")).join(""), p: "M6.5 15.93V19M10.17 15.93V19M13.83 15.93V19M17.5 15.93V19", cut: false },
  sdcard: { e: surface(6, 3.5, 18, 20.5), co: [9, 12, 15].map((x) => out(`M${x} 7V10`, "end")).join("") },
  airplane: { p: "M10.5 9V4.5A1.5 1.5 0 0 1 13.5 4.5V9L21 13.5V16L13.5 13.5V17.5L15.5 19V21L12 20 8.5 21V19L10.5 17.5V13.5L3 16V13.5z", pf: "=" },
  tv: { e: surface(3, 5, 21, 17), p: "M8 20.5H16", cut: false },
  powerplug: { e: "M6.5 7.5H17.5V11A5.5 5.5 0 0 1 6.5 11z", po: out("M9 3V7.57", "start") + out("M15 3V7.57", "start") + out("M12 16.43V21", "end"), cut: false },

  alarm: { e: circle(12, 13, 7.5), co: out("M12 8.75V13.25L14.75 15", "start"), p: "M4.75 5.75L7.75 2.75M19.25 5.75L16.25 2.75", cut: false },
  timer: { e: circle(12, 13.5, 7.5), co: out("M12 9.25V14.25", "start"), p: "M9.5 3H14.5M12 3V6.07", cut: false },
  hourglass: { e: SAND_TOP + SAND_FOOT, p: PLATES, cut: false },
  "hourglass.bottomhalf.filled": { e: SAND_TOP + SAND_FOOT, f: SAND_FOOT, h: "M9.25 5H14.75V6.4L12 9.45 9.25 6.4z", p: PLATES, cut: false },
  "calendar.badge.plus": { e: MONTH, c: "M3.5 10.5H20.5M12 12.75V18.25M9.25 15.5H14.75", po: PINS, cut: false },
  "calendar.badge.clock": { e: circle(17, 17, 4.5), c: "M17 14.75V17L18.75 18.1", p: "M11 20.5H3.5V5.5H15.5A5 5 0 0 1 20.5 10.5H3.5", po: PINS, pf: `M3.5 5.5V9.75H20.44A5 5 0 0 0 15.5 5.5zM3.5 11.25V20.5H20.5V11.25z${PINS}`, fade: "p" },
  "clock.arrow.circlepath": { po: out("M4.22 11.2V12A7.78 7.78 0 1 0 6.5 6.5", "start") + out("M6.5 2.25V6.5H10.5") + out("M12 8.25V12.5L15 14.4", "start") },

  "questionmark.circle": { e: CIRCLE, po: out("M9.67 8.31A2.75 2.75 0 0 1 12.25 6.5A2.75 2.75 0 0 1 15 9.25A2.75 2.75 0 0 1 12.25 12H12V13.5", "end") + shard(12, 15.5, "top", 1.1, 0.9) },
  "exclamationmark.circle": { e: CIRCLE, po: BANG },
  "ellipsis.circle": { e: CIRCLE, po: [8, 12, 16].map((x) => disc(x, 12, 0.25, 0.5)).join("") },
  nosign: { e: CIRCLE, p: "M5.64 5.64L18.36 18.36", keep: true },
  lightbulb: { e: "M9.5 16.5V14.45A6 6 0 1 1 14.5 14.45V16.5z", p: "M9.5 19H14.5M10.75 21.5H13.25", cut: false, fade: "p" },
  gauge: { p: "M4.5 17A8 8 0 1 1 19.5 17M12.39 16.36L15 12", po: disc(12, 17, 0.75, 0.5) },
  "progress.indicator": { po: out("M12 3A9 9 0 0 0 3 12A9 9 0 0 0 12 21A9 9 0 0 0 21 12V11.5", "end") },

  "chevron.left.forwardslash.chevron.right": { p: "M8 7L3 12 8 17M16 7L21 12 16 17M14 4L10 20" },
  curlybraces: { p: "M9.25 4H8.5A2.5 2.5 0 0 0 6 6.5V9.75A2.25 2.25 0 0 1 3.75 12M2.4 12H3.75A2.25 2.25 0 0 1 6 14.25V17.5A2.5 2.5 0 0 0 8.5 20H9.25M14.75 4H15.5A2.5 2.5 0 0 1 18 6.5V9.75A2.25 2.25 0 0 0 20.25 12M21.6 12H20.25A2.25 2.25 0 0 0 18 14.25V17.5A2.5 2.5 0 0 1 15.5 20H14.75" },
  "arrow.triangle.branch": { e: circle(6, 4.5, 2.5) + circle(6, 19.5, 2.5) + circle(18, 8, 2.5), p: "M6 6.93V17.07M18 10.43A6 6 0 0 1 12 16.5H6", cut: false },
  "arrow.triangle.merge": { e: circle(6, 4.5, 2.5) + circle(18, 4.5, 2.5) + circle(12, 19.5, 2.5), p: "M6 6.93V9.5A4 4 0 0 0 10 13.5H14A4 4 0 0 0 18 9.5V6.93M12 13.5V17.07", cut: false },
  "arrow.triangle.pull": { e: circle(6, 4.5, 2.5) + circle(6, 19.5, 2.5) + circle(18, 19.5, 2.5), p: "M6 6.93V17.07M13 4.5H15.5A2.5 2.5 0 0 1 18 7V17.07M15.5 2L13 4.5 15.5 7", cut: false },
  "point.3.connected.trianglepath.dotted": { e: circle(12, 5, 2.5) + circle(5, 18.5, 2.5) + circle(19, 18.5, 2.5), p: "M10.88 7.16L6.12 16.34M13.12 7.16L17.88 16.34M7.43 18.5H16.57", cut: false },
  ladybug: { e: circle(12, 14.5, 6.5), c: "M12 8V21", co: [[8.75, 12.5], [15.25, 12.5], [9, 16.75], [15, 16.75]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join(""), p: "M9 3.5L10.37 8.28M15 3.5L13.63 8.28M5.88 12.5H2.75M18.12 12.5H21.25M6.32 17.51L3.75 19.25M17.68 17.51L20.25 19.25", cut: false },
  hammer: { e: "M9.5 6L12.5 3 20.5 11 17.5 14z", p: "M12.75 9.25L3.5 18.5 5.5 20.5 14.75 11.25", cut: false },
  wrench: { p: "M17 4A5.5 5.5 0 0 0 9.82 11.18L3.75 17.25 6.75 20.25 12.82 14.18A5.5 5.5 0 0 0 20 7L16.25 10.75 13.25 7.75z", pf: "=" },
  puzzlepiece: { p: "M6 18V14A2 2 0 1 1 6 10V6H10A2 2 0 1 1 14 6H16A2 2 0 0 1 18 8V10A2 2 0 1 1 18 14V18H14A2 2 0 1 1 10 18z", pf: "=" },
  cube: { e: CUBE, c: FACES },
  shippingbox: { e: CUBE, c: `${FACES}M8 5.25L16 9.75` },
  command: { p: "M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9zM15 9H17.5A2.5 2.5 0 1 0 15 6.5V9zM9 15V17.5A2.5 2.5 0 1 1 6.5 15H9zM15 15V17.5A2.5 2.5 0 1 0 17.5 15H15zM9 9H15V15H9z" },
  option: { p: "M3.5 6.5H8.5L15.5 17.5H20.5M14.5 6.5H20.5" },
  control: { p: "M5.5 15L12 8.5 18.5 15" },
  shift: { p: "M12 4L4 12.5H8.5V20H15.5V12.5H20z", pf: "=" },
  "delete.left": { e: "M8.5 19L2.5 12 8.5 5H16.5A4.5 4.5 0 0 1 21 9.5V19z", c: "M11.25 9.25L16.75 14.75M16.75 9.25L11.25 14.75" },
  return: { po: out("M20 6V9.5A4.5 4.5 0 0 1 15.5 14H4", "start") + out("M8.5 9.5L4 14L8.5 18.5") },
  macwindow: { e: surface(3, 4, 21, 20), c: "M3 9.5H21", co: disc(6.5, 6.75, 0.1, 0.5) + disc(9.75, 6.75, 0.1, 0.5) },
  cat: { e: "M5 4.5L8.5 8H15.5L19 4.5V13A7 7 0 0 1 5 13z", c: "M10.75 16L12 14.75 13.25 16", co: disc(9.25, 11.5, 0.1, 0.5) + disc(14.75, 11.5, 0.1, 0.5), p: "M2.5 14.5H5.23M18.77 14.5H21.5", cut: false },
  function: { p: "M16 4.5H14.5A2 2 0 0 0 12.5 6.3L11.2 18A2 2 0 0 1 9.2 19.8H7.75M8.25 10.5H15.75" },
  plusminus: { p: "M12 4V14.5M6.75 9.25H17.25M6.75 19H17.25" },

  gamecontroller: { e: "M4.75 6H15.5A4.5 4.5 0 0 1 19.9 9.56L21.75 18.25H18L15.25 14.25H8.75L6 18.25H2.25z", c: "M8.25 8.5V12M6.5 10.25H10", co: disc(16.75, 9.4, 0.1, 0.5) + disc(14.25, 11.1, 0.1, 0.5) },
  "gamecontroller.grips": { e: PAD, c: circle(8, 9.5, 1.75), co: disc(13, 11.75, 0.35, 0.5) + disc(14.5, 8.25, 0.1, 0.5) + disc(16.75, 10.1, 0.1, 0.5) },
  "gamecontroller.touchpad": { e: PAD, c: "M9.5 5V8.5H14.5V5", co: [[6.75, 9], [17.25, 9], [9.25, 11.9], [14.75, 11.9]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join("") },
  "gamecontroller.split": { e: surface(2.5, 6.5, 21.5, 17.5), c: "M8 6.5V17.5M16 6.5V17.5", co: [[5.25, 10], [5.25, 14], [18.65, 10], [18.65, 14]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join("") },
  dpad: { e: DPAD, co: arm(0, -1) + arm(0, 1) + arm(-1, 0) + arm(1, 0) },
  "dpad.up": { e: DPAD, f: "M9 3H15V[9 .5]H9z", h: arm(0, -1) },
  "dpad.down": { e: DPAD, f: "M9 [15 -.5]H15V21H9z", h: arm(0, 1) },
  "dpad.left": { e: DPAD, f: "M3 9H[9 .5]V15H3z", h: arm(-1, 0) },
  "dpad.right": { e: DPAD, f: "M[15 -.5] 9H21V15H[15 -.5]z", h: arm(1, 0) },
  "a.circle": button("A"),
  "b.circle": button("B", 9.75),
  "x.circle": button("X"),
  "y.circle": button("Y"),
  "triangle.circle": { e: CIRCLE, c: "M12 7.5L16 14.5H8z" },
  "square.circle": { e: CIRCLE, c: "M8.5 8.5H15.5V15.5H8.5z" },
  "circle.circle": { e: CIRCLE, c: circle(12, 12, 3.75) },
  "l.joystick": button("L", 9.9),
  "r.joystick": button("R", 9.75),
  "l1.rectangle.roundedbottom": bumper("L1"),
  "r1.rectangle.roundedbottom": bumper("R1"),
  "l2.rectangle.roundedtop": trigger("L2"),
  "r2.rectangle.roundedtop": trigger("R2"),
  "lb.rectangle.roundedbottom": bumper("LB"),
  "rb.rectangle.roundedbottom": bumper("RB"),
  "lt.rectangle.roundedtop": trigger("LT"),
  "rt.rectangle.roundedtop": trigger("RT"),
  "zl.rectangle.roundedtop": trigger("ZL"),
  "zr.rectangle.roundedtop": trigger("ZR"),
  "line.3.horizontal.circle": { e: CIRCLE, c: "M7.5 8.75H16.5M7.5 12H16.5M7.5 15.25H16.5" },
  "house.circle": { e: CIRCLE, c: "M8 16V11L12 7.5 16 11V16z" },
  trophy: { e: "M7.5 3.5H16.5V9A4.5 4.5 0 0 1 7.5 9zM8.5 20.5V17H15.5V20.5z", p: "M7.57 5.5H4.25V7A3.25 3.25 0 0 0 7.5 10.25H7.75M16.43 5.5H19.75V7A3.25 3.25 0 0 1 16.5 10.25H16.25M12 13.43V17.07M6.5 20.5H17.5", cut: false },
  dice: { e: SQUARE, co: [[8, 8], [16, 8], [12, 12], [8, 16], [16, 16]].map(([x, y]) => disc(x, y, 0.35, 0.5)).join("") },

  stop: { p: "M5.5 5.5H18.5V18.5H5.5z", pf: "=" },
  backward: { p: "M11.5 5.75L4 12 11.5 18.25zM20.25 5.75L12.75 12 20.25 18.25z", pf: "=" },
  forward: { p: "M12.5 5.75L20 12 12.5 18.25zM3.75 5.75L11.25 12 3.75 18.25z", pf: "=" },
  "backward.end": { p: "M5.5 5.5V18.5M19 5.5L9.5 12 19 18.5z", pf: "M4.75 5.5H6.25V18.5H4.75zM19 5.5L9.5 12 19 18.5z" },
  "forward.end": { p: "M18.5 5.5V18.5M5 5.5L14.5 12 5 18.5z", pf: "M17.75 5.5H19.25V18.5H17.75zM5 5.5L14.5 12 5 18.5z" },
  "play.rectangle": { e: RECTANGLE, c: "M10 8.5V15.5L15.75 12z" },
  "record.circle": { e: CIRCLE, f: circle(12, 12, 4), h: `${circle(12, 12, 5.75)}M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12z` },
  shuffle: { po: out("M3.5 7H7.5L15 17H20.5", "start") + out("M17 13.5L20.5 17L17 20.5") + out("M3.5 17H7.5L9.93 13.76", "start") + out("M12.57 10.24L15 7H20.5") + out("M17 3.5L20.5 7L17 10.5") },
  repeat: { po: out("M4.5 12.5V11A4 4 0 0 1 8.5 7H19.5", "start") + out("M16 3.5L19.5 7L16 10.5") + out("M19.5 11.5V13A4 4 0 0 1 15.5 17H4.5", "start") + out("M8 13.5L4.5 17L8 20.5") },
  "speaker.wave.2": { e: SPEAKER, p: "M15.13 9.04A5.5 5.5 0 0 1 15.13 14.96M18.5 6.88A9.5 9.5 0 0 1 18.5 17.12", cut: false, fade: "p" },
  "speaker.slash": { e: SPEAKER, p: "M15.5 9.25L21 14.75M21 9.25L15.5 14.75", cut: false },
  mic: { e: MIC, p: STAND, cut: false, fade: "p" },
  "mic.slash": { e: MIC, p: STAND + SLASH, keep: true, fade: "e" },
  "music.note": { p: "M9 17.75V4.5H15A4 4 0 0 1 19 8.5V17.75", f: circle(6.5, 17.75, 2.5) + circle(16.5, 17.75, 2.5) },
  waveform: { p: "M4 9.5V14.5M8 6V18M12 3V21M16 8V16M20 9.5V14.5" },
  film: { e: surface(3, 4, 21, 20), c: "M7 4V20M17 4.21V20M3 9.5H7M3 14.5H7M17 9.5H21M17 14.5H21" },

  "lock.open": { e: surface(5, 10.5, 19, 20.5), p: "M8 10.57V7.5A4 4 0 0 1 15.37 5.35", cut: false, fade: "p" },
  key: { e: circle(15.5, 8.5, 5), h: circle(16.75, 7.25, 1.25), p: "M12 12L3.5 20.5M5.5 18.5L7.75 20.75M8.5 15.5L10.75 17.75", cut: false },
  shield: { e: SHIELD },
  "checkmark.shield": { e: SHIELD, po: out("M8 11.75L10.75 14.5L16 8.75", "start") },
  "exclamationmark.shield": { e: SHIELD, po: BANG },
  "checkmark.seal": { e: SEAL, po: TICK },
  "xmark.seal": { e: SEAL, p: CROSS },
  touchid: { p: "M4 7.88A9.5 9.5 0 0 1 20 7.88", po: out("M5.75 18.5V13A6.25 6.25 0 0 1 12 6.75A6.25 6.25 0 0 1 18.25 13V17", "both") + out("M8.9 21V13A3.1 3.1 0 0 1 12 9.9A3.1 3.1 0 0 1 15.1 13V20", "both") + out("M12 13V19", "end") },
  faceid: { p: "M3.5 8V3.5H8M15.5 3.5H16A4.5 4.5 0 0 1 20.5 8V8.5M20.5 16V20.5H16M8 20.5H3.5V16M8.5 8.75V11M15.5 8.75V11M12 8.75V13H10.5M8.5 15A5 5 0 0 0 15.5 15" },
  "eye.slash": { e: EYE, p: circle(12, 12, 3) + SLASH, keep: true },
  accessibility: { e: CIRCLE, c: "M7.25 10.25H16.75M12 10.25V14L9.25 17.75M12 14L14.75 17.75", co: disc(12, 7, 0.4, 0.5) },
  ear: { po: out("M6 11.5V10A6 6 0 0 1 12 4A6 6 0 0 1 17.196 13L13.37 19.625A2.75 2.75 0 0 1 8.67 19.73", "start"), p: "M9.25 10.5V10A2.75 2.75 0 1 1 14.38 11.38L13 13.76" },
  "figure.roll": { e: circle(8.5, 16, 4.5), p: "M11 6.5V12.3H16.25L18.25 19.5H21M11 9H15.5", po: disc(11, 3.9, 0.5, 0.5), cut: false },

  "slider.horizontal.3": { e: circle(9, 7, 2.25) + circle(15, 12, 2.25) + circle(8, 17, 2.25), p: "M3.5 7H6.82M11.18 7H20.5M3.5 12H12.82M17.18 12H20.5M3.5 17H5.82M10.18 17H20.5", cut: false },
  "switch.2": { e: circle(9, 7, 2.5) + circle(15, 17, 2.5), p: "M3.5 7H6.57M11.43 7H20.5M3.5 17H12.57M17.43 17H20.5", cut: false },
  "line.3.horizontal.decrease": { p: "M3.5 7H20.5M6.75 12H17.25M10 17H14" },
  pin: { e: "M7 3.5H17L15 6.5V10.5L17.5 14.5H6.5L9 10.5V6.5z", po: out("M12 14.43V21", "end"), cut: false },
  paintbrush: { e: "M3.5 20.5V18.5A6 6 0 0 1 9.5 12.5A3 3 0 0 1 12.5 15.5A5 5 0 0 1 7.5 20.5z", p: "M11.57 13.43L20.25 4.75", cut: false },
  paintpalette: { e: "M12 3.5A8.5 8.5 0 0 0 12 20.5H13.5V17A3 3 0 0 1 16.5 14H20.26A8.5 8.5 0 0 0 12 3.5z", co: [[7.67, 14.5], [7.67, 9.5], [12, 7], [16.33, 9.5]].map(([x, y]) => disc(x, y, 0.35, 0.5)).join("") },

  circle: { p: CIRCLE, pf: "=" },
  square: { p: SQUARE, pf: "=" },
  triangle: { p: "M12 4.5L20.66 19.5H3.34z", pf: "=" },
  diamond: { p: "M12 3L21 12 12 21 3 12z", pf: "=" },
  hexagon: { p: "M12 3L19.79 7.5V16.5L12 21 4.21 16.5V7.5z", pf: "=" },
  capsule: { p: "M8 7H16A5 5 0 0 1 16 17H8A5 5 0 0 1 8 7z", pf: "=" },
  rectangle: { p: surface(3, 5.5, 21, 18.5), pf: "=" },
  seal: { p: SEAL, pf: "=" },
  "circle.lefthalf.filled": { e: CIRCLE, f: "M12 3A9 9 0 0 0 12 21z", h: "M12 [3 1]A[9 -1] [9 -1] 0 0 1 12 [21 -1]z" },
  "circle.grid.3x3": { e: [5.5, 12, 18.5].flatMap((y) => [5.5, 12, 18.5].map((x) => circle(x, y, 1.75))).join("") },
  "rectangle.3.group": { e: surface(3.5, 4, 10.5, 10.5) + surface(13.5, 4, 20.5, 20) + surface(3.5, 13.5, 10.5, 20) },
  "rectangle.split.2x1": { e: RECTANGLE, c: "M12 5V19" },
  "rectangle.split.3x1": { e: RECTANGLE, c: "M9 5V19M15 5V19" },
  "rectangle.split.1x2": { e: RECTANGLE, c: "M3 12H21" },
  "square.3.layers.3d": { e: "M4 8.5L12 4 20 8.5 12 13z", p: "M4 12.5L12 17 20 12.5M4 16.5L12 21 20 16.5", cut: false, fade: "p" },
  "square.on.square": { e: surface(8.5, 8.5, 20.5, 20.5), p: UNDER, pf: `${UNDER}H8.5z`, fade: "p" },
  "circle.dashed": { p: Array.from({ length: 8 }, (_, i) => `M${polar(9, i * 45 - 14)}A9 9 0 0 1 ${polar(9, i * 45 + 14)}`).join("") },

  "person.badge.plus": { e: PERSON_LEFT, p: "M19.25 10.25V15.75M16.5 13H22", cut: false },
  "person.badge.minus": { e: PERSON_LEFT, p: "M16.5 13H22", cut: false },
  "person.crop.circle": { e: CIRCLE, p: `${circle(12, 9, 2.75)}M6.28 18.95A6 6 0 0 1 17.72 18.95` },
  "person.crop.square": { e: SQUARE, p: `${circle(12, 9.25, 2.75)}M6.02 20.5A6 6 0 0 1 17.98 20.5` },
  "person.wave.2": { e: PERSON_LEFT, p: "M16.32 4.96A7.5 7.5 0 0 1 16.32 13.04M19.27 3.07A11 11 0 0 1 19.27 14.93", cut: false, fade: "p" },

  map: { e: "M3.5 6.5L9 4 15 6.5 20.5 4V17.5L15 20 9 17.5 3.5 20z", c: "M9 4V17.5M15 6.5V20" },
  mappin: { e: "M12 20.75L6.64 12.92A6.5 6.5 0 1 1 17.36 12.92z", c: circle(12, 9.25, 2.5) },
  "mappin.and.ellipse": { e: "M12 16.5L7.9 10.61A5 5 0 1 1 16.1 10.61z", c: circle(12, 7.75, 2), p: "M6.5 17.2A8.25 2.75 0 1 0 17.5 17.2", cut: false, fade: "p" },
  location: { p: "M19.5 4.5L4.75 10.75 11.5 12.5 13.25 19.25z", pf: "=" },
  "location.north": { p: "M12 5.5L18 19.5 12 16 6 19.5z", pf: "=" },
  compass: { e: CIRCLE, c: "M15 9L13.5 13.5 9 15 10.5 10.5z" },
  globe: { e: CIRCLE, c: "M3 12H21M12 3A12.67 12.67 0 0 0 12 21A12.67 12.67 0 0 0 12 3" },
  "signpost.right": { e: "M5 5.5H16L19.5 9 16 12.5H5z", p: "M10.5 12.43V21M7 21H14", po: out("M10.5 5.57V2.75", "end"), cut: false },
  car: { e: "M4 17V10.5L6 5H15.9A3 3 0 0 1 18.72 6.97L20 10.5V17z", c: "M4 10.5H20M7 13.75H9M15 13.75H17", p: "M6.5 16.93V20M17.5 16.93V20", cut: false },
  bus: { e: surface(4, 3, 20, 18.5), c: "M4 8H20M4 13H20M7 15.9H9M15 15.9H17", p: "M7 18.43V21M17 18.43V21", cut: false },
  flag: { e: surface(4.25, 5, 19.75, 14.5), po: out("M4.25 21V2.75", "end"), cut: false },
  "building.2": { e: `M3.5 20.5V9.5H11.5V20.5z${surface(11.5, 3.5, 20.5, 20.5)}`, c: "M6.5 13H8.5M6.5 16.5H8.5M15 7.5H17M15 11H17M15 14.5H17" },
  bicycle: { p: `${circle(5.25, 15.5, 3.5)}${circle(18.75, 15.5, 3.5)}M5.25 15.5H11.75L16 7.75H9.25L11.75 15.5M18.75 15.5L15.5 5.5H18.25M9.25 7.75L8.5 5.5M6.5 5.5H10.5` },
  motorcycle: { e: "M5.5 9.25H11.5L13 7.75H16.2L12 14.75H9.75L7.5 11.25z", p: `${circle(5.25, 15.25, 3.5)}${circle(18.75, 15.25, 3.5)}M5.25 15.25L7.54 11.18M18.75 15.25L15.6 5.75H18.35`, cut: false },
  sailboat: { e: "M3 16.5H21L18.5 20.5H5.5zM12 5.5V14H5zM12 7A7 7 0 0 1 19 14H12z", po: out("M12 16.57V2.75", "end"), cut: false },
  helicopter: { e: surface(9.75, 8.25, 20.75, 15.75, 4.5), c: "M16.25 8.25V12.75H20.75", p: "M6 4.75H20M13 4.75V8.32M10 19H20.5M12.5 15.68V19M18 15.68V19", po: out("M9.82 10.75H3.5V7.5", "end"), cut: false },
  "truck.box": { e: `${surface(2.5, 5, 14.5, 15)}${surface(14.5, 8.5, 21, 15, 3.5)}`, c: "M14.5 8.5V15M14.5 12H21", p: circle(7, 17, 2) + circle(17, 17, 2), cut: false },

  cloud: { e: CLOUD },
  "cloud.arrow.up": { e: CLOUD, co: out("M12 16V10", "start") + out("M9 13L12 10L15 13") },
  "cloud.arrow.down": { e: CLOUD, co: out("M12 9V15", "start") + out("M9 12L12 15L15 12") },
  "cloud.rain": { e: CLOUD_HIGH, po: [8, 12, 16].map((x) => out(`M${x} 18.75V21.5`, "both")).join(""), cut: false, fade: "p" },
  "cloud.bolt": { e: CLOUD_HIGH, po: out("M13 15.93L11 19H14L12 22"), cut: false, fade: "p" },
  "cloud.sun": { e: CLOUD_LOW, p: "M12.48 7.59A3 3 0 1 1 17.38 10.86M15.25 3.7V1.75M20.3 8.75H22.25M18.82 5.18L20.2 3.8M11.68 5.18L10.3 3.8", cut: false, fade: "p" },
  "cloud.moon": { e: CLOUD_LOW, p: "M13.39 7.43A4 4 0 0 1 16.16 2.77A4 4 0 0 0 21.13 7.74A4 4 0 0 1 17.3 10.6", cut: false, fade: "p" },
  "cloud.fog": { e: CLOUD_HIGH, p: "M4.5 18.75H19.5", po: out("M7.5 21.75H16.5", "end"), cut: false, fade: "p" },
  "cloud.snow": { e: CLOUD_HIGH, po: [[7.5, 18.75], [12, 18.75], [16.5, 18.75], [9.75, 21.75], [14.25, 21.75]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join(""), cut: false, fade: "p" },
  snowflake: { p: `M12 3V21M${polar(9, -30)}L${polar(9, 150)}M${polar(9, 30)}L${polar(9, 210)}${Array.from({ length: 6 }, (_, i) => `M${polar(8.07, i * 60 - 106.2)}L${polar(5.5, i * 60 - 90)}L${polar(8.07, i * 60 - 73.8)}`).join("")}` },
  wind: { po: out("M3 8.5H14.5A2.75 2.75 0 0 0 17.25 5.75A2.75 2.75 0 0 0 14.5 3H12.5", "end") + out("M3 12.5H17.5A3 3 0 0 1 20.5 15.5A3 3 0 0 1 17.5 18.5H15.5", "end") + out("M3 16.5H9.5A2.5 2.5 0 0 1 12 19A2.5 2.5 0 0 1 9.5 21.5H7.5", "end") },
  thermometer: { e: "M9.5 14.5V5A2.5 2.5 0 0 1 14.5 5V14.5A4 4 0 1 1 9.5 14.5z", co: out("M12 17.04V8.5", "end") + disc(12, 17.62, 0.6, 0.5) },
  umbrella: { e: "M3 12A9 9 0 0 1 21 12z", po: out("M12 11.93V18.5A2.25 2.25 0 0 0 14.25 20.75A2.25 2.25 0 0 0 16.5 18.5V17.5", "end"), cut: false, fade: "p" },
  drop: { p: "M12 3.75L17.02 10.53A6.25 6.25 0 1 1 6.98 10.53z", pf: "=" },
  flame: { p: "M5.5 14.5A11.05 11.05 0 0 1 8 7.5L10.25 10 13.25 3.25A14.68 14.68 0 0 1 18.5 14.5A6.5 6.5 0 0 1 12 21A6.5 6.5 0 0 1 5.5 14.5z", pf: "=" },

  crown: { e: "M3.5 19V7.5L7.75 11 12 5 16.25 11 20.5 7.5V19z", c: "M3.5 15H20.5" },
  rocket: { e: "M12 3.25A12.8 12.8 0 0 1 16.5 13V17H7.5V13A12.8 12.8 0 0 1 12 3.25zM7.5 12.25L3.75 16V20.25L7.5 17zM16.5 12.25L20.25 16V20.25L16.5 17z", c: circle(12, 10, 1.75), po: out("M12 16.93V21", "end"), cut: false },
  scope: { p: `${circle(12, 12, 8.5)}${circle(12, 12, 4)}M12 2V5M12 19V22M2 12H5M19 12H22` },
  "wand.and.stars": { p: "M3.5 20.5L12.5 11.5", f: spark(16, 7, 4.25, 1.2) + spark(19, 14.5, 2.5, 0.75) + spark(6.5, 6, 2.5, 0.75) },
  cursorarrow: { p: "M5 5L18.5 10.5 12.25 12.25 10.5 18.5z", pf: "=" },
  leaf: { e: "M19.5 4.5V11A8.5 8.5 0 0 1 11 19.5H4.5V13A8.5 8.5 0 0 1 13 4.5z", c: "M4.5 19.5L14.5 9.5" },
  graduationcap: { e: "M3.75 9.5L12 5.25 20.25 9.5 12 13.75z", p: "M6.5 10.85V16A8.5 8.5 0 0 0 17.5 16V10.85", po: out("M20.25 9.43V16.5", "end"), cut: false, fade: "p" },
  book: { e: "M12 7.5V19.5H3.5V4.5H9A3 3 0 0 1 12 7.5zM12 7.5V19.5H20.5V4.5H15A3 3 0 0 0 12 7.5z", h: "M[12 -.5] 4V20H[12 .5]V4z" },
  ticket: { e: "M3.5 6.5H17A3.5 3.5 0 0 1 20.5 10A2 2 0 0 0 20.5 14V17.5H3.5V14A2 2 0 0 0 3.5 10z", c: "M9.5 6.5V17.5" },
  "fork.knife": { p: "M4 3.5V8.5A3 3 0 0 0 10 8.5V3.5M7 3.5V20.5M19.5 20.5V3.5A4.5 4.5 0 0 0 15 8V13.5H19.5" },
  mug: { e: "M15 4.5V16.5H8A4.5 4.5 0 0 1 3.5 12V4.5z", p: "M14.93 7H17.5A2.75 2.75 0 0 1 17.5 12.5H14.93M3.5 20H15", cut: false },
  "cross.case": { e: surface(3, 7.5, 21, 20), c: "M12 11V16.5M9.25 13.75H14.75", p: "M8.5 7.57V4.5H13.5A2 2 0 0 1 15.5 6.5V7.57", cut: false },
  pawprint: { e: `M6.75 20.5V17.5A5.25 5.25 0 0 1 17.25 17.5V20.5z${circle(4.75, 10.75, 2)}${circle(19.25, 10.75, 2)}${circle(8.75, 5.25, 2)}${circle(15.25, 5.25, 2)}` },
  "moon.stars": { p: "M17 15.5A7 7 0 0 1 8.5 7A7 7 0 1 0 17 15.5z", pf: "=", f: spark(17.5, 6.25, 3.25, 0.95) + spark(20, 12.25, 2, 0.6) },
  equal: { p: "M4.5 9H19.5M4.5 15H19.5" },

  "face.smiling": { e: CIRCLE, c: `${EYES}M8 14A4.5 4.5 0 0 0 16 14` },
  "face.neutral": { e: CIRCLE, c: `${EYES}M8.5 15H15.5` },
  "face.frowning": { e: CIRCLE, c: `${EYES}M8 16.5A4.5 4.5 0 0 1 16 16.5` },
  "hand.thumbsup": { e: "M3.5 10.5H8.25L10.75 3.5H11A2.5 2.5 0 0 1 13.5 6V9.5H17.5A3 3 0 0 1 20.5 12.5V20H3.5z", c: "M7.5 10.5V20" },
  "hand.thumbsdown": { e: "M3.5 4H17.5A3 3 0 0 1 20.5 7V14.5H13.5V18A2.5 2.5 0 0 1 11 20.5H10.75L8.25 13.5H3.5z", c: "M7.5 4V13.5" },
  "hand.raised": { p: `${hand(8)}M11 5.5V11.5M14 5.5V11.5M17 8V11.5`, pf: fingers(8) },
  "hand.point.up": { p: "M9 13.75V3.5H12V10.5H16A4 4 0 0 1 20 14.5V16L18 21H11L4.25 13.75 6.25 11.75z", pf: "=" },
  "hand.wave": { p: `${hand(9)}M12 5.5V11.5M15 5.5V11.5M18 8V11.5`, pf: fingers(9), f: out("M6 5A6 6 0 0 0 4.5 8.5") + out("M3.5 2.5A9 9 0 0 0 2 7") },

  "figure.stand": { p: `${circle(12, 4.75, 2.25)}M12 9.5V15M6.5 13L12 9.5 17.5 13M8.75 21L12 15 15.25 21` },
  hair: { e: "M4.5 19.5V11A7.5 7.5 0 0 1 19.5 11V19.5H16.5V12A3 3 0 0 0 13.5 9L7.5 12V19.5z", p: "M7.5 13.5A4.5 4.5 0 0 0 16.5 13.5", cut: false },
  helmet: { e: "M4.5 17V14.5A7.5 7.5 0 0 1 19.5 14.5V17z", co: out("M12 7V12", "end"), p: "M2.5 17H21.5", cut: false },
  tshirt: { e: "M9 4L3.5 6.5V11.5H6.5V20.5H17.5V11.5H20.5V6.5L15 4A3 3 0 0 1 9 4z" },
  jacket: { e: "M8.5 3.5L3.5 6V20.5H20.5V6L15.5 3.5 12 8z", c: "M12 8V20.5M7 12.5V20.5M17 12.5V20.5" },
  gloves: { p: "M9.5 20.5V15.5L5 11.5 7 9.25 9.5 11.25V5.5H12.5V3.5H15.5V5.5H17A2 2 0 0 1 19 7.5V20.5zM12.5 5.5V10M15.5 5.5V10M9.5 16.5H19", pf: "M8.75 9.7V4.75H11.5V10.5H13V2.75H15.5V10.5H17V4.75H17.5A2.25 2.25 0 0 1 19.75 7V15.75H8.65L3.95 11.55 6.9 8.2zM8.75 17.25H19.75V21.25H8.75z" },
  pants: { e: "M6.5 3.5H17.5L19.5 20.5H14.5L12.75 10.5H11.25L9.5 20.5H4.5z", c: "M6.09 7H17.91" },
  shoe: { e: "M3.5 6.5H8.5L11.5 10.5H16A4.5 4.5 0 0 1 20.5 15V18H3.5z", c: "M3.5 15H20.5", co: out("M9.1 7.3L7.3 8.65") + out("M10.9 9.7L9.1 11.05") },
  underwear: { e: "M3.5 5.5H20.5V9A9 9 0 0 0 14 18H10A9 9 0 0 0 3.5 9z", c: "M3.5 9H20.5" },
  eyeglasses: { e: circle(6.75, 12.25, 3.75) + circle(17.25, 12.25, 3.75), p: "M10.12 10.75H13.88M3.22 10.97L2.25 7.75M20.78 10.97L21.75 7.75", cut: false },
  earring: { p: circle(12, 14.5, 5.5), po: out("M7.5 7.5V5.5A2.25 2.25 0 0 1 9.75 3.25A2.25 2.25 0 0 1 12 5.5V9", "start") },
  necklace: { e: "M12 15L14.25 17.75 12 20.75 9.75 17.75z", p: "M4.5 3.5A13 13 0 0 0 12 15.07A13 13 0 0 0 19.5 3.5", cut: false },
  bracelet: { e: Array.from({ length: 8 }, (_, i) => polar(7.75, i * 45).split(" ").map(Number)).map(([x, y]) => circle(x, y, 1.6)).join("") },
  anklet: { p: "M11.25 3V13.5L5.5 16.5V20.5H18.25V3", f: "M11.25 9H18.25V11.5H11.25z" },
  ring: { e: "M9.5 3H14.5L16.75 6 12 9.5 7.25 6z", p: circle(12, 15, 5.5), cut: false },
  vest: { e: "M6.5 3.5H9.5L12 7.5 14.5 3.5H17.5V7.5L19.5 10V20.5H4.5V10L6.5 7.5z", c: "M12 7.5V20.5M4.5 14.5H19.5" },
  parachute: { e: "M3.38 12.5A8.75 8.75 0 1 1 20.62 12.5A3.75 3.75 0 0 0 16.31 12.5A3.75 3.75 0 0 0 12 12.5A3.75 3.75 0 0 0 7.69 12.5A3.75 3.75 0 0 0 3.38 12.5zM10 17.5H14V21H10z", p: "M3.38 12.5L10.07 17.57M20.62 12.5L13.93 17.57M12 12.43V17.57", cut: false },
  hat: { e: `${surface(7.5, 6.5, 16.5, 15)}M2.5 15H21.5V17.75H2.5z`, c: "M7.5 12H16.5" },
  cap: { e: "M3.5 17V14A7 7 0 0 1 17.5 14H21.5V17z" },
  beanie: { e: "M5 15.5V12A7 7 0 0 1 19 12V15.5zM4 15.5H20V20H4z", c: "M4 15.5H20M8 15.5V20M12 15.5V20M16 15.5V20", f: circle(12, 3.75, 1.75) },
  "helmet.motorcycle": { e: "M3.5 19.5V12A8.5 8.5 0 0 1 20.5 12V15.5L17.5 19.5z", c: "M20.12 9.5H10V11.5A2.5 2.5 0 0 0 12.5 14H20.5M12.5 16.75H16.25" },
  "helmet.motocross": { e: "M3 19.5V12A7.5 7.5 0 0 1 10.5 4.5H15.5V9.5H10.5V14H16L20.5 17V19.5zM15.5 4.5H21L19 7.5H15.5z", c: "M13 16.75H16.5" },
  "vest.armor": { e: "M6.5 3.5H9.5V7H14.5V3.5H17.5V7.5L19.5 9.5V20.5H4.5V9.5L6.5 7.5z", c: "M4.5 12H19.5M8 15H16M8 17.75H16" },
  boot: { e: "M5 3.5H12V12.5H14.5A4.5 4.5 0 0 1 19 17V20.5H5z", c: "M5 17H19M5 6.5H12" },
  "shoe.heel": { e: "M3.5 18.5A4.5 4.5 0 0 1 8 14A18 18 0 0 0 17 6.5H20.5V18.5H18V10.5L9.5 18.5z" },
  shorts: { e: "M5 6.5H19L20.5 17.5H14.25L12.75 12.5H11.25L9.75 17.5H3.5z", c: "M4.59 9.5H19.41" },
  skirt: { e: "M7.5 4.5H16.5L20.5 19.5H3.5z", c: "M6.7 7.5H17.3M10 7.5L8.75 19.5M14 7.5L15.25 19.5" },
  hoodie: { e: "M8 6A4.5 4.5 0 0 1 16 6L20.5 8.5V20.5H3.5V8.5z", c: "M7 12.5V20.5M17 12.5V20.5", co: out("M8 6A4.5 4.5 0 0 0 16 6") + out("M10.5 8.18V12.5", "end") + out("M13.5 8.18V12.5", "end") },
  shirt: { e: "M8.5 3.5H15.5L20.5 6V20.5H3.5V6z", c: "M8.5 3.5L10 8 12 5.5 14 8 15.5 3.5M7 12.5V20.5M17 12.5V20.5", co: [10.5, 14, 17.5].map((y) => disc(12, y, 0, 0.5)).join("") },
  sunglasses: { f: "M3.5 8.5H10.5V12A3.5 3.5 0 0 1 3.5 12zM13.5 8.5H20.5V12A3.5 3.5 0 0 1 13.5 12z", p: "M2.5 8.5H21.5" },
  goggles: { e: "M3.5 16V11.5A3.5 3.5 0 0 1 7 8H17A3.5 3.5 0 0 1 20.5 11.5V16H15L13.5 14.5H10.5L9 16z", p: "M3.57 12H1.75M20.43 12H22.25", cut: false },
  mask: { e: "M4.5 10.5A7.5 7.5 0 0 1 19.5 10.5V14.5L16.5 20.5H7.5L4.5 14.5z", c: "M8 8.75H16V12.25H8zM10 16.25H14" },
  backpack: { e: surface(5, 6.5, 19, 21), c: "M5 11.5H19M8.5 14.5H15.5V18H8.5z", p: "M9.5 6.57V3.5H12.5A2 2 0 0 1 14.5 5.5V6.6", cut: false },
  beard: { e: "M5 10.5V13.5A7 7 0 0 0 19 13.5V10.5L15 13.5H9z", c: "M10.5 16.75H13.5", p: "M5 10.57V10.5A7 7 0 0 1 19 10.5V10.57", po: disc(9.5, 9.5, 0, 0.5) + disc(14.5, 9.5, 0, 0.5), cut: false },
  tattoo: { e: "M5.17 10A4 4 0 0 1 12 7.17A4 4 0 0 1 18.83 10H21L19.5 12 21 14H16.49L12 18.49 7.51 14H3L4.5 12 3 10z", co: out("M3 10H21") + out("M3 14H21") },
  dress: { e: "M8 3.5H10L12 6 14 3.5H16L15 9 20 20.5H4L9 9z", c: "M9 9H15" },

  pistol: { e: "M4 7H20V10.5H11L10 18H6L7 10.5H4z", p: "M10.6 13.5H14.5V10.43", cut: false },
  "pistol.m1911": { e: "M4 7H20.5V10H11L10 18H6.5L7.5 10H4z", p: "M10.65 13H14.5V9.93M4.05 7.05L2.5 5.5", cut: false },
  "pistol.magnum": { e: "M3.5 6H19L21 8V11H11.5L10.5 19H6.5L7.5 11H3.5z", p: "M11.12 14H15V10.93", cut: false },
  revolver: { e: "M13.5 7.5H21.5V10.5H13.5zM8.5 6H13.5V12.5H8.5zM8.5 8H5L3 18.5H6.5L8.5 12.5z", p: "M8.5 9.25H13.5M5.07 8.07L3.5 5.75M7.58 15.25H12.5V12.43", cut: false },
  "rifle.ak47": { e: "M2.5 9.5L8 8.5H15V11.5H8L2.5 14zM11 11.5A12 12 0 0 0 13.25 17.75L16 16.25A9 9 0 0 1 14.5 11.5z", p: "M14.93 9.5H22", po: SIGHT + GRIP, cut: false },
  "rifle.m4a1": { e: "M2.5 8.5H5.5V13.5H2.5zM8 8.5H15V11.5H8zM11.5 11.5H14.5L15 17H12z", p: "M5.43 10H8.07M14.93 9.5H22", po: SIGHT + GRIP, cut: false },
  "rifle.m16": { e: "M2.5 10L8 9.5H15V12.5H8L2.5 14.5zM11.5 12.5H14.5L15 17H12z", p: "M9 9.57V6.75H14V9.57M14.93 10.5H22", po: out("M19.5 10.5V7.75", "end") + out("M8.75 12.43L8 16", "end"), cut: false },
  "rifle.kar98k": { e: "M2.5 10L8 9H18V12H9L2.5 15z", p: "M17.93 10H22M12.5 11.93L13.25 13.5", f: circle(13.75, 14.75, 1.4), cut: false },
  "rifle.sniper": { e: "M2.5 12L7.5 11H15.5V14H11.5L10.5 17.5H7.5L7 14.5 2.5 16.5zM7.5 5H14.5V7.75H7.5z", p: "M15.43 12.5H22M11 7.68V11.07", cut: false },
  shotgun: { e: "M2.5 10.5L8 9H13V12H8.5L2.5 14.75zM15 9.5H20V12.5H15z", p: "M12.93 9.5H22", po: out("M10 11.93V14.75", "end"), cut: false },
  smg: { e: "M6 8H17V11.5H6zM11.5 11.5H14.5L15 17.5H12z", p: "M16.93 9.75H21.5M6.07 9.5H2.5V13", po: out("M8.5 11.43L7.75 15.5", "end"), cut: false },
  "smg.drum": { e: `M2.5 9.5L8 8H16V11H8L2.5 14z${circle(12.5, 14, 3)}`, p: "M15.93 9.5H22", po: out("M19 9.5V13", "end") + out("M8.25 10.93L7.5 14.75", "end"), cut: false },
  "launcher.rpg": { e: "M2.5 8L5.5 9.5H14.5V12.5H5.5L2.5 14zM14.5 11L17 7.5H18.5L21.5 11 18.5 14.5H17z", po: out("M8.5 12.43L8 16.25", "end") + out("M12 12.43L11.5 16.25", "end"), cut: false },
  knife: { e: "M10 9.5H17.5A4.5 4.5 0 0 1 22 14H10zM2.5 10H10V13.5H2.5z", p: "M10 7.5V16.5", cut: false },
  bat: { e: "M16.5 4A3.5 3.5 0 0 1 20 7.5L8.25 17.5 6.5 15.75z", p: "M7.4 16.6L5 19M3.25 17.25L6.75 20.75", cut: false },
  grenade: { e: `${circle(11.5, 14.5, 6)}M9.5 5H13.5V8.84A6 6 0 0 0 9.5 8.84z`, c: "M5.5 14.5H17.5", p: circle(7.25, 5.75, 2.25), po: out("M13.43 5H16.5L19.5 9.5", "end"), cut: false },
  ammo: { e: BULLETS.map((x) => `M${x} 19.5V9.5A7 7 0 0 1 ${x + 1.75} 5A7 7 0 0 1 ${x + 3.5} 9.5V19.5z`).join(""), c: BULLETS.map((x) => `M${x} 9.5H${x + 3.5}M${x} 16.5H${x + 3.5}`).join("") },
  crosshair: { p: `${circle(12, 12, 7)}M12 2.5V7.5M12 16.5V21.5M2.5 12H7.5M16.5 12H21.5`, po: disc(12, 12, 0.25, 0.5) },

  skull: { e: "M4.5 11A7.5 7.5 0 0 1 19.5 11V16H16.5V20.5H7.5V16H4.5z", c: "M10.5 17.5V20.5M13.5 17.5V20.5", co: disc(9, 11.25, 1.1, 0.5) + disc(15, 11.25, 1.1, 0.5) },
  sword: { e: "M20.5 3.5V6.5L10.5 16.5 7.5 13.5 17.5 3.5z", p: "M6 12L12 18M9 15L5.5 18.5", f: circle(4.75, 19.25, 1.4), cut: false },
  axe: { e: "M16.5 5H12.5L8 2.75A12 12 0 0 0 8 13.25L12.5 11H16.5z", po: out("M14.5 10.93V21.5", "end"), cut: false },
  pickaxe: { e: "M3 10.5V9A11 11 0 0 1 21 9V10.5A15 15 0 0 0 3 10.5z", po: out("M12 7.43V21", "end"), cut: false },
  tent: { e: "M12 5L3.5 20.5H20.5z", c: "M9 20.5L12 13 15 20.5", h: "M12 13L15.2 21H8.8z", p: "M12 5L10.77 2.75M12 5L13.23 2.75", cut: false },
  campfire: { e: "M7.32 11.35A7.96 7.96 0 0 1 9.12 6.31L10.74 8.11 12.9 3.25A10.57 10.57 0 0 1 16.68 11.35A4.68 4.68 0 0 1 12 16.03A4.68 4.68 0 0 1 7.32 11.35z", p: "M4.5 21L19.5 18M19.5 21L4.5 18", cut: false },
  flashlight: { e: `M3.5 7H6.5L10 9.5V14.5L6.5 17H3.5z${surface(10, 9.5, 20.5, 14.5)}`, c: "M13.5 12H16.5" },
  pill: { e: "M5.6 18.4A3.54 3.54 0 0 1 5.6 13.4L13.4 5.6A3.54 3.54 0 0 1 18.4 10.6L10.6 18.4A3.54 3.54 0 0 1 5.6 18.4z", c: "M9.5 9.5L14.5 14.5" },
  syringe: { e: "M13.5 6.5L17.5 10.5 9.5 18.5H5.5V14.5z", c: "M11 9L13.25 11.25M8.25 11.75L10.5 14", p: "M5.55 18.45L2.75 21.25M15.45 8.55L19.5 4.5M17.5 2.5L21.5 6.5", cut: false },
  bandage: { e: "M13.08 5.32A3 3 0 0 1 17.32 5.32L20.8 8.8 8.8 20.8 3.2 15.2z", c: "M11.5 6.9L17.1 12.5M6.9 11.5L12.5 17.1", co: disc(10.75, 10.75, 0.1, 0.5) + disc(13.25, 13.25, 0.1, 0.5) },
  bottle: { e: "M10 3.5H14V7L16.5 10V20.5H7.5V10L10 7z", c: "M7.5 12.5H16.5M7.5 16.5H16.5" },
  can: { e: "M5 6.5A9.67 9.67 0 0 1 19 6.5V17.5A9.67 9.67 0 0 1 5 17.5z", c: "M5 6.5A9.67 9.67 0 0 0 19 6.5M5 12A9.67 9.67 0 0 0 19 12M10.5 6.5H13.5" },
  jerrycan: { e: "M5 6.5H14L18 10.5V20.5H5z", c: "M8.5 11.5L14.5 17.5M14.5 11.5L8.5 17.5", p: "M7.5 6.57V3.5H12V6.57M15.95 8.55L18.5 6 20.25 7.75", cut: false },
  binoculars: { e: `${circle(7, 15.5, 4)}${circle(17, 15.5, 4)}M9.5 12.38V5.5H5L3.2 14.25M20.8 14.25L19 5.5H14.5V12.38`, p: "M9.43 9H14.57", cut: false },

  "face.bubble": { e: "M2.5 3.5H17A4.5 4.5 0 0 1 21.5 8V17.5H11.5L7 20.5V17.5H2.5z", co: disc(9, 10.5, 0.4, 0.5) + disc(15, 10.5, 0.4, 0.5) },
  "cat.circle": { e: CIRCLE, c: "M8 9L10 10.5H14L16 9V13.25A4 4 0 0 1 8 13.25z", co: disc(10.5, 13.25, 0, 0.45) + disc(13.5, 13.25, 0, 0.45) },
  "arrow.branch.diamond": { e: "M12 2.5L21.5 12 12 21.5 2.5 12z", c: "M10 8.5V15.5M14.5 11.75A2.5 2.5 0 0 1 12 14.25H10", co: disc(10, 8, 0.5, 0.5) + disc(10, 16, 0.5, 0.5) + disc(14.5, 11.25, 0.5, 0.5) },
  fox: { e: "M4 4.5L8.5 8H15.5L20 4.5 19 14 12 21 5 14z", c: "M10.5 16L12 17.5 13.5 16", co: disc(9, 12.25, 0.1, 0.5) + disc(15, 12.25, 0.1, 0.5) },
  bird: { e: "M3.5 19.5A9 9 0 0 1 10.5 10.73V8A3.5 3.5 0 0 1 17.29 6.8L20.25 8.5 17.5 10V12.5A7 7 0 0 1 10.5 19.5z", c: "M8 16A5.5 5.5 0 0 0 13.5 10.5", co: disc(14, 7.75, 0, 0.5) },
  butterfly: { e: "M12 12H8.5A5 5 0 0 1 3.5 7V4.5H6.5A5.5 5.5 0 0 1 12 10zM12 12H15.5A5 5 0 0 0 20.5 7V4.5H17.5A5.5 5.5 0 0 0 12 10zM12 12V14.5A5 5 0 0 1 7 19.5H5V17A5 5 0 0 1 10 12zM12 12V14.5A5 5 0 0 0 17 19.5H19V17A5 5 0 0 0 14 12z", p: "M12 8V20M10.5 3L12 8 13.5 3", keep: true },
  penguin: { e: "M6.5 9A5.5 5.5 0 0 1 17.5 9V13L19.5 17V20.5H4.5V17L6.5 13z", c: "M8.5 20.5V17A3.5 3.5 0 0 1 15.5 17V20.5", h: "M8.5 21V17A3.5 3.5 0 0 1 15.5 17V21z", co: `${disc(10, 7.25, 0, 0.45)}${disc(14, 7.25, 0, 0.45)}M10.25 9.25H13.75L12 11.5z` },
  robot: { e: surface(4.5, 8.5, 19.5, 20.5), c: "M9.5 17H14.5", co: block(9, 13, 0.1, 0.5) + block(15, 13, 0.1, 0.5), p: `${circle(12, 4.25, 1.75)}M12 6V8.57M2 13V16M22 13V16`, cut: false },
  apple: { e: "M12 7.75A4.6 4.6 0 0 0 5 11.5A12 12 0 0 0 9.5 20.5L12 19.75 14.5 20.5A12 12 0 0 0 19 11.5A4.6 4.6 0 0 0 12 7.75z", f: "M12.25 6V5.5A3.5 3.5 0 0 1 15.75 2H16.5V2.5A3.5 3.5 0 0 1 13 6z" },
  briefcase: { e: surface(3, 7.5, 21, 19.5), c: "M3 11.5H21", co: out("M12 11.5V14.75", "end"), p: "M8.5 7.57V4.5H13.5A2 2 0 0 1 15.5 6.5V7.57", cut: false },
  "cube.stack": { e: "M9 9.5V4.5H13A2 2 0 0 1 15 6.5V9.5H18V14.5H21V19.5H3V14.5H6V9.5z", c: "M12 9.5V14.5M9 14.5V19.5M15 14.5V19.5", co: out("M5.93 9.5H18.07") + out("M2.93 14.5H21.07") },
  "phone.bubble.left": { e: "M3.5 20.5V12A8.5 8.5 0 1 1 12 20.5z", co: "M7.6 7.1H10.5L11.4 9.45 10.2 10.3A7.4 7.4 0 0 0 13.7 13.8L14.55 12.6 16.9 13.5V16.4A9.3 9.3 0 0 1 7.6 7.1z" },
  "dot.radiowaves.upright": { p: "M5.5 5.5A13 13 0 0 1 18.5 18.5M5.5 11.5A7 7 0 0 1 12.5 18.5", f: circle(7.25, 16.75, 1.75) },
  "pen.nib": { e: "M8 3.5H16L18.5 11 12 20.5 5.5 11z", c: `${circle(12, 10.5, 1.75)}M12 12.25V20.5` },
  "music.note.circle": { e: CIRCLE, c: "M10.5 15V7.75H13.5A2.5 2.5 0 0 1 16 10.25V15", co: disc(9.1, 15, 1.4, 0) + disc(14.6, 15, 1.4, 0) },
  "m.shard": { f: byName["m.shard"].f },
};

export const SYMBOLS_MIRA: readonly SymbolSource[] = Object.entries(DRAWINGS).map(([name, layers]) => {
  const { cat, tags, rtl } = byName[name as SymbolName];
  return { name: name as SymbolName, cat, tags, ...(rtl && { rtl }), ...layers, sq: true };
});
