// The source of the set: names, tags, collections and drawings. Everything is drawn by hand here, on a grid of 24:
// no path comes from another set. Names follow the SF convention (object.modifier).
// The drawings take the shapes of Mira Sans: square ends and corners, one true arch, one cut slope (CONTRIBUTING.md).
// The round drawings of the same symbols are in data.round.ts.
//
// A symbol is a set of LAYERS; weights and the Fill shape are derived from them when it is rendered or built:
//   p    primary glyph, always stroked
//   e    envelope: stroked in Outline, filled in Fill, faded in Hierarchical
//   c    lines to cut: stroked in Outline, cut out of `e` in Fill (eyes, lines, letters)
//   f    always filled (a bullet, a half, the level of a battery)
//   h    hole: cut out of `f` (always) and of `e` (in Fill)
//   pf   filled path of the glyph in Fill ("=": reuse `p`, a closed shape)
//   po   `p` given as the outline of its strokes, and co the same for `c`: this is where an end can be cut
//   cut  Fill: cut `p` out of `e` (default: true with `e` and `p`)
//   keep Fill: keep `p` stroked over the cut (halo)
//   fade Hierarchical: the faded layer, "e" (default) or "p"
//   rtl  mirrored in right-to-left writing
// A number written [a k] in a path is a + k × the stroke width.

import type { CategoryDef, SymbolData, SymbolIndex, SymbolSource, WeightDef } from "./types.js";

const R = (n: number): number => Math.round(n * 100) / 100;
export const circle = (cx: number, cy: number, r: number): string => `M${R(cx - r)} ${cy}a${r} ${r} 0 1 0 ${R(2 * r)} 0a${r} ${r} 0 1 0 ${R(-2 * r)} 0z`;
export const rr = (x: number, y: number, w: number, h: number, r: number): string => `M${R(x + r)} ${y}h${R(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${R(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${R(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${R(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}z`;
/** Stroked letters of the round labels (L1, R2, 5G, LTE), on a 4 × 6 box. */
const GL: Record<string, string> = {
  L: "M0 0V6H4", R: "M0 6V0H2.4A1.5 1.5 0 0 1 2.4 3H0M2.2 3L4 6", B: "M0 3H2.4A1.5 1.5 0 0 0 2.4 0H0V6H2.4A1.5 1.5 0 0 0 2.4 3",
  T: "M0 0H4M2 0V6", E: "M4 0H0V6H4M0 3H3", G: "M4 1.4A2.1 2.1 0 0 0 2 0A2 2 0 0 0 0 2V4A2 2 0 0 0 2 6A2 2 0 0 0 4 4V3.2H2.2", Z: "M0 0H4L0 6H4",
  1: "M0.8 1.3L2.2 0V6", 2: "M0.3 1.5A1.7 1.7 0 1 1 3.5 2.5L0.3 6H4", 3: "M0.5 0.8A1.6 1.6 0 1 1 2.6 3H1.8M2.6 3A1.6 1.6 0 1 1 0.5 5.2",
  4: "M3.2 6V0L0 4.2H4", 5: "M3.6 0H0.8L0.5 2.8H2.1A1.6 1.6 0 1 1 0.5 5.1",
};
function tf(d: string, x: number, y: number, k: number): string {
  return d.replace(/([MLHVA])([^MLHVA]*)/g, (_: string, c: string, a: string) => {
    const n = a.trim().split(/[\s,]+/).map(Number);
    if (c === "H") return `H${R(x + n[0] * k)}`;
    if (c === "V") return `V${R(y + n[0] * k)}`;
    if (c === "A") return `A${R(n[0] * k)} ${R(n[1] * k)} ${n[2]} ${n[3]} ${n[4]} ${R(x + n[5] * k)} ${R(y + n[6] * k)}`;
    return `${c}${R(x + n[0] * k)} ${R(y + n[1] * k)}`;
  });
}
export const txt = (s: string, x: number, y: number, k = 1, gap = 1.4): string => [...s].map((ch, i) => tf(GL[ch], x + i * (4 + gap) * k, y, k)).join("");

export const WEIGHTS: readonly WeightDef[] = [
  { id: "thin", label: "Fin", sw: 1, font: 200 },
  { id: "light", label: "Léger", sw: 1.25, font: 300 },
  { id: "regular", label: "Régulier", sw: 1.5, font: 400 },
  { id: "medium", label: "Moyen", sw: 1.75, font: 500 },
  { id: "semibold", label: "Demi-gras", sw: 2, font: 600 },
  { id: "bold", label: "Gras", sw: 2.4, font: 700 },
];

export const CATEGORIES: readonly CategoryDef[] = [
  { id: "navigation", label: "Navigation", glyph: "sidebar.left" },
  { id: "fleches", label: "Flèches", glyph: "arrow.right" },
  { id: "actions", label: "Actions", glyph: "plus" },
  { id: "texte", label: "Texte & mise en page", glyph: "textformat" },
  { id: "fichiers", label: "Fichiers & données", glyph: "folder" },
  { id: "communication", label: "Communication", glyph: "bubble.left" },
  { id: "gestes", label: "Gestes & émotions", glyph: "hand.thumbsup" },
  { id: "personnes", label: "Personnes & comptes", glyph: "person" },
  { id: "commerce", label: "Commerce & paiement", glyph: "creditcard" },
  { id: "appareils", label: "Appareils & système", glyph: "iphone" },
  { id: "cartes", label: "Cartes & lieux", glyph: "mappin" },
  { id: "temps", label: "Temps & agenda", glyph: "clock" },
  { id: "dev", label: "Développement", glyph: "terminal" },
  { id: "securite", label: "Sécurité & accessibilité", glyph: "lock" },
  { id: "reglages", label: "Réglages", glyph: "gearshape" },
  { id: "statut", label: "Statut", glyph: "info.circle" },
  { id: "media", label: "Média", glyph: "play" },
  { id: "meteo", label: "Météo", glyph: "sun.max" },
  { id: "objets", label: "Objets", glyph: "book" },
  { id: "vetements", label: "Vêtements & accessoires", glyph: "tshirt" },
  { id: "armes", label: "Armes", glyph: "pistol" },
  { id: "survie", label: "Survie", glyph: "tent" },
  { id: "formes", label: "Formes", glyph: "circle" },
  { id: "manette", label: "Manette", glyph: "gamecontroller" },
  { id: "marques", label: "Évocations de marques", glyph: "cat.circle" },
];

/**
 * The cut of Mira Sans goes back by SLOPE × the thickness: it runs along (1, -SLOPE) on an upright, and along
 * (SLOPE, -1), the same one turned, on a bar.
 */
const SLOPE = 0.64;

type Layers = Omit<SymbolData, "name" | "tags" | "rtl" | "sq">;
type Point = readonly [x: number, y: number];
/** A point that follows the stroke width: a + k·sw. */
interface Place { a: Point; k: Point }
interface Segment { from: Place; to: Place; start: Point; end: Point; arc?: { r: Point; large: number; turn: 1 | -1 } }
type Ends = "" | "start" | "end" | "both";

const trim = (n: number, digits: number): string => String(+n.toFixed(digits)).replace(/^(-?)0\./, "$1.");
/** A number of a path that follows the stroke width: a + k·sw. */
const lin = (a: number, k: number): string => (Math.abs(k) < 0.0005 ? trim(a, 3) : `[${trim(a, 3)} ${trim(k, 3)}]`);
const numbers = (args: string): Point[] => (args.match(/\[[^\]]+\]|-?(?:\d*\.)?\d+/g) ?? []).map((n) => (n[0] === "[" ? (n.slice(1, -1).split(" ").map(Number) as [number, number]) : [Number(n), 0]));

function lines(d: string, sw: number): Segment[][] {
  const all: Segment[][] = [];
  const spot = ({ a, k }: Place): Point => [a[0] + k[0] * sw, a[1] + k[1] * sw];
  let last: Place = { a: [0, 0], k: [0, 0] };
  for (const [, cmd, args] of d.matchAll(/([MLHVA])([^MLHVA]*)/g)) {
    const n = numbers(args), place = (x: Point, y: Point): Place => ({ a: [x[0], y[0]], k: [x[1], y[1]] });
    if (cmd === "M") {
      last = place(n[0], n[1]);
      all.push([]);
    } else if (cmd === "A") {
      const to = place(n[5], n[6]), at = spot(last), [x, y] = spot(to), r = n[0][0] + n[0][1] * sw, large = n[3][0], turn = n[4][0] ? 1 : -1;
      const dx = x - at[0], dy = y - at[1], chord = Math.hypot(dx, dy);
      if (chord > 1.95 * r) throw new Error(`write a half turn as two quarters: a rounded radius moves its centre, in ${d}`);
      const rise = Math.sqrt(r * r - (chord * chord) / 4) * (large === n[4][0] ? -1 : 1);
      const cx = (at[0] + x) / 2 - (dy / chord) * rise, cy = (at[1] + y) / 2 + (dx / chord) * rise;
      const tangent = (p: Point): Point => [(-turn * (p[1] - cy)) / r, (turn * (p[0] - cx)) / r];
      all.at(-1)!.push({ from: last, to, start: tangent(at), end: tangent([x, y]), arc: { r: n[0], large, turn } });
      last = to;
    } else {
      for (let i = 0; i < n.length; i += cmd === "L" ? 2 : 1) {
        const x: Point = [last.a[0], last.k[0]], y: Point = [last.a[1], last.k[1]];
        const to = cmd === "L" ? place(n[i], n[i + 1]) : cmd === "H" ? place(n[i], y) : place(x, n[i]);
        const [p, q] = [spot(last), spot(to)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
        all.at(-1)!.push({ from: last, to, start: u, end: u });
        last = to;
      }
    }
  }
  return all;
}

/**
 * The outline of open strokes (absolute M L H V A, numbers [a k] allowed), every vertex linear in the stroke width.
 * Its ends are square, cut by the slope (`cut`), or level, as a slanted stroke stops on a bar (`level`). An arc meets
 * its neighbours on their tangent, and is cut only within 20° of its radius: further, the vertices would not be linear.
 * The lower lip of a mouth, as in the €, takes the slope mirrored.
 * Directions are read at the width `sw`.
 * @internal
 */
export function out(d: string, cut: Ends = "", level: Ends = "", sw = 1): string {
  return lines(d, sw).map((line) => {
    const vertex = (i: number, side: 1 | -1): string => {
      const before = line[i - 1], after = line[i], p = after ? after.from : before.to;
      let v: Point;
      if (before && after) {
        const a: Point = [-before.end[1], before.end[0]], b: Point = [-after.start[1], after.start[0]];
        const dot = a[0] * b[0] + a[1] * b[1];
        if ((before.arc || after.arc) && dot < 0.9999) throw new Error(`arc off its tangent in ${d}`);
        v = [(a[0] + b[0]) / (1 + dot), (a[1] + b[1]) / (1 + dot)];
      } else {
        const u = after ? after.start : before.end, here = (ends: Ends) => ends === "both" || ends === (after ? "start" : "end");
        v = [-u[1], u[0]];
        if (here(level)) v = [1 / v[0], 0];
        else if (here(cut)) {
          const arc = (after ?? before).arc, low = arc && v[0] * v[1] > 0;
          const along: Point = low ? [1, SLOPE] : !arc && Math.abs(u[0]) > Math.abs(u[1]) + 0.01 ? [SLOPE, -1] : [1, -SLOPE], across = v[0] * along[0] + v[1] * along[1];
          if (arc && Math.abs(across) < 0.94 * Math.hypot(1, SLOPE)) throw new Error(`arc cut off the slope in ${d}`);
          v = [along[0] / across, along[1] / across];
        }
      }
      return `${lin(p.a[0], p.k[0] + (side * v[0]) / 2)} ${lin(p.a[1], p.k[1] + (side * v[1]) / 2)}`;
    };
    const step = ({ arc }: Segment, to: number, side: 1 | -1): string => {
      if (!arc) return `L${vertex(to, side)}`;
      const turn = side * arc.turn, r = lin(arc.r[0], arc.r[1] - turn / 2);
      return `A${r} ${r} 0 ${arc.large} ${(turn + 1) / 2} ${vertex(to, side)}`;
    };
    const there = line.map((s, i) => step(s, i + 1, 1)), back = line.map((s, i) => step(s, i, -1)).reverse();
    return `M${vertex(0, 1)}${there.join("")}L${vertex(line.length, -1)}${back.join("")}z`;
  }).join("");
}

/** The dot of the i: upright sides, both ends on the slope. `y` is its middle, its foot or its top; sizes in stroke widths. @internal */
export function shard(x: number, y: number, on: "middle" | "foot" | "top" = "middle", wide = 1.2, high = 1): string {
  const lean = (SLOPE * wide) / 2, top = on === "middle" ? -high / 2 : on === "foot" ? -high : 0;
  return `M${lin(x, -wide / 2)} ${lin(y, top + high + lean)}L${lin(x, wide / 2)} ${lin(y, top + high - lean)}V${lin(y, top - lean)}L${lin(x, -wide / 2)} ${lin(y, top + lean)}z`;
}

/** Outlines at a share of the stroke width: small letters that stay open in Bold. */
const lighter = (d: string, share: number): string => d.replace(/\[(\S+) ([^\]]+)\]/g, (_, a, k) => lin(Number(a), Number(k) * share));

/** The foot of a stroked letter, half a stroke past its line as the edge of a bar is: two square corners, back to back. */
const foot = (x: number, y: number): string => `M${trim(x - 0.05, 2)} ${y}H${x}V${y - 1}M${trim(x + 0.05, 2)} ${y}H${x}V${y - 1}`;

type Stroke = readonly [path: string, cut?: Ends, level?: Ends];
/**
 * Letters and figures of Mira Sans SemiBold (generator/glyphs, in mira-sans), in squares of one stroke: the width between
 * the outer centre lines, which are 5.5 squares apart in height, then the strokes, or an area written as it is.
 * The ink of every letter ends half a stroke outside that box, on its four sides and at every weight: a square end is
 * written [5.5 .5], a cut one [0 -.18] (0.5 - SLOPE / 2). A level end lands with its corner on the edge of its bar.
 * The dot of ! and ? goes a quarter of a stroke lower: they stand alone, so that quarter is shared between head and foot.
 */
const GLYPHS: Readonly<Record<string, readonly [width: number, ...parts: (Stroke | string)[]]>> = {
  1: [1.25, "M[0 -.5] [.8 1.14]L1.25 [0 .82]V[0 -.18]L[0 -.5] [.8 .14]z", ["M1.25 [0 -.18]V[5.5 .5]", "start"]],
  2: [3.5, ["M-.0789 1.0009A2.1713 2.1713 0 0 1 1.75 0A1.75 1.75 0 0 1 3.5 1.75V1.8055A.9625 .9625 0 0 1 3.1616 2.5382L[0 .2711] [5.5 -.5]", "", "end"], ["M[0 -.5] 5.5H[3.5 .5]"]],
  3: [3.5, ["M-.0789 1.0009A2.1713 2.1713 0 0 1 1.75 0H1.9375A1.3125 1.3125 0 0 1 3.25 1.3125A1.3125 1.3125 0 0 1 1.9375 2.625H1.25"], ["M1.25 2.625H2.0625A1.4375 1.4375 0 0 1 3.5 4.0625A1.4375 1.4375 0 0 1 2.0625 5.5H1.75A2.1713 2.1713 0 0 1 -.0789 4.4991"]],
  4: [3.75, ["M[0 .0989] [4.25 -.5]L[3 -.5361] [0 .1631]", "end", "start"], ["M[0 -.5] 4.25H[3.75 .5]"], ["M3 [0 -.18]V[5.5 .5]", "start"]],
  5: [3.5, ["M[3.25 .18] 0H0V2.5H2A1.5 1.5 0 0 1 3.5 4A1.5 1.5 0 0 1 2 5.5H1.75A2.1713 2.1713 0 0 1 -.0789 4.4991", "start"]],
  A: [4, ["M0 [5.5 .5]V0H2A2 2 0 0 1 4 2V[5.5 .5]"], ["M0 4H4"]],
  B: [3.75, ["M0 0H2.1875A1.3125 1.3125 0 0 1 3.5 1.3125A1.3125 1.3125 0 0 1 2.1875 2.625H0"], ["M0 2.625H2.3125A1.4375 1.4375 0 0 1 3.75 4.0625A1.4375 1.4375 0 0 1 2.3125 5.5H0"], ["M0 [0 -.5]V[5.5 .5]"]],
  E: [3, ["M[3 .5] 0H0V5.5H[3 .5]"], ["M0 2.625H[2.75 .18]", "end"]],
  G: [4.25, ["M4.1709 1.5506A2.125 2.125 0 0 0 2.125 0A2.125 2.125 0 0 0 0 2.125V3.375A2.125 2.125 0 0 0 2.125 5.5A2.125 2.125 0 0 0 4.25 3.375V[3.25 -.5]", "start"], ["M2.25 3.25H4.25"]],
  L: [2.75, ["M0 [0 -.18]V5.5H[2.75 .5]", "start"]],
  R: [3.75, ["M0 [5.5 .5]V0H2.25A1.5 1.5 0 0 1 3.75 1.5A1.5 1.5 0 0 1 2.25 3H0"], ["M0 3H1.5A2.25 2.25 0 0 1 3.75 5.25V[5.5 .5]"]],
  S: [3.5, ["M3.5789 1.0009A2.1713 2.1713 0 0 0 1.75 0H1.3125A1.3125 1.3125 0 0 0 0 1.3125A1.3125 1.3125 0 0 0 1.3125 2.625H2.0625A1.4375 1.4375 0 0 1 3.5 4.0625A1.4375 1.4375 0 0 1 2.0625 5.5H1.75A2.1713 2.1713 0 0 1 -.0789 4.4991"]],
  T: [4, ["M[0 -.18] 0H[4 .5]", "start"], ["M2 0V[5.5 .5]"]],
  U: [4, ["M0 [0 -.5]V3.5A2 2 0 0 0 2 5.5H4V[0 -.5]"]],
  X: [4,
    ["M0 [5.5 .5]A[.7127 1.4254] [.7127 1.4254] 0 0 1 [.1562 .3123] [5.0548 -.3904]L[3.8438 -.3123] [.4452 .3904]A[.7127 1.4254] [.7127 1.4254] 0 0 0 4 [0 -.5]"],
    ["M4 [5.5 .5]A[.7127 1.4254] [.7127 1.4254] 0 0 0 [3.8438 -.3123] [5.0548 -.3904]L[.1562 .3123] [.4452 .3904]A[.7127 1.4254] [.7127 1.4254] 0 0 1 0 [0 -.5]"]],
  Y: [4, ["M0 [0 -.5]V1A2 2 0 0 0 2 3A2 2 0 0 0 4 1V[0 -.5]"], ["M2 3V[5.5 .5]"]],
  "!": [0, ["M0 [0 -.625]V[4.946 -.945]", "end"], "M[0 -.5] [5.348 -.375]V[5.5 .625]L[0 .5] [5.5 -.015]V[5.348 -1.015]z"],
  "?": [3.25, ["M-.0789 [.9325 -.125]A2.0229 2.0229 0 0 1 1.625 [0 -.125]H[1.464 .338]A[1.786 -.338] [1.786 -.338] 0 0 1 3.25 [1.786 -.463]V[2.214 -.787]A[1.786 -.338] [1.786 -.338] 0 0 1 [1.464 .338] [4 -1.125]H[1.625 -.5]"],
    ["M1.625 [4 -1.625]V[4.946 -.945]", "end"], "M[1.625 -.5] [5.348 -.375]V[5.5 .625]L[1.625 .5] [5.5 -.015]V[5.348 -1.015]z"],
  "€": [4.18, ["M4.2165 1.2875A1.9 1.9 0 0 0 2.418 0A1.9 1.9 0 0 0 .518 1.9V3.6A1.9 1.9 0 0 0 2.418 5.5A1.9 1.9 0 0 0 4.2165 4.2125", "both"],
    "M[-.25 -.25] [2.179 -.339]V[2.179 .339]H[2.508 .16]L[2.508 .594] [2.179 -.339]z", "M[-.25 -.25] [3.321 -.339]V[3.321 .339]H[2.508 .16]L[2.508 .594] [3.321 -.339]z"],
  Z: [3.5, ["M[0 .1177] [5.5 -.5]L[3.5 -.1177] [0 .5]", "", "both"], ["M[0 -.18] 0H[3.5 .5]", "start"], ["M[0 -.5] 5.5H[3.5 .5]"]],
};

/** Every label that `word` wrote, with the outline of each of its letters: `bun run audit` measures their ink. @internal */
export const WORDS: Map<string, readonly string[]> = new Map();

/** A word in outlined strokes, the middle of its ink at (x, y): `high` between its top and bottom centre lines, `gap` between two letters, `share` of the stroke. */
function word(text: string, x: number, y: number, high: number, gap = 2.5, share = 1): string {
  const k = high / 5.5;
  let left = x - ([...text].reduce((sum, letter) => sum + GLYPHS[letter][0] * k, 0) + gap * (text.length - 1)) / 2;
  const letters = [...text].map((letter) => {
    const [width, ...parts] = GLYPHS[letter], from = left;
    const across = ([a, by]: Point) => lin(from + a * k, by), down = ([a, by]: Point) => lin(y + (a - 2.75) * k, by), size = ([a, by]: Point) => lin(a * k, by);
    const placed = (d: string) => d.replace(/([MLHVA])([^MLHVAz]*)/g, (_, cmd: string, args: string) => {
      const n = numbers(args);
      if (cmd === "H") return `H${across(n[0])}`;
      if (cmd === "V") return `V${down(n[0])}`;
      if (cmd === "A") return `A${size(n[0])} ${size(n[1])} 0 ${n[3][0]} ${n[4][0]} ${across(n[5])} ${down(n[6])}`;
      return `${cmd}${across(n[0])} ${down(n[1])}`;
    });
    left += width * k + gap;
    return lighter(parts.map((part) => (typeof part === "string" ? placed(part) : out(placed(part[0]), part[1], part[2], k))).join(""), share);
  });
  WORDS.set(letters.join(""), letters);
  return letters.join("");
}

/** A disc of radius r + k·sw. @internal */
export function disc(x: number, y: number, r: number, k: number): string {
  const quarter = `A${lin(r, k)} ${lin(r, k)} 0 0 0 `, [left, right] = [lin(x - r, -k), lin(x + r, k)], [top, bottom] = [lin(y - r, -k), lin(y + r, k)];
  return `M${left} ${y}${quarter}${x} ${bottom}${quarter}${right} ${y}${quarter}${x} ${top}${quarter}${left} ${y}z`;
}

/** A square of half side a + k·sw, for the modules of a code. @internal */
export const block = (x: number, y: number, a: number, k: number): string =>
  `M${lin(x - a, -k)} ${lin(y - a, -k)}V${lin(y + a, k)}H${lin(x + a, k)}V${lin(y - a, -k)}z`;

/** A surface: square corners and one arch, top right, of a third of the short side rounded up to the half grid. @internal */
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
const FIGURES = ["1", "2", "3"].map((figure, i) => word(figure, 4.25, 4.5 + 7.5 * i, 5.25, 0, 0.75)).join("");
/** The A of a text and its a, stroked, 11 and 7.5 high on one foot. */
const CAPITAL = (x: number): string => `M${x} 17.5V6.5H${x + 4}A4 4 0 0 1 ${x + 8} 10.5V17.5M${x} 14.5H${x + 8}${foot(x, 17.5)}${foot(x + 8, 17.5)}`;
const SMALL = (x: number): string => `M${trim(x - 0.16, 2)} 11.86A4.05 4.05 0 0 1 ${x + 3.25} 10A3.25 3.25 0 0 1 ${x + 6.5} 13.25V17.5H${x + 1.75}A1.75 1.75 0 0 1 ${x} 15.75A1.75 1.75 0 0 1 ${x + 1.75} 14H${x + 6.5}`;
const DOOR = "V14H12.25A2 2 0 0 1 14.25 16V";
const BACK = "M9.5 17H4V4H11.5A3.5 3.5 0 0 1 15 7.5V8.5";
const BOX = "M8.5 10H5V21H19V13.5A3.5 3.5 0 0 0 15.5 10";
const EYE = "M2.5 12A10.75 10.75 0 0 1 21.5 12A10.75 10.75 0 0 1 2.5 12z", TICK = out("M8 12.25L10.75 15L16 9.25", "start");
const PERSON_LEFT = `${circle(10, 7.5, 4)}M2.5 20.5A7.5 7.5 0 0 1 17.5 20.5z`, UNDER = "M8.5 15.5H3.5V3.5H11.5A4 4 0 0 1 15.5 7.5V8.5";
const SHIELD = "M12 3L19.5 6V9A13.35 13.35 0 0 1 12 21A13.35 13.35 0 0 1 4.5 9V6z", SEAL = star(9.5, 12, 0.87, 8);
const SPEAKER = "M3.5 9H7L12 5V19L7 15H3.5z", MIC = "M9 5.5A3 3 0 0 1 15 5.5V11.75A3 3 0 0 1 9 11.75z", STAND = "M6 10.5V11.5A6 6 0 0 0 18 11.5V10.5M12 17.5V21M8.5 21H15.5";
const RECTANGLE = surface(3, 5, 21, 19), PAD = "M4.9 5H15.38A4.5 4.5 0 0 1 19.8 8.66L21.75 19H18L15.25 14.75H8.75L6 19H2.25z";
/** The n of the typeface for a trigger, its u (the n turned half round) for a bumper. */
const TRIGGER = surface(4, 5, 20, 18.5), BUMPER = "M20 5.5V19H8.5A4.5 4.5 0 0 1 4 14.5V5.5z";
const trigger = (label: string): Layers => ({ e: TRIGGER, co: word(label, 12, 11.75, 5.75, 2.75, 0.85) }), bumper = (label: string): Layers => ({ e: BUMPER, co: word(label, 12, 12.25, 5.75, 2.75, 0.85) });
const button = (letter: string): Layers => ({ e: CIRCLE, co: word(letter, 12, 12, 7.2) });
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

const DRAWINGS: readonly Omit<SymbolSource, "sq">[] = [
  // ——— Navigation
  { name: "chevron.left", cat: "navigation", tags: ["retour", "précédent", "gauche", "flèche"], rtl: true, p: "M15.5 5L8.5 12 15.5 19" },
  { name: "chevron.right", cat: "navigation", tags: ["suivant", "droite", "flèche", "disclosure"], rtl: true, p: "M8.5 5L15.5 12 8.5 19" },
  { name: "chevron.up", cat: "navigation", tags: ["haut", "replier", "monter"], p: "M5 15.5L12 8.5 19 15.5" },
  { name: "chevron.down", cat: "navigation", tags: ["bas", "déplier", "descendre", "menu"], p: "M5 8.5L12 15.5 19 8.5" },
  { name: "chevron.up.chevron.down", cat: "navigation", tags: ["sélecteur", "select", "popup", "trier"], p: "M7.5 10L12 5.5 16.5 10M7.5 14L12 18.5 16.5 14" },
  { name: "chevron.left.2", cat: "navigation", tags: ["début", "reculer vite", "double"], rtl: true, p: "M11.5 5L4.5 12 11.5 19M20 5L13 12 20 19" },
  { name: "chevron.right.2", cat: "navigation", tags: ["fin", "avancer vite", "double"], rtl: true, p: "M12.5 5L19.5 12 12.5 19M4 5L11 12 4 19" },
  { name: "house", cat: "navigation", tags: ["accueil", "maison", "home"], e: "M4.5 20.5V10.5L12 4.25 19.5 10.5V20.5z", p: `M9.75 20.5${DOOR}20.5`, h: `M9.75 21${DOOR}21z`, fade: "p" },
  { name: "sidebar.left", cat: "navigation", tags: ["barre latérale", "panneau", "afficher", "masquer"], rtl: true, e: surface(3.5, 4.5, 20.5, 19.5), p: "M9.5 4.5V19.5" },
  { name: "sidebar.right", cat: "navigation", tags: ["inspecteur", "panneau droit", "afficher", "masquer"], rtl: true, e: surface(3.5, 4.5, 20.5, 19.5), p: "M14.5 4.5V19.5" },
  { name: "line.3.horizontal", cat: "navigation", tags: ["menu", "hamburger", "liste", "options"], p: "M3.5 7H20.5M3.5 12H20.5M3.5 17H20.5" },
  { name: "magnifyingglass", cat: "navigation", tags: ["rechercher", "loupe", "chercher", "filtrer"], p: LENS, po: HANDLE },
  { name: "ellipsis", cat: "navigation", tags: ["plus", "options", "davantage", "menu"], po: [5.5, 12, 18.5].map((x) => disc(x, 12, 0.35, 0.5)).join("") },
  { name: "square.grid.2x2", cat: "navigation", tags: ["grille", "galerie", "vue", "applications", "tous", "windows", "microsoft"], e: surface(3.5, 3.5, 10.5, 10.5) + surface(13.5, 3.5, 20.5, 10.5) + surface(3.5, 13.5, 10.5, 20.5) + surface(13.5, 13.5, 20.5, 20.5) },
  { name: "rectangle.portrait.and.arrow.right", cat: "navigation", tags: ["déconnexion", "quitter", "sortir", "logout"], rtl: true, p: EXIT, po: out("M9 12H20", "start") + out("M16 8L20 12L16 16") },
  { name: "rectangle.portrait.and.arrow.left", cat: "navigation", tags: ["connexion", "se connecter", "entrer", "login"], rtl: true, p: EXIT, po: out("M20 12H8.5", "start") + out("M12 8.5L8.5 12L12 15.5") },

  // ——— Flèches
  { name: "arrow.left", cat: "fleches", tags: ["retour", "précédent", "gauche"], rtl: true, po: out("M19 12H5.5", "start") + out("M11.5 6L5.5 12L11.5 18") },
  { name: "arrow.right", cat: "fleches", tags: ["suivant", "continuer", "droite"], rtl: true, po: out("M5 12H18.5", "start") + out("M12.5 6L18.5 12L12.5 18") },
  { name: "arrow.up", cat: "fleches", tags: ["haut", "monter", "envoyer"], po: out("M12 18.5V5.5", "start") + out("M6 11.5L12 5.5L18 11.5") },
  { name: "arrow.down", cat: "fleches", tags: ["bas", "descendre", "télécharger"], po: out("M12 5.5V18.5", "start") + out("M6 12.5L12 18.5L18 12.5") },
  { name: "arrow.up.right", cat: "fleches", tags: ["lien externe", "ouvrir", "sortant", "nouvelle fenêtre", "haut droite"], rtl: true, po: out("M5 19L19 5") + out("M7.5 5H19V16.5") },
  { name: "arrow.up.left", cat: "fleches", tags: ["coin", "haut gauche"], rtl: true, po: out("M19 19L5 5", "start") + out("M5 16.5V5H16.5") },
  { name: "arrow.down.right", cat: "fleches", tags: ["coin", "bas droite"], rtl: true, po: out("M5 5L19 19", "start") + out("M19 7.5V19H7.5") },
  { name: "arrow.down.left", cat: "fleches", tags: ["coin", "bas gauche"], rtl: true, po: out("M19 5L5 19") + out("M16.5 19H5V7.5") },
  { name: "arrow.left.arrow.right", cat: "fleches", tags: ["échanger", "permuter", "transfert", "aller-retour"], po: out("M4 8H17", "start") + out("M13.5 4.5L17 8L13.5 11.5") + out("M20 16H7", "start") + out("M10.5 12.5L7 16L10.5 19.5") },
  { name: "arrow.up.arrow.down", cat: "fleches", tags: ["trier", "ordre", "croissant", "décroissant"], po: out("M8 20V4", "start") + out("M4.5 7.5L8 4L11.5 7.5") + out("M16 4V20", "start") + out("M12.5 16.5L16 20L19.5 16.5") },
  { name: "arrow.turn.up.left", cat: "fleches", tags: ["répondre", "reply", "retour"], rtl: true, po: out("M19.5 19V15A4.5 4.5 0 0 0 15 10.5H4.5", "start") + out("M9 6L4.5 10.5L9 15") },
  { name: "arrow.uturn.backward", cat: "fleches", tags: ["annuler", "undo", "défaire", "retour"], rtl: true, po: out("M8.5 18.5H13.5A4.5 4.5 0 0 0 18 14A4.5 4.5 0 0 0 13.5 9.5H6.5", "start") + out("M10.5 5.5L6.5 9.5L10.5 13.5") },
  { name: "arrow.uturn.forward", cat: "fleches", tags: ["rétablir", "redo", "refaire"], rtl: true, po: out("M15.5 18.5H10.5A4.5 4.5 0 0 1 6 14A4.5 4.5 0 0 1 10.5 9.5H17.5", "start") + out("M13.5 5.5L17.5 9.5L13.5 13.5") },
  { name: "arrow.clockwise", cat: "fleches", tags: ["actualiser", "recharger", "rafraîchir", "refresh"], po: out("M19.78 11.2V12A7.78 7.78 0 1 1 17.5 6.5", "start") + out("M17.5 2V6.5H13") },
  { name: "arrow.counterclockwise", cat: "fleches", tags: ["historique", "restaurer", "rembobiner", "réinitialiser"], po: out("M4.22 11.2V12A7.78 7.78 0 1 0 6.5 6.5", "start") + out("M6.5 2V6.5H11") },
  { name: "arrow.triangle.2.circlepath", cat: "fleches", tags: ["synchroniser", "sync", "boucle", "mettre à jour"], po: out("M4.22 12.8V12A7.78 7.78 0 0 1 17.5 6.5", "start") + out("M17.5 2V6.5H13") + out("M19.78 11.2V12A7.78 7.78 0 0 1 6.5 17.5", "start") + out("M6.5 22V17.5H11") },
  { name: "arrow.down.to.line", cat: "fleches", tags: ["télécharger", "enregistrer", "download", "importer", "bas"], p: "M5 20.5H19", po: out("M12 3.5V15.5", "start") + out("M6 9.5L12 15.5L18 9.5") },
  { name: "arrow.up.to.line", cat: "fleches", tags: ["téléverser", "upload", "haut de page", "premier"], p: "M5 3.5H19", po: out("M12 20.5V8.5", "start") + out("M6 14.5L12 8.5L18 14.5") },
  { name: "arrow.up.and.down.and.arrow.left.and.right", cat: "fleches", tags: ["déplacer", "glisser", "quatre directions", "move"], p: "M12 3.5V20.5M3.5 12H20.5M9 6.5L12 3.5 15 6.5M9 17.5L12 20.5 15 17.5M6.5 9L3.5 12 6.5 15M17.5 9L20.5 12 17.5 15" },
  { name: "arrow.up.left.and.arrow.down.right", cat: "fleches", tags: ["agrandir", "plein écran", "étendre", "maximiser"], rtl: true, po: out("M10 10L4 4", "start") + out("M4 10.5V4H10.5") + out("M14 14L20 20", "start") + out("M20 13.5V20H13.5") },
  { name: "arrow.down.right.and.arrow.up.left", cat: "fleches", tags: ["réduire", "quitter le plein écran", "minimiser"], rtl: true, po: out("M4 4L10 10", "start") + out("M10 3.5V10H3.5") + out("M20 20L14 14", "start") + out("M14 20.5V14H20.5") },
  { name: "arrow.right.circle", cat: "fleches", tags: ["suivant", "continuer", "aller", "droite"], rtl: true, e: CIRCLE, po: out("M7.5 12H16.5", "start") + out("M12.5 8L16.5 12L12.5 16") },
  { name: "arrow.left.circle", cat: "fleches", tags: ["retour", "précédent", "gauche"], rtl: true, e: CIRCLE, po: out("M16.5 12H7.5", "start") + out("M11.5 8L7.5 12L11.5 16") },
  { name: "arrow.up.circle", cat: "fleches", tags: ["envoyer", "monter", "publier", "haut"], e: CIRCLE, po: out("M12 16.5V7.5", "start") + out("M8 11.5L12 7.5L16 11.5") },
  { name: "arrow.down.circle", cat: "fleches", tags: ["télécharger", "descendre", "recevoir", "bas"], e: CIRCLE, po: out("M12 7.5V16.5", "start") + out("M8 12.5L12 16.5L16 12.5") },
  { name: "arrowshape.right", cat: "fleches", tags: ["flèche pleine", "suivant", "direction", "droite"], rtl: true, p: "M13.5 5L20.5 12 13.5 19V15H3.5V9H13.5z", pf: "=" },
  { name: "arrowshape.left", cat: "fleches", tags: ["flèche pleine", "retour", "direction", "gauche"], rtl: true, p: "M10.5 5L3.5 12 10.5 19V15H20.5V9H10.5z", pf: "=" },

  // ——— Actions
  { name: "plus", cat: "actions", tags: ["ajouter", "nouveau", "créer"], p: "M12 4.5V19.5M4.5 12H19.5" },
  { name: "minus", cat: "actions", tags: ["retirer", "supprimer", "moins", "réduire"], p: "M4.5 12H19.5" },
  { name: "xmark", cat: "actions", tags: ["fermer", "annuler", "effacer", "croix"], p: "M5.75 5.75L18.25 18.25M18.25 5.75L5.75 18.25" },
  { name: "checkmark", cat: "actions", tags: ["valider", "coche", "ok", "terminé", "sélectionné"], po: out("M4.5 12.5L9.5 17.5L19.5 6.5", "start") },
  { name: "plus.circle", cat: "actions", tags: ["ajouter", "nouveau", "insérer"], e: CIRCLE, p: PLUS },
  { name: "minus.circle", cat: "actions", tags: ["retirer", "supprimer", "réduire", "bouton moins"], e: CIRCLE, p: "M7.5 12H16.5" },
  { name: "xmark.circle", cat: "actions", tags: ["effacer", "fermer", "clear", "champ de recherche", "croix"], e: CIRCLE, p: CROSS },
  { name: "checkmark.circle", cat: "actions", tags: ["succès", "validé", "terminé", "réussi"], e: CIRCLE, po: TICK },
  { name: "plus.square", cat: "actions", tags: ["ajouter", "nouveau", "case"], e: SQUARE, p: PLUS },
  { name: "xmark.square", cat: "actions", tags: ["fermer", "supprimer", "case"], e: SQUARE, p: CROSS },
  { name: "checkmark.square", cat: "actions", tags: ["case à cocher", "coché", "sélectionné", "checkbox"], e: SQUARE, po: TICK },
  { name: "square.and.arrow.up", cat: "actions", tags: ["partager", "exporter", "envoyer"], e: BOX, po: out("M12 15V4", "start") + out("M8 8L12 4L16 8"), keep: true, fade: "e" },
  { name: "square.and.arrow.down", cat: "actions", tags: ["importer", "enregistrer dans", "télécharger"], e: BOX, po: out("M12 3.5V16", "start") + out("M8.5 12.5L12 16L15.5 12.5"), keep: true, fade: "e" },
  { name: "doc.on.doc", cat: "actions", tags: ["copier", "dupliquer", "presse-papiers", "clipboard"], e: surface(9.5, 8.5, 20, 21), p: BACK, pf: `${BACK}H9.5z`, fade: "p" },
  { name: "trash", cat: "actions", tags: ["supprimer", "corbeille", "effacer", "jeter"], e: "M18 7L17 20.5H7L6 7", p: "M3.5 7H20.5M9 7V3.75H13A2 2 0 0 1 15 5.75V7", co: out("M10 10.5V17", "end") + out("M14 10.5V17", "end"), keep: true, fade: "p" },
  { name: "star", cat: "actions", tags: ["favori", "étoile", "noter", "préféré"], p: star(8.25, 12.9), pf: star(9, 12.9) },
  { name: "heart", cat: "actions", tags: ["aimer", "favori", "cœur", "like"], p: "M12 19.25L5.64 12.89A4.5 4.5 0 0 1 12 6.52A4.5 4.5 0 0 1 18.36 12.89z", pf: "=" },
  { name: "bookmark", cat: "actions", tags: ["marque-page", "enregistrer", "signet", "lire plus tard"], p: "M6.5 20.25V3.5H13.5A4 4 0 0 1 17.5 7.5V20.25L12 15.75z", pf: "=" },
  { name: "paperplane", cat: "actions", tags: ["envoyer", "message", "soumettre", "avion", "telegram"], e: "M20.5 3.5L4 10.25 10.65 13.35 13.75 20z", p: "M10.65 13.35L16.5 7.5", fade: "p" },
  { name: "sparkles", cat: "actions", tags: ["magie", "IA", "suggestion", "nouveau", "générer", "chatgpt", "openai"], p: spark(9.5, 9.5, 5.5, 1.7) + spark(17.25, 17.25, 3.25, 1.15), pf: spark(9.5, 9.5, 6.75, 2) + spark(17.25, 17.25, 4.25, 1.4) },
  { name: "scissors", cat: "actions", tags: ["couper", "ciseaux", "découper"], e: circle(6.5, 6.5, 2.5) + circle(6.5, 17.5, 2.5), p: "M8.27 8.27L20 19.5M8.27 15.73L20 4.5", cut: false },
  { name: "crop", cat: "actions", tags: ["recadrer", "rogner", "cadre"], p: "M6 3V18H21M3 6H14A4 4 0 0 1 18 10V21" },
  { name: "plus.magnifyingglass", cat: "actions", tags: ["zoom avant", "agrandir", "loupe"], p: `${LENS}M10.5 7V14M7 10.5H14`, po: HANDLE },
  { name: "minus.magnifyingglass", cat: "actions", tags: ["zoom arrière", "réduire", "loupe"], p: `${LENS}M7 10.5H14`, po: HANDLE },

  // ——— Texte & mise en page
  { name: "bold", cat: "texte", tags: ["gras", "texte", "format", "graisse"], p: "M7 4.5H12.97A3.58 3.58 0 0 1 12.97 11.66H7zM7 11.66H13.31A3.92 3.92 0 0 1 13.31 19.5H7z" },
  { name: "italic", cat: "texte", tags: ["italique", "texte", "format", "oblique"], p: "M9.25 4.5H16.75M7.25 19.5H14.75M13.5 4.5L10.5 19.5" },
  { name: "underline", cat: "texte", tags: ["souligné", "texte", "format"], p: "M4.5 20H19.5", po: word("U", 12, 9.5, 12) },
  { name: "strikethrough", cat: "texte", tags: ["barré", "texte", "format", "rayer"], p: "M4.5 12H19.5", po: word("S", 12, 12.3, 13) },
  { name: "pencil", cat: "texte", tags: ["modifier", "éditer", "crayon", "écrire", "renommer"], e: "M4 20L5 15.5 15.5 5 19 8.5 8.5 19z", c: "M13 7.5L16.5 11" },
  { name: "link", cat: "texte", tags: ["lien", "url", "hyperlien", "attacher"], po: out("M9.46 13.33A4 4 0 0 0 15.66 14L18.49 11.17A4 4 0 0 0 18.49 5.51A4 4 0 0 0 12.83 5.51L11.65 6.69", "start") + out("M14.54 10.67A4 4 0 0 0 8.34 10L5.51 12.83A4 4 0 0 0 5.51 18.49A4 4 0 0 0 11.17 18.49L12.35 17.31", "start") },
  { name: "text.alignleft", cat: "texte", tags: ["aligner à gauche", "paragraphe", "alignement"], rtl: true, p: "M3.5 6H20.5M3.5 10H14.5M3.5 14H20.5", po: out("M3.5 18H13", "end") },
  { name: "text.aligncenter", cat: "texte", tags: ["centrer", "paragraphe", "alignement"], p: "M3.5 6H20.5M6.5 10H17.5M3.5 14H20.5", po: out("M6.5 18H16.5", "end") },
  { name: "text.alignright", cat: "texte", tags: ["aligner à droite", "paragraphe", "alignement"], rtl: true, p: "M3.5 6H20.5M9.5 10H20.5M3.5 14H20.5", po: out("M11 18H20.5", "start") },
  { name: "text.justify", cat: "texte", tags: ["justifier", "paragraphe", "alignement"], p: "M3.5 6H20.5M3.5 10H20.5M3.5 14H20.5M3.5 18H20.5" },
  { name: "list.bullet", cat: "texte", tags: ["liste à puces", "puces", "énumération"], rtl: true, p: "M8.5 6H20.5M8.5 12H20.5", po: [6, 12, 18].map((y) => disc(4.75, y, 0.55, 0.5)).join("") + out("M8.5 18H17", "end") },
  { name: "list.number", cat: "texte", tags: ["liste numérotée", "numéros", "ordonnée"], rtl: true, p: "M10.5 4.5H21M10.5 12H21", po: FIGURES + out("M10.5 19.5H18.5", "end") },
  { name: "increase.indent", cat: "texte", tags: ["augmenter le retrait", "indenter", "décaler"], rtl: true, p: "M3.5 6H20.5M10.5 10H20.5M10.5 14H20.5M3.5 9.25L6.25 12 3.5 14.75", po: out("M3.5 18H17", "end") },
  { name: "decrease.indent", cat: "texte", tags: ["diminuer le retrait", "désindenter"], rtl: true, p: "M3.5 6H20.5M10.5 10H20.5M10.5 14H20.5M7 9.25L4.25 12 7 14.75", po: out("M3.5 18H17", "end") },
  { name: "textformat", cat: "texte", tags: ["police", "style de texte", "Aa", "typographie"], p: CAPITAL(3) + SMALL(14.5) },
  { name: "textformat.size", cat: "texte", tags: ["taille du texte", "corps", "accessibilité", "zoom texte"], p: CAPITAL(13) + SMALL(3) },
  { name: "character", cat: "texte", tags: ["caractère", "lettre", "glyphe", "A"], p: `M6.55 19.5V4.5H12A5.45 5.45 0 0 1 17.45 9.95V19.5M6.55 15.41H17.45${foot(6.55, 19.5)}${foot(17.45, 19.5)}` },
  { name: "text.quote", cat: "texte", tags: ["citation", "guillemets", "bloc de citation"], p: "M9.5 8A4 4 0 0 0 5.5 12V16H9.5V12H5.5M18.5 8A4 4 0 0 0 14.5 12V16H18.5V12H14.5" },
  { name: "paragraphsign", cat: "texte", tags: ["pied-de-mouche", "paragraphe", "caractères invisibles"], f: "M12.5 [4.5 -.5]H11.25A[3.345 .5] [3.345 .5] 0 0 0 [7.905 -.5] 7.845A[3.345 .5] [3.345 .5] 0 0 0 11.25 [11.19 .5]H12.5z", po: out("M12.5 [19.5 .5]V4.5H16.25V[19.5 .5]") },

  // ——— Fichiers & données
  { name: "doc", cat: "fichiers", tags: ["document", "fichier", "page", "vierge"], e: DOC, c: FOLD },
  { name: "doc.text", cat: "fichiers", tags: ["document", "fichier", "page", "texte", "note"], e: DOC, c: FOLD, co: out("M8.5 13H15.5") + out("M8.5 16.5H13", "end") },
  { name: "doc.zipper", cat: "fichiers", tags: ["archive", "zip", "compressé"], e: DOC, c: `${FOLD}M8.25 10.5H11.25M8.25 13H11.25M8.25 15.5H11.25M8.25 18H11.25` },
  { name: "arrow.down.doc", cat: "fichiers", tags: ["télécharger le fichier", "document reçu"], e: DOC, c: FOLD, co: out("M12 10.5V17.5", "start") + out("M9 14.5L12 17.5L15 14.5") },
  { name: "folder", cat: "fichiers", tags: ["dossier", "fichiers", "répertoire", "classer"], e: FOLDER, c: "M3.5 12H20.5" },
  { name: "folder.badge.plus", cat: "fichiers", tags: ["nouveau dossier", "ajouter un dossier"], e: FOLDER, c: "M12 10.5V17M8.75 13.75H15.25" },
  { name: "clipboard", cat: "fichiers", tags: ["presse-papiers", "coller", "bloc-notes"], e: "M5 20.5V5.5H9V3.5H15V5.5A4 4 0 0 1 19 9.5V20.5z", c: "M9 5.5V7.5H15V5.5M8.5 12H15.5", co: out("M8.5 16H13", "end") },
  { name: "archivebox", cat: "fichiers", tags: ["archiver", "boîte", "ranger"], e: `${surface(3.5, 4, 20.5, 8.5)}M4.5 8.5H19.5V20H4.5z`, c: "M3.5 8.5H20.5M10 12.5H14" },
  { name: "tray.and.arrow.down", cat: "fichiers", tags: ["boîte de réception", "recevoir", "inbox"], e: TRAY, po: out("M12 3.5V12.5", "start") + out("M8 8.5L12 12.5L16 8.5"), cut: false },
  { name: "tray.and.arrow.up", cat: "fichiers", tags: ["boîte d'envoi", "envoyer", "outbox"], e: TRAY, po: out("M12 12.5V3.5", "start") + out("M8 7.5L12 3.5L16 7.5"), cut: false },
  { name: "externaldrive", cat: "fichiers", tags: ["disque externe", "stockage", "volume"], e: surface(3.5, 8.5, 20.5, 15.5), c: "M15 12H17.25" },
  { name: "cylinder.split.1x2", cat: "fichiers", tags: ["base de données", "database", "stockage", "table"], e: "M5 6.5A9.67 9.67 0 0 1 19 6.5V17.5A9.67 9.67 0 0 1 5 17.5z", c: "M5 6.5A9.67 9.67 0 0 0 19 6.5M5 12A9.67 9.67 0 0 0 19 12" },
  { name: "server.rack", cat: "fichiers", tags: ["serveur", "hébergement", "infrastructure", "cloud"], e: surface(4, 3, 20, 10) + surface(4, 14, 20, 21), c: "M7 6.5H9.5M7 17.5H9.5" },
  { name: "tablecells", cat: "fichiers", tags: ["tableau", "grille", "cellules", "feuille de calcul"], e: surface(3.5, 4.5, 20.5, 19.5), c: "M3.5 9.5H20.5M3.5 14.5H20.5M9 4.5V19.5M15 4.5V19.5" },
  { name: "chart.bar", cat: "fichiers", tags: ["graphique", "barres", "statistiques", "histogramme"], e: "M4.5 19.5V11H7.5V19.5zM10.5 19.5V4.5H13.5V19.5zM16.5 19.5V13.5H19.5V19.5z" },
  { name: "chart.pie", cat: "fichiers", tags: ["graphique", "camembert", "répartition", "secteurs"], e: CIRCLE, c: "M12 3V12L18.36 18.36M12 12H21" },
  { name: "chart.line.uptrend.xyaxis", cat: "fichiers", tags: ["graphique", "courbe", "hausse", "tendance", "croissance"], p: "M7.5 15.5L11 10.5 14 13.5 19 6.5M14.75 6.5H19V10.75", po: out("M4 4V20H20", "start") },
  { name: "paperclip", cat: "fichiers", tags: ["pièce jointe", "trombone", "joindre"], p: "M16.5 6.5L9 14A2.12 2.12 0 0 0 12 17L19.5 9.5A4.24 4.24 0 0 0 13.5 3.5L6 11A6.36 6.36 0 0 0 15 20L21 14" },
  { name: "printer", cat: "fichiers", tags: ["imprimer", "imprimante"], e: "M7 17H3.5V9.5H18A2.5 2.5 0 0 1 20.5 12V17H17", p: "M7 9.5V4H15A2 2 0 0 1 17 6V9.5M7 14H17V20.5H7z", h: "M7 14H17V18H7z", cut: false, fade: "p" },
  { name: "qrcode", cat: "fichiers", tags: ["QR code", "scanner", "code"], e: surface(3.5, 3.5, 10.5, 10.5) + surface(13.5, 3.5, 20.5, 10.5) + surface(3.5, 13.5, 10.5, 20.5), co: block(7, 7, 0.1, 0.5) + block(17, 7, 0.1, 0.5) + block(7, 17, 0.1, 0.5), p: "M12.75 13.5H17V17M17 20.5H20.5V17", po: block(20.5, 13.5, 0, 0.5) + block(13.5, 20.5, 0, 0.5), cut: false },
  { name: "barcode", cat: "fichiers", tags: ["code-barres", "scanner", "produit"], p: "M3.5 5.5V18.5M7 5.5V18.5M9.5 5.5V18.5M13 5.5V18.5M16.5 5.5V18.5M20.5 5.5V18.5" },

  // ——— Communication
  { name: "envelope", cat: "communication", tags: ["mail", "courrier", "e-mail", "message", "enveloppe"], e: surface(3.5, 5, 20.5, 19), c: "M3.5 5L12 13.5 19.04 6.46" },
  { name: "envelope.open", cat: "communication", tags: ["mail lu", "ouvrir", "courrier"], e: "M3.5 20V10L12 4 20.5 10V20z", c: "M3.5 10L12 16 20.5 10" },
  { name: "bubble.left", cat: "communication", tags: ["message", "discussion", "chat", "commentaire", "bulle"], e: "M3.5 19.5V4.5H15.5A5 5 0 0 1 20.5 9.5V16H8.97z" },
  { name: "bubble.left.and.bubble.right", cat: "communication", tags: ["conversation", "discussion", "chat", "messagerie", "discord"], e: "M3.5 15.38V3.5H12A3.5 3.5 0 0 1 15.5 7V12.5H8z", p: "M17.75 8.5H18A2.5 2.5 0 0 1 20.5 11V20.38L16 17.5H9.5V15", cut: false, fade: "p" },
  { name: "phone", cat: "communication", tags: ["téléphone", "appeler", "appel"], p: PHONE, pf: "=" },
  { name: "video", cat: "communication", tags: ["visio", "caméra", "appel vidéo", "enregistrer"], e: VIDEO },
  { name: "at", cat: "communication", tags: ["arobase", "mention", "adresse e-mail"], p: `${circle(12, 12, 4)}M16 8V13.5A2.5 2.5 0 0 0 21 13.5V12A9 9 0 1 0 17.5 19.1` },
  { name: "number", cat: "communication", tags: ["dièse", "hashtag", "canal", "numéro", "slack"], p: "M[5.97 -.5] 9.25H[18.03 .5]M[5.97 -.5] 14.75H[18.03 .5]", po: [9.573, 14.427].map((x) => out(`M[${trim(x + 1.122, 3)} .075] [4.52 -.5]L[${trim(x - 1.122, 3)} -.075] [19.48 .5]`, "", "both")).join("") },
  { name: "bell", cat: "communication", tags: ["notifications", "alerte", "cloche", "rappel"], e: BELL },
  { name: "bell.badge", cat: "communication", tags: ["nouvelle notification", "non lu", "pastille"], e: BELL, f: circle(19.5, 4.25, 1.75) },
  { name: "bell.slash", cat: "communication", tags: ["notifications coupées", "silencieux", "ne pas déranger"], e: BELL, p: SLASH, keep: true },
  { name: "megaphone", cat: "communication", tags: ["annonce", "promotion", "haut-parleur", "campagne"], e: "M3.5 8.5H8L17 4V20L8 15.5H3.5z", p: "M8 15.43V20.5H11.5V17.18M19.5 9A4.5 4.5 0 0 1 19.5 15", cut: false, fade: "p" },
  { name: "antenna.radiowaves.left.and.right", cat: "communication", tags: ["diffusion", "réseau cellulaire", "antenne", "signal", "live"], p: "M12 11.35V20M6.5 5A7.8 7.8 0 0 0 6.5 16M17.5 5A7.8 7.8 0 0 1 17.5 16M9 7.5A4.3 4.3 0 0 0 9 13.5M15 7.5A4.3 4.3 0 0 1 15 13.5", po: disc(12, 10.5, 0.85, 0.5) },
  { name: "headset", cat: "communication", tags: ["casque micro", "vocal", "discord", "twitch", "gaming", "support", "chat vocal"], e: "M4 11.5H8V18.5H4zM16 11.5H20V18.5H16z", p: "M4 11.57V11A8 8 0 0 1 20 11V11.57", po: out("M18 18.43V21.5H13", "end"), cut: false, fade: "p" },
  { name: "headphones", cat: "communication", tags: ["casque", "écouter", "support", "audio"], e: "M4 13H8V20H4zM16 13H20V20H16z", p: "M4 13.07V12A8 8 0 0 1 20 12V13.07", cut: false, fade: "p" },

  // ——— Gestes & émotions
  { name: "face.smiling", cat: "gestes", tags: ["sourire", "content", "emoji", "réaction", "heureux"], e: CIRCLE, c: `${EYES}M8 14A4.5 4.5 0 0 0 16 14` },
  { name: "face.neutral", cat: "gestes", tags: ["neutre", "bof", "emoji", "réaction"], e: CIRCLE, c: `${EYES}M8.5 15H15.5` },
  { name: "face.frowning", cat: "gestes", tags: ["triste", "mécontent", "emoji", "réaction"], e: CIRCLE, c: `${EYES}M8 16.5A4.5 4.5 0 0 1 16 16.5` },
  { name: "hand.thumbsup", cat: "gestes", tags: ["pouce levé", "j'aime", "approuver", "like", "bravo", "facebook"], e: "M3.5 10.5H8.25L10.75 3.5H11A2.5 2.5 0 0 1 13.5 6V9.5H17.5A3 3 0 0 1 20.5 12.5V20H3.5z", c: "M7.5 10.5V20" },
  { name: "hand.thumbsdown", cat: "gestes", tags: ["pouce baissé", "je n'aime pas", "désapprouver", "dislike"], e: "M3.5 4H17.5A3 3 0 0 1 20.5 7V14.5H13.5V18A2.5 2.5 0 0 1 11 20.5H10.75L8.25 13.5H3.5z", c: "M7.5 4V13.5" },
  { name: "hand.raised", cat: "gestes", tags: ["main levée", "stop", "bonjour", "attendre", "question"], p: `${hand(8)}M11 5.5V11.5M14 5.5V11.5M17 8V11.5`, pf: fingers(8) },
  { name: "hand.point.up", cat: "gestes", tags: ["pointer", "index", "curseur", "toucher", "cliquer"], p: "M9 13.75V3.5H12V10.5H16A4 4 0 0 1 20 14.5V16L18 21H11L4.25 13.75 6.25 11.75z", pf: "=" },
  { name: "hand.wave", cat: "gestes", tags: ["saluer", "coucou", "bonjour", "au revoir", "main"], p: `${hand(9)}M12 5.5V11.5M15 5.5V11.5M18 8V11.5`, pf: fingers(9), f: out("M6 5A6 6 0 0 0 4.5 8.5") + out("M3.5 2.5A9 9 0 0 0 2 7") },

  // ——— Personnes & comptes
  { name: "person", cat: "personnes", tags: ["utilisateur", "profil", "compte", "contact", "personne"], e: `${circle(12, 7.5, 4)}M4.5 20.5A7.5 7.5 0 0 1 19.5 20.5z` },
  { name: "person.2", cat: "personnes", tags: ["groupe", "équipe", "contacts", "partagé"], e: `${circle(9, 8, 3.5)}M2.5 19.5A6.5 6.5 0 0 1 15.5 19.5z`, p: "M15.5 4.5A3.5 3.5 0 0 1 15.5 11.5M17.55 13.86A6 6 0 0 1 21.5 19.5V[19.5 .5]", keep: true, fade: "p" },
  { name: "person.badge.plus", cat: "personnes", tags: ["ajouter un contact", "inviter", "nouvel utilisateur"], e: PERSON_LEFT, p: "M19.25 10.25V15.75M16.5 13H22", cut: false },
  { name: "person.crop.circle", cat: "personnes", tags: ["profil", "compte", "utilisateur", "avatar", "personne"], e: CIRCLE, p: `${circle(12, 9, 2.75)}M6.28 18.95A6 6 0 0 1 17.72 18.95` },
  { name: "person.crop.square", cat: "personnes", tags: ["portrait", "photo d'identité", "avatar carré"], e: SQUARE, p: `${circle(12, 9.25, 2.75)}M6.02 20.5A6 6 0 0 1 17.98 20.5` },
  { name: "person.wave.2", cat: "personnes", tags: ["présentation", "bienvenue", "saluer", "onboarding"], e: PERSON_LEFT, p: "M16.32 4.96A7.5 7.5 0 0 1 16.32 13.04M19.27 3.07A11 11 0 0 1 19.27 14.93", cut: false, fade: "p" },

  // ——— Commerce & paiement
  { name: "creditcard", cat: "commerce", tags: ["carte bancaire", "paiement", "carte de crédit", "payer"], e: surface(2.5, 5, 21.5, 19), c: "M2.5 10H21.5M6 15H10.5" },
  { name: "banknote", cat: "commerce", tags: ["billet", "argent", "espèces", "cash"], e: surface(2.5, 6, 21.5, 18), c: `${circle(12, 12, 3)}M5.25 12H6.75M17.25 12H18.75` },
  { name: "cart", cat: "commerce", tags: ["panier", "acheter", "boutique", "commande"], po: out("M3 4.5H5.5L7.9 15H18.5L20.5 7.5H6.19", "start") + disc(9.5, 19.5, 0.65, 0.5) + disc(17, 19.5, 0.65, 0.5) },
  { name: "bag", cat: "commerce", tags: ["sac", "achats", "boutique", "shopping"], e: "M6 8.5H18L19 21H5z", p: "M9 11V7A3 3 0 0 1 15 7V11", cut: false, fade: "p" },
  { name: "tag", cat: "commerce", tags: ["étiquette", "label", "catégorie", "prix"], e: "M3.5 3.5H12L20.75 12.25 12.25 20.75 3.5 12z", co: disc(8, 8, 0.35, 0.5) },
  { name: "percent", cat: "commerce", tags: ["pourcentage", "remise", "promotion", "taux"], e: [[6.79, 8.26], [17.21, 15.74]].map(([x, y]) => `M${trim(x - 2.7, 2)} ${y}a2.7 3.29 0 1 0 5.4 0a2.7 3.29 0 1 0 -5.4 0z`).join(""), po: out("M[15.581 .255] [4.975 -.5]L[8.419 -.255] [19.025 .5]", "", "both"), cut: false },
  { name: "gift", cat: "commerce", tags: ["cadeau", "offrir", "récompense", "bonus"], e: "M4.5 11H19.5V20.5H4.5z", c: "M12 11V20.5", p: "M3 7.5H21V11H3zM12 7.5V11M12 7.5A4.5 4.5 0 0 0 7.5 3V7.5M12 7.5A4.5 4.5 0 0 1 16.5 3V7.5", cut: false, fade: "e" },
  { name: "receipt", cat: "commerce", tags: ["reçu", "ticket", "facture", "note"], e: "M5.5 20.5V3.5H14A4.5 4.5 0 0 1 18.5 8V20.5L16.33 19 14.17 20.5 12 19 9.83 20.5 7.67 19z", c: "M9 8.5H14M9 12H15", co: out("M9 15.5H12", "end") },
  { name: "wallet.pass", cat: "commerce", tags: ["portefeuille", "carte", "pass", "billets"], e: surface(3.5, 4.5, 20.5, 19.5), c: "M3.5 9.5H20.5M14.5 14.5H17.5" },
  { name: "storefront", cat: "commerce", tags: ["boutique", "magasin", "commerce", "vitrine"], e: "M4 9.87V20.5H20V9.87", p: "M16.5 8A2.25 2.25 0 0 0 21 8V7L19 3.5H5L3 7V8A2.25 2.25 0 0 0 7.5 8M7.5 8A2.25 2.25 0 0 0 12 8M12 8A2.25 2.25 0 0 0 16.5 8", c: `M9.75 20.5${DOOR}20.5`, cut: false, fade: "e" },
  { name: "dollarsign.circle", cat: "commerce", tags: ["dollar", "prix", "monnaie", "coût"], e: CIRCLE, po: word("S", 12, 12, 8) + out("M12 5.5V8") + out("M12 16V18.5") },
  { name: "eurosign.circle", cat: "commerce", tags: ["euro", "prix", "monnaie", "coût"], e: CIRCLE, po: word("€", 12, 12, 9.7) },
  { name: "bitcoinsign.circle", cat: "commerce", tags: ["bitcoin", "crypto", "cryptomonnaie", "BTC"], e: CIRCLE, p: "M10.5 5.75V7.75M13 5.75V7.75M10.5 16.25V18.25M13 16.25V18.25", po: word("B", 12, 12, 8.5) },
  { name: "chart.candlestick", cat: "commerce", tags: ["bourse", "trading", "chandeliers", "cours", "marché"], e: "M5 8H8V14H5zM10.5 5H13.5V12H10.5zM16 10H19V17H16z", p: "M6.5 4.5V8.07M6.5 13.93V18M12 2V5.07M12 11.93V15.5M17.5 6.5V10.07M17.5 16.93V21", cut: false },
  { name: "chart.line.downtrend.xyaxis", cat: "commerce", tags: ["baisse", "perte", "tendance", "cours"], p: "M7.5 7L11 12 14 9 19 16M14.75 16H19V11.75", po: out("M4 4V20H20", "start") },

  // ——— Appareils & système
  { name: "iphone", cat: "appareils", tags: ["téléphone", "smartphone", "mobile", "appareil"], e: surface(6, 2.5, 18, 21.5), c: "M10 5.5H14" },
  { name: "ipad", cat: "appareils", tags: ["tablette", "appareil"], e: surface(3.5, 3, 20.5, 21), c: "M10.5 18H13.5" },
  { name: "laptopcomputer", cat: "appareils", tags: ["ordinateur portable", "mac", "notebook"], e: surface(4, 5, 20, 16), p: "M2 19.5H22", cut: false },
  { name: "desktopcomputer", cat: "appareils", tags: ["ordinateur", "écran", "bureau", "moniteur"], e: surface(3, 4, 21, 16), p: "M12 15.93V20M7.5 20H16.5", cut: false },
  { name: "watch", cat: "appareils", tags: ["montre", "montre connectée", "poignet"], e: surface(7, 6, 17, 18, 2.5), p: "M9.5 6.07V3H14.5V6.07M9.5 17.93V21H14.5V17.93", cut: false },
  { name: "keyboard", cat: "appareils", tags: ["clavier", "saisie", "touches"], e: surface(2.5, 6.5, 21.5, 17.5), c: "M8 15H16", co: [9.5, 12.25].flatMap((y) => [6.25, 10.08, 13.92, 17.75].map((x) => block(x, y, 0.1, 0.45))).join("") },
  { name: "computermouse", cat: "appareils", tags: ["souris", "pointeur", "clic"], e: "M7 9A5 5 0 0 1 17 9V15A5 5 0 0 1 7 15z", co: out("M12 4V8.5", "end") },
  { name: "battery.100", cat: "appareils", tags: ["batterie pleine", "énergie", "charge"], ...BATTERY, f: CHARGE },
  { name: "battery.50", cat: "appareils", tags: ["batterie moitié", "énergie"], ...BATTERY, f: "M5 9.75H11V14.25H5z", h: "M12 9.75H17V14.25H12z" },
  { name: "battery.25", cat: "appareils", tags: ["batterie faible", "énergie", "alerte"], ...BATTERY, f: "M5 9.75H8V14.25H5z", h: "M9 9.75H17V14.25H9z" },
  { name: "battery.100.bolt", cat: "appareils", tags: ["en charge", "batterie", "éclair", "secteur"], ...BATTERY, f: CHARGE, h: "M12.5 8.25L8.25 12.75H10.75L9.5 15.75L13.75 11.25H11.25z" },
  { name: "bolt", cat: "appareils", tags: ["éclair", "énergie", "flash", "rapide", "charge"], p: "M10 3.5H16.5L14 9.5H18.5L8.5 19 10 13.5H6z", pf: "M9.49 2.75L17.63 2.75L15.13 8.75L20.38 8.75L7.07 21.39L9.02 14.25L4.89 14.25z" },
  { name: "power", cat: "appareils", tags: ["marche/arrêt", "allumer", "éteindre", "alimentation"], p: "M12 3V12M7.05 7.05A7 7 0 1 0 16.95 7.05" },
  { name: "wifi", cat: "appareils", tags: ["réseau", "connexion", "sans fil", "signal"], p: "M2.5 9A14 14 0 0 1 21.5 9M5.5 12.5A9.5 9.5 0 0 1 18.5 12.5M8.5 16A5 5 0 0 1 15.5 16", po: disc(12, 19.25, 0.35, 0.5) },
  { name: "wifi.slash", cat: "appareils", tags: ["hors ligne", "pas de réseau", "déconnecté"], p: "M2.5 9A14 14 0 0 1 21.5 9M5.5 12.5A9.5 9.5 0 0 1 18.5 12.5M8.5 16A5 5 0 0 1 11.75 14.58M4 4L20 20", po: disc(12, 19.25, 0.35, 0.5) },
  { name: "bluetooth", cat: "appareils", tags: ["sans fil", "appairage", "casque", "connexion"], p: "M7 7.5L17 16 12 20V4L17 8 7 16.5" },
  { name: "cellularbars", cat: "appareils", tags: ["réseau mobile", "signal", "barres", "réception"], e: "M2.75 20V15.5H5.5V20zM8 20V12H10.75V20zM13.25 20V8.5H16V20zM18.5 20V4.5H21.25V20z" },
  { name: "edge", cat: "appareils", tags: ["réseau", "EDGE", "2G", "données mobiles"], po: word("E", 12, 12, 13) },
  { name: "2g", cat: "appareils", tags: ["réseau", "2G", "données mobiles", "GPRS"], po: word("2G", 12, 12, 9.6, 3.5) },
  { name: "3g", cat: "appareils", tags: ["réseau", "3G", "données mobiles", "UMTS"], po: word("3G", 12, 12, 9.6, 3.5) },
  { name: "4g", cat: "appareils", tags: ["réseau", "4G", "données mobiles"], po: word("4G", 12, 12, 9.6, 3.5) },
  { name: "5g", cat: "appareils", tags: ["réseau", "5G", "données mobiles"], po: word("5G", 12, 12, 9.6, 3.5) },
  { name: "lte", cat: "appareils", tags: ["réseau", "LTE", "4G", "données mobiles"], po: word("LTE", 12, 12, 6.6, 3.15) },
  { name: "cpu", cat: "appareils", tags: ["processeur", "puce", "calcul", "performances"], e: surface(6, 6, 18, 18), c: surface(9.5, 9.5, 14.5, 14.5), p: "M9 6.07V3M12 6.07V3M15 6.2V3M9 21V17.93M12 21V17.93M15 21V17.93M6.07 9H3M6.07 12H3M6.07 15H3M21 9H17.8M21 12H17.93M21 15H17.93", cut: false },
  { name: "memorychip", cat: "appareils", tags: ["mémoire", "RAM", "composant"], e: surface(4, 6, 20, 16), co: [8, 12, 16].map((x) => out(`M${x} 9.5V12.75`, "end")).join(""), p: "M6.5 15.93V19M10.17 15.93V19M13.83 15.93V19M17.5 15.93V19", cut: false },
  { name: "sdcard", cat: "appareils", tags: ["carte SD", "stockage", "mémoire"], e: surface(6, 3.5, 18, 20.5), co: [9, 12, 15].map((x) => out(`M${x} 7V10`, "end")).join("") },
  { name: "airplane", cat: "appareils", tags: ["mode avion", "voyage", "vol"], p: "M10.5 9V4.5A1.5 1.5 0 0 1 13.5 4.5V9L21 13.5V16L13.5 13.5V17.5L15.5 19V21L12 20 8.5 21V19L10.5 17.5V13.5L3 16V13.5z", pf: "=" },
  { name: "tv", cat: "appareils", tags: ["télévision", "écran", "diffuser"], e: surface(3, 5, 21, 17), p: "M8 20.5H16", cut: false },

  // ——— Cartes & lieux
  { name: "map", cat: "cartes", tags: ["carte", "plan", "itinéraire"], e: "M3.5 6.5L9 4 15 6.5 20.5 4V17.5L15 20 9 17.5 3.5 20z", c: "M9 4V17.5M15 6.5V20" },
  { name: "mappin", cat: "cartes", tags: ["épingle", "lieu", "position", "adresse"], e: "M12 20.75L6.64 12.92A6.5 6.5 0 1 1 17.36 12.92z", c: circle(12, 9.25, 2.5) },
  { name: "mappin.and.ellipse", cat: "cartes", tags: ["lieu", "position actuelle", "destination"], e: "M12 16.5L7.9 10.61A5 5 0 1 1 16.1 10.61z", c: circle(12, 7.75, 2), p: "M6.5 17.2A8.25 2.75 0 1 0 17.5 17.2", cut: false, fade: "p" },
  { name: "location", cat: "cartes", tags: ["localisation", "position", "GPS", "boussole"], p: "M19.5 4.5L4.75 10.75 11.5 12.5 13.25 19.25z", pf: "=" },
  { name: "location.north", cat: "cartes", tags: ["nord", "aiguille", "direction", "cap"], p: "M12 5.5L18 19.5 12 16 6 19.5z", pf: "=" },
  { name: "compass", cat: "cartes", tags: ["boussole", "explorer", "navigateur", "direction", "safari"], e: CIRCLE, c: "M15 9L13.5 13.5 9 15 10.5 10.5z" },
  { name: "globe", cat: "cartes", tags: ["monde", "langue", "international", "web", "planète", "chrome", "navigateur"], e: CIRCLE, c: "M3 12H21M12 3A12.67 12.67 0 0 0 12 21A12.67 12.67 0 0 0 12 3" },
  { name: "signpost.right", cat: "cartes", tags: ["panneau", "direction", "guide", "orientation"], rtl: true, e: "M5 5.5H16L19.5 9 16 12.5H5z", p: "M10.5 12.43V21M7 21H14", po: out("M10.5 5.57V2.75", "end"), cut: false },
  { name: "car", cat: "cartes", tags: ["voiture", "trajet", "transport", "route"], e: "M4 17V10.5L6 5H15.9A3 3 0 0 1 18.72 6.97L20 10.5V17z", c: "M4 10.5H20M7 13.75H9M15 13.75H17", p: "M6.5 16.93V20M17.5 16.93V20", cut: false },
  { name: "bus", cat: "cartes", tags: ["bus", "transport en commun", "trajet"], e: surface(4, 3, 20, 18.5), c: "M4 8H20M4 13H20M7 15.9H9M15 15.9H17", p: "M7 18.43V21M17 18.43V21", cut: false },
  { name: "flag", cat: "cartes", tags: ["drapeau", "signaler", "marquer", "jalon"], e: surface(4.25, 5, 19.75, 14.5), po: out("M4.25 21V2.75", "end"), cut: false },
  { name: "building.2", cat: "cartes", tags: ["bâtiment", "bureau", "entreprise", "ville", "immeuble"], e: `M3.5 20.5V9.5H11.5V20.5z${surface(11.5, 3.5, 20.5, 20.5)}`, c: "M6.5 13H8.5M6.5 16.5H8.5M15 7.5H17M15 11H17M15 14.5H17" },

  // ——— Temps & agenda
  { name: "clock", cat: "temps", tags: ["heure", "récents", "historique", "horloge", "durée"], e: CIRCLE, co: out("M12 7V12.5L15.5 14.75", "start") },
  { name: "alarm", cat: "temps", tags: ["réveil", "alarme", "rappel", "sonnerie"], e: circle(12, 13, 7.5), co: out("M12 8.75V13.25L14.75 15", "start"), p: "M4.75 5.75L7.75 2.75M19.25 5.75L16.25 2.75", cut: false },
  { name: "timer", cat: "temps", tags: ["minuteur", "compte à rebours", "chrono"], e: circle(12, 13.5, 7.5), co: out("M12 9.25V14.25", "start"), p: "M9.5 3H14.5M12 3V6.07", cut: false },
  { name: "hourglass", cat: "temps", tags: ["sablier", "attente", "chargement", "délai"], e: SAND_TOP + SAND_FOOT, p: PLATES, cut: false },
  { name: "calendar", cat: "temps", tags: ["date", "agenda", "calendrier", "événement", "planning"], e: MONTH, c: "M3.5 10.5H20.5", po: PINS, cut: false },
  { name: "calendar.badge.plus", cat: "temps", tags: ["nouvel événement", "ajouter au calendrier", "planifier"], e: MONTH, c: "M3.5 10.5H20.5M12 12.75V18.25M9.25 15.5H14.75", po: PINS, cut: false },
  { name: "calendar.badge.clock", cat: "temps", tags: ["échéance", "rendez-vous", "horaire", "deadline"], e: circle(17, 17, 4.5), c: "M17 14.75V17L18.75 18.1", p: "M11 20.5H3.5V5.5H15.5A5 5 0 0 1 20.5 10.5H3.5", po: PINS, pf: `M3.5 5.5V9.75H20.44A5 5 0 0 0 15.5 5.5zM3.5 11.25V20.5H20.5V11.25z${PINS}`, fade: "p" },

  // ——— Développement
  { name: "terminal", cat: "dev", tags: ["terminal", "console", "ligne de commande", "shell"], e: surface(2.5, 4, 21.5, 20), co: out("M6.5 9L9.5 12L6.5 15") + out("M12 15H17", "end") },
  { name: "chevron.left.forwardslash.chevron.right", cat: "dev", tags: ["code", "développeur", "source", "balise", "html"], p: "M8 7L3 12 8 17M16 7L21 12 16 17M14 4L10 20" },
  { name: "curlybraces", cat: "dev", tags: ["accolades", "JSON", "objet", "code"], p: "M9.25 4H8.5A2.5 2.5 0 0 0 6 6.5V9.75A2.25 2.25 0 0 1 3.75 12M2.4 12H3.75A2.25 2.25 0 0 1 6 14.25V17.5A2.5 2.5 0 0 0 8.5 20H9.25M14.75 4H15.5A2.5 2.5 0 0 1 18 6.5V9.75A2.25 2.25 0 0 0 20.25 12M21.6 12H20.25A2.25 2.25 0 0 0 18 14.25V17.5A2.5 2.5 0 0 1 15.5 20H14.75" },
  { name: "arrow.triangle.branch", cat: "dev", tags: ["git", "branche", "fork", "version"], e: circle(6, 4.5, 2.5) + circle(6, 19.5, 2.5) + circle(18, 8, 2.5), p: "M6 6.93V17.07M18 10.43A6 6 0 0 1 12 16.5H6", cut: false },
  { name: "arrow.triangle.merge", cat: "dev", tags: ["git", "fusionner", "merge", "version"], e: circle(6, 4.5, 2.5) + circle(18, 4.5, 2.5) + circle(12, 19.5, 2.5), p: "M6 6.93V9.5A4 4 0 0 0 10 13.5H14A4 4 0 0 0 18 9.5V6.93M12 13.5V17.07", cut: false },
  { name: "arrow.triangle.pull", cat: "dev", tags: ["git", "pull request", "demande de fusion", "revue"], e: circle(6, 4.5, 2.5) + circle(6, 19.5, 2.5) + circle(18, 19.5, 2.5), p: "M6 6.93V17.07M13 4.5H15.5A2.5 2.5 0 0 1 18 7V17.07M15.5 2L13 4.5 15.5 7", cut: false },
  { name: "point.3.connected.trianglepath.dotted", cat: "dev", tags: ["graphe", "nœuds", "réseau", "commits", "relations"], e: circle(12, 5, 2.5) + circle(5, 18.5, 2.5) + circle(19, 18.5, 2.5), p: "M10.88 7.16L6.12 16.34M13.12 7.16L17.88 16.34M7.43 18.5H16.57", cut: false },
  { name: "ladybug", cat: "dev", tags: ["bug", "bogue", "insecte", "erreur", "débogage"], e: circle(12, 14.5, 6.5), c: "M12 8V21", co: [[8.75, 12.5], [15.25, 12.5], [9, 16.75], [15, 16.75]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join(""), p: "M9 3.5L10.37 8.28M15 3.5L13.63 8.28M5.88 12.5H2.75M18.12 12.5H21.25M6.32 17.51L3.75 19.25M17.68 17.51L20.25 19.25", cut: false },
  { name: "hammer", cat: "dev", tags: ["build", "construire", "outil", "marteau", "compiler"], e: "M9.5 6L12.5 3 20.5 11 17.5 14z", p: "M12.75 9.25L3.5 18.5 5.5 20.5 14.75 11.25", cut: false },
  { name: "wrench", cat: "dev", tags: ["outil", "réparer", "réglage", "maintenance", "clé"], p: "M17 4A5.5 5.5 0 0 0 9.82 11.18L3.75 17.25 6.75 20.25 12.82 14.18A5.5 5.5 0 0 0 20 7L16.25 10.75 13.25 7.75z", pf: "=" },
  { name: "puzzlepiece", cat: "dev", tags: ["extension", "module", "plugin", "intégration"], p: "M6 18V14A2 2 0 1 1 6 10V6H10A2 2 0 1 1 14 6H16A2 2 0 0 1 18 8V10A2 2 0 1 1 18 14V18H14A2 2 0 1 1 10 18z", pf: "=" },
  { name: "cube", cat: "dev", tags: ["3D", "objet", "paquet", "volume", "package"], e: CUBE, c: FACES },
  { name: "shippingbox", cat: "dev", tags: ["colis", "livraison", "paquet", "dépendance", "npm"], e: CUBE, c: `${FACES}M8 5.25L16 9.75` },
  { name: "command", cat: "dev", tags: ["commande", "raccourci", "cmd", "touche"], p: "M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9zM15 9H17.5A2.5 2.5 0 1 0 15 6.5V9zM9 15V17.5A2.5 2.5 0 1 1 6.5 15H9zM15 15V17.5A2.5 2.5 0 1 0 17.5 15H15zM9 9H15V15H9z" },
  { name: "option", cat: "dev", tags: ["option", "alt", "touche", "raccourci"], p: "M3.5 6.5H8.5L15.5 17.5H20.5M14.5 6.5H20.5" },
  { name: "control", cat: "dev", tags: ["contrôle", "ctrl", "touche", "raccourci"], p: "M5.5 15L12 8.5 18.5 15" },
  { name: "shift", cat: "dev", tags: ["majuscule", "shift", "touche"], p: "M12 4L4 12.5H8.5V20H15.5V12.5H20z", pf: "=" },
  { name: "delete.left", cat: "dev", tags: ["retour arrière", "backspace", "effacer", "supprimer"], rtl: true, e: "M8.5 19L2.5 12 8.5 5H16.5A4.5 4.5 0 0 1 21 9.5V19z", c: "M11.25 9.25L16.75 14.75M16.75 9.25L11.25 14.75" },
  { name: "return", cat: "dev", tags: ["entrée", "retour", "valider", "touche"], rtl: true, po: out("M20 6V9.5A4.5 4.5 0 0 1 15.5 14H4", "start") + out("M8.5 9.5L4 14L8.5 18.5") },
  { name: "macwindow", cat: "dev", tags: ["fenêtre", "application", "bureau", "interface"], e: surface(3, 4, 21, 20), c: "M3 9.5H21", co: disc(6.5, 6.75, 0.1, 0.5) + disc(9.75, 6.75, 0.1, 0.5) },
  { name: "cat", cat: "dev", tags: ["chat", "github", "mascotte", "open source", "dépôt", "animal"], e: "M5 4.5L8.5 8H15.5L19 4.5V13A7 7 0 0 1 5 13z", c: "M10.75 16L12 14.75 13.25 16", co: disc(9.25, 11.5, 0.1, 0.5) + disc(14.75, 11.5, 0.1, 0.5), p: "M2.5 14.5H5.23M18.77 14.5H21.5", cut: false },
  { name: "function", cat: "dev", tags: ["fonction", "formule", "ƒ", "expression"], p: "M16 4.5H14.5A2 2 0 0 0 12.5 6.3L11.2 18A2 2 0 0 1 9.2 19.8H7.75M8.25 10.5H15.75" },

  // ——— Sécurité & accessibilité
  { name: "lock", cat: "securite", tags: ["verrouillé", "sécurité", "cadenas", "privé", "protégé"], e: surface(5, 10.5, 19, 20.5), p: "M8 10.57V7.5A4 4 0 0 1 16 7.5V10.57", cut: false, fade: "p" },
  { name: "lock.open", cat: "securite", tags: ["déverrouillé", "ouvert", "accès", "cadenas ouvert"], e: surface(5, 10.5, 19, 20.5), p: "M8 10.57V7.5A4 4 0 0 1 15.37 5.35", cut: false, fade: "p" },
  { name: "key", cat: "securite", tags: ["clé", "mot de passe", "accès", "identifiant"], e: circle(15.5, 8.5, 5), h: circle(16.75, 7.25, 1.25), p: "M12 12L3.5 20.5M5.5 18.5L7.75 20.75M8.5 15.5L10.75 17.75", cut: false },
  { name: "shield", cat: "securite", tags: ["protection", "sécurité", "bouclier", "confidentialité"], e: SHIELD },
  { name: "checkmark.shield", cat: "securite", tags: ["protégé", "vérifié", "sécurisé", "conforme"], e: SHIELD, po: out("M8 11.75L10.75 14.5L16 8.75", "start") },
  { name: "exclamationmark.shield", cat: "securite", tags: ["risque", "alerte de sécurité", "vulnérabilité"], e: SHIELD, po: word("!", 12, 12, 8) },
  { name: "checkmark.seal", cat: "securite", tags: ["certifié", "vérifié", "badge", "authentique"], e: SEAL, po: TICK },
  { name: "xmark.seal", cat: "securite", tags: ["révoqué", "non vérifié", "refusé", "badge"], e: SEAL, p: CROSS },
  { name: "touchid", cat: "securite", tags: ["empreinte", "biométrie", "authentification", "doigt"], p: "M4 7.88A9.5 9.5 0 0 1 20 7.88", po: out("M5.75 18.5V13A6.25 6.25 0 0 1 12 6.75A6.25 6.25 0 0 1 18.25 13V17", "both") + out("M8.9 21V13A3.1 3.1 0 0 1 12 9.9A3.1 3.1 0 0 1 15.1 13V20", "both") + out("M12 13V19", "end") },
  { name: "faceid", cat: "securite", tags: ["reconnaissance faciale", "biométrie", "visage", "authentification"], p: "M3.5 8V3.5H8M15.5 3.5H16A4.5 4.5 0 0 1 20.5 8V8.5M20.5 16V20.5H16M8 20.5H3.5V16M8.5 8.75V11M15.5 8.75V11M12 8.75V13H10.5M8.5 15A5 5 0 0 0 15.5 15" },
  { name: "eye", cat: "securite", tags: ["afficher", "visible", "aperçu", "mot de passe", "œil"], e: EYE, p: circle(12, 12, 3) },
  { name: "eye.slash", cat: "securite", tags: ["masquer", "invisible", "caché", "mot de passe"], e: EYE, p: circle(12, 12, 3) + SLASH, keep: true },
  { name: "accessibility", cat: "securite", tags: ["accessibilité", "handicap", "a11y", "inclusif"], e: CIRCLE, c: "M7.25 10.25H16.75M12 10.25V14L9.25 17.75M12 14L14.75 17.75", co: disc(12, 7, 0.4, 0.5) },
  { name: "ear", cat: "securite", tags: ["audition", "écouter", "son", "malentendant"], po: out("M6 11.5V10A6 6 0 0 1 12 4A6 6 0 0 1 17.196 13L13.37 19.625A2.75 2.75 0 0 1 8.67 19.73", "start"), p: "M9.25 10.5V10A2.75 2.75 0 1 1 14.38 11.38L13 13.76" },
  { name: "figure.roll", cat: "securite", tags: ["fauteuil roulant", "mobilité réduite", "accessibilité", "PMR"], e: circle(8.5, 16, 4.5), p: "M11 6.5V12.3H16.25L18.25 19.5H21M11 9H15.5", po: disc(11, 3.9, 0.5, 0.5), cut: false },

  // ——— Réglages
  { name: "gearshape", cat: "reglages", tags: ["réglages", "paramètres", "préférences", "engrenage", "configuration"], e: gear(8, 9.3, 7.3, 2.7, 3.6) + circle(12, 12, 3.2) },
  { name: "slider.horizontal.3", cat: "reglages", tags: ["réglages", "filtres", "ajuster", "curseurs"], e: circle(9, 7, 2.25) + circle(15, 12, 2.25) + circle(8, 17, 2.25), p: "M3.5 7H6.82M11.18 7H20.5M3.5 12H12.82M17.18 12H20.5M3.5 17H5.82M10.18 17H20.5", cut: false },
  { name: "switch.2", cat: "reglages", tags: ["interrupteurs", "options", "activer", "bascules"], e: circle(9, 7, 2.5) + circle(15, 17, 2.5), p: "M3.5 7H6.57M11.43 7H20.5M3.5 17H12.57M17.43 17H20.5", cut: false },
  { name: "line.3.horizontal.decrease", cat: "reglages", tags: ["filtrer", "trier", "affiner", "entonnoir"], p: "M3.5 7H20.5M6.75 12H17.25M10 17H14" },
  { name: "pin", cat: "reglages", tags: ["épingler", "fixer", "punaise", "garder en haut"], e: "M7 3.5H17L15 6.5V10.5L17.5 14.5H6.5L9 10.5V6.5z", po: out("M12 14.43V21", "end"), cut: false },
  { name: "moon", cat: "reglages", tags: ["mode sombre", "nuit", "ne pas déranger", "lune"], p: "M20 14.5A8.25 8.25 0 0 1 9.5 4A8.25 8.25 0 1 0 20 14.5z", pf: "=" },
  { name: "paintbrush", cat: "reglages", tags: ["apparence", "thème", "pinceau", "personnaliser", "couleur"], e: "M3.5 20.5V18.5A6 6 0 0 1 9.5 12.5A3 3 0 0 1 12.5 15.5A5 5 0 0 1 7.5 20.5z", p: "M11.57 13.43L20.25 4.75", cut: false },

  // ——— Statut
  { name: "info.circle", cat: "statut", tags: ["information", "aide", "détails", "à propos"], e: CIRCLE, po: shard(12, 8.5, "foot", 1, 1.15) + out("M12 10.75V17", "start") },
  { name: "questionmark.circle", cat: "statut", tags: ["aide", "question", "support", "inconnu"], e: CIRCLE, po: word("?", 12, 12, 10) },
  { name: "exclamationmark.circle", cat: "statut", tags: ["erreur", "attention", "important", "alerte"], e: CIRCLE, po: word("!", 12, 12, 10) },
  { name: "exclamationmark.triangle", cat: "statut", tags: ["attention", "avertissement", "erreur", "danger", "warning"], e: "M12 4.5L20.66 19.5H3.34z", po: word("!", 12, 13.6, 5.5) },
  { name: "ellipsis.circle", cat: "statut", tags: ["plus d'options", "menu", "davantage", "en cours"], e: CIRCLE, po: [8, 12, 16].map((x) => disc(x, 12, 0.25, 0.5)).join("") },
  { name: "nosign", cat: "statut", tags: ["interdit", "indisponible", "bloqué", "désactivé"], e: CIRCLE, p: "M5.64 5.64L18.36 18.36", keep: true },
  { name: "lightbulb", cat: "statut", tags: ["idée", "astuce", "conseil", "inspiration"], e: "M9.5 16.5V14.45A6 6 0 1 1 14.5 14.45V16.5z", p: "M9.5 19H14.5M10.75 21.5H13.25", cut: false, fade: "p" },
  { name: "gauge", cat: "statut", tags: ["jauge", "vitesse", "performance", "compteur", "mesure"], p: "M4.5 17A8 8 0 1 1 19.5 17M12.39 16.36L15 12", po: disc(12, 17, 0.75, 0.5) },
  { name: "hourglass.bottomhalf.filled", cat: "statut", tags: ["chargement", "patienter", "en cours", "presque fini"], e: SAND_TOP + SAND_FOOT, f: SAND_FOOT, h: "M9.25 5H14.75V6.4L12 9.45 9.25 6.4z", p: PLATES, cut: false },

  // ——— Média
  { name: "play", cat: "media", tags: ["lecture", "lire", "démarrer", "vidéo"], p: "M6.5 5V19L17.75 12z", pf: "=" },
  { name: "pause", cat: "media", tags: ["pause", "suspendre", "arrêter"], p: "M7 5H10.5V19H7zM13.5 5H17V19H13.5z", pf: "=" },
  { name: "stop", cat: "media", tags: ["stop", "arrêter", "fin"], p: "M5.5 5.5H18.5V18.5H5.5z", pf: "=" },
  { name: "backward", cat: "media", tags: ["reculer", "précédent", "rembobiner", "piste précédente"], p: "M11.5 5.75L4 12 11.5 18.25zM20.25 5.75L12.75 12 20.25 18.25z", pf: "=" },
  { name: "forward", cat: "media", tags: ["avancer", "suivant", "avance rapide", "piste suivante"], p: "M12.5 5.75L20 12 12.5 18.25zM3.75 5.75L11.25 12 3.75 18.25z", pf: "=" },
  { name: "backward.end", cat: "media", tags: ["début", "piste précédente", "revenir au début"], p: "M5.5 5.5V18.5M19 5.5L9.5 12 19 18.5z", pf: "M4.75 5.5H6.25V18.5H4.75zM19 5.5L9.5 12 19 18.5z" },
  { name: "forward.end", cat: "media", tags: ["fin", "piste suivante", "aller à la fin"], p: "M18.5 5.5V18.5M5 5.5L14.5 12 5 18.5z", pf: "M17.75 5.5H19.25V18.5H17.75zM5 5.5L14.5 12 5 18.5z" },
  { name: "play.rectangle", cat: "media", tags: ["vidéo", "lecteur", "film", "regarder", "youtube"], e: RECTANGLE, c: "M10 8.5V15.5L15.75 12z" },
  { name: "record.circle", cat: "media", tags: ["enregistrer", "rec", "capture", "en direct"], e: CIRCLE, f: circle(12, 12, 4), h: `${circle(12, 12, 5.75)}M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12z` },
  { name: "shuffle", cat: "media", tags: ["aléatoire", "mélanger", "lecture aléatoire"], po: out("M3.5 7H7.5L15 17H20.5", "start") + out("M17 13.5L20.5 17L17 20.5") + out("M3.5 17H7.5L9.93 13.76", "start") + out("M12.57 10.24L15 7H20.5") + out("M17 3.5L20.5 7L17 10.5") },
  { name: "repeat", cat: "media", tags: ["répéter", "boucle", "en boucle", "loop"], po: out("M4.5 12.5V11A4 4 0 0 1 8.5 7H19.5", "start") + out("M16 3.5L19.5 7L16 10.5") + out("M19.5 11.5V13A4 4 0 0 1 15.5 17H4.5", "start") + out("M8 13.5L4.5 17L8 20.5") },
  { name: "speaker.wave.2", cat: "media", tags: ["son", "volume", "haut-parleur", "audio"], e: SPEAKER, p: "M15.13 9.04A5.5 5.5 0 0 1 15.13 14.96M18.5 6.88A9.5 9.5 0 0 1 18.5 17.12", cut: false, fade: "p" },
  { name: "speaker.slash", cat: "media", tags: ["muet", "son coupé", "silence", "mute"], e: SPEAKER, p: "M15.5 9.25L21 14.75M21 9.25L15.5 14.75", cut: false },
  { name: "mic", cat: "media", tags: ["micro", "dictée", "enregistrer", "voix"], e: MIC, p: STAND, cut: false, fade: "p" },
  { name: "mic.slash", cat: "media", tags: ["micro coupé", "muet", "silence"], e: MIC, p: STAND + SLASH, keep: true, fade: "e" },
  { name: "camera", cat: "media", tags: ["appareil photo", "capturer", "prendre une photo"], e: "M3.5 19V7H7.5L9 4.5H15L16.5 7A4 4 0 0 1 20.5 11V19z", p: circle(12, 12.75, 3.25) },
  { name: "photo", cat: "media", tags: ["image", "photo", "galerie", "illustration"], e: surface(3.5, 4.5, 20.5, 19.5), c: "M3.5 16.5L8.5 11.5 13.5 16.5 17 13 20.5 16.5", co: disc(15.5, 9.25, 0.6, 0.35) },
  { name: "music.note", cat: "media", tags: ["musique", "note", "audio", "chanson"], p: "M9 17.75V4.5H15A4 4 0 0 1 19 8.5V17.75", f: circle(6.5, 17.75, 2.5) + circle(16.5, 17.75, 2.5) },
  { name: "waveform", cat: "media", tags: ["forme d'onde", "audio", "son", "podcast", "égaliseur"], p: "M4 9.5V14.5M8 6V18M12 3V21M16 8V16M20 9.5V14.5" },
  { name: "film", cat: "media", tags: ["film", "cinéma", "vidéo", "pellicule"], e: surface(3, 4, 21, 20), c: "M7 4V20M17 4.21V20M3 9.5H7M3 14.5H7M17 9.5H21M17 14.5H21" },

  // ——— Météo
  { name: "sun.max", cat: "meteo", tags: ["soleil", "mode clair", "luminosité", "jour"], e: circle(12, 12, 4), p: "M12 2V5M12 19V22M2 12H5M19 12H22M4.93 4.93L7.05 7.05M16.95 16.95L19.07 19.07M4.93 19.07L7.05 16.95M16.95 7.05L19.07 4.93", cut: false, fade: "p" },
  { name: "cloud", cat: "meteo", tags: ["nuage", "météo", "icloud", "synchronisation"], e: CLOUD },
  { name: "cloud.arrow.up", cat: "meteo", tags: ["téléverser", "sauvegarde cloud", "upload", "envoyer vers le cloud"], e: CLOUD, co: out("M12 16V10", "start") + out("M9 13L12 10L15 13") },
  { name: "cloud.arrow.down", cat: "meteo", tags: ["télécharger du cloud", "restaurer", "download", "synchroniser"], e: CLOUD, co: out("M12 9V15", "start") + out("M9 12L12 15L15 12") },
  { name: "cloud.rain", cat: "meteo", tags: ["pluie", "averse", "météo"], e: CLOUD_HIGH, po: [8, 12, 16].map((x) => out(`M${x} 18.75V21.5`, "both")).join(""), cut: false, fade: "p" },
  { name: "cloud.bolt", cat: "meteo", tags: ["orage", "éclair", "tempête", "météo"], e: CLOUD_HIGH, po: out("M13 15.93L11 19H14L12 22"), cut: false, fade: "p" },
  { name: "snowflake", cat: "meteo", tags: ["neige", "froid", "flocon", "hiver", "climatisation"], p: `M12 3V21M${polar(9, -30)}L${polar(9, 150)}M${polar(9, 30)}L${polar(9, 210)}${Array.from({ length: 6 }, (_, i) => `M${polar(8.07, i * 60 - 106.2)}L${polar(5.5, i * 60 - 90)}L${polar(8.07, i * 60 - 73.8)}`).join("")}` },
  { name: "wind", cat: "meteo", tags: ["vent", "air", "brise", "ventilation"], po: out("M3 8.5H14.5A2.75 2.75 0 0 0 17.25 5.75A2.75 2.75 0 0 0 14.5 3H12.5", "end") + out("M3 12.5H17.5A3 3 0 0 1 20.5 15.5A3 3 0 0 1 17.5 18.5H15.5", "end") + out("M3 16.5H9.5A2.5 2.5 0 0 1 12 19A2.5 2.5 0 0 1 9.5 21.5H7.5", "end") },
  { name: "thermometer", cat: "meteo", tags: ["température", "chaleur", "fièvre", "degrés"], e: "M9.5 14.5V5A2.5 2.5 0 0 1 14.5 5V14.5A4 4 0 1 1 9.5 14.5z", co: out("M12 17.04V8.5", "end") + disc(12, 17.62, 0.6, 0.5) },
  { name: "umbrella", cat: "meteo", tags: ["parapluie", "pluie", "protection", "assurance"], e: "M3 12A9 9 0 0 1 21 12z", po: out("M12 11.93V18.5A2.25 2.25 0 0 0 14.25 20.75A2.25 2.25 0 0 0 16.5 18.5V17.5", "end"), cut: false, fade: "p" },
  { name: "drop", cat: "meteo", tags: ["goutte", "eau", "pluie", "humidité", "encre"], p: "M12 3.75L17.02 10.53A6.25 6.25 0 1 1 6.98 10.53z", pf: "=" },
  { name: "flame", cat: "meteo", tags: ["feu", "tendance", "populaire", "chaud", "flamme"], p: "M5.5 14.5A11.05 11.05 0 0 1 8 7.5L10.25 10 13.25 3.25A14.68 14.68 0 0 1 18.5 14.5A6.5 6.5 0 0 1 12 21A6.5 6.5 0 0 1 5.5 14.5z", pf: "=" },

  // ——— Formes
  { name: "circle", cat: "formes", tags: ["cercle", "rond", "point", "statut"], p: CIRCLE, pf: "=" },
  { name: "square", cat: "formes", tags: ["carré", "case", "arrêt"], p: SQUARE, pf: "=" },
  { name: "triangle", cat: "formes", tags: ["triangle", "delta", "avertissement"], p: "M12 4.5L20.66 19.5H3.34z", pf: "=" },
  { name: "diamond", cat: "formes", tags: ["losange", "diamant", "joyau"], p: "M12 3L21 12 12 21 3 12z", pf: "=" },
  { name: "hexagon", cat: "formes", tags: ["hexagone", "polygone", "badge"], p: "M12 3L19.79 7.5V16.5L12 21 4.21 16.5V7.5z", pf: "=" },
  { name: "capsule", cat: "formes", tags: ["capsule", "pilule", "bouton", "gélule"], p: "M8 7H16A5 5 0 0 1 16 17H8A5 5 0 0 1 8 7z", pf: "=" },
  { name: "rectangle", cat: "formes", tags: ["rectangle", "cadre", "paysage"], p: surface(3, 5.5, 21, 18.5), pf: "=" },
  { name: "seal", cat: "formes", tags: ["sceau", "badge", "certifié", "macaron"], p: SEAL, pf: "=" },
  { name: "circle.lefthalf.filled", cat: "formes", tags: ["contraste", "thème", "moitié", "apparence", "clair sombre"], e: CIRCLE, f: "M12 3A9 9 0 0 0 12 21z", h: "M12 [3 1]A[9 -1] [9 -1] 0 0 1 12 [21 -1]z" },
  { name: "circle.grid.3x3", cat: "formes", tags: ["applications", "lanceur", "grille de points", "menu"], e: [5.5, 12, 18.5].flatMap((y) => [5.5, 12, 18.5].map((x) => circle(x, y, 1.75))).join("") },
  { name: "rectangle.3.group", cat: "formes", tags: ["tableau de bord", "disposition", "dashboard", "mise en page"], e: surface(3.5, 4, 10.5, 10.5) + surface(13.5, 4, 20.5, 20) + surface(3.5, 13.5, 10.5, 20) },
  { name: "rectangle.split.2x1", cat: "formes", tags: ["colonnes", "séparer", "vue divisée", "côte à côte"], e: RECTANGLE, c: "M12 5V19" },
  { name: "square.3.layers.3d", cat: "formes", tags: ["calques", "couches", "empiler", "niveaux"], e: "M4 8.5L12 4 20 8.5 12 13z", p: "M4 12.5L12 17 20 12.5M4 16.5L12 21 20 16.5", cut: false, fade: "p" },
  { name: "square.on.square", cat: "formes", tags: ["superposer", "dupliquer", "copie", "calque"], e: surface(8.5, 8.5, 20.5, 20.5), p: UNDER, pf: `${UNDER}H8.5z`, fade: "p" },

  // ——— Manette
  { name: "gamecontroller", cat: "manette", tags: ["manette", "jeu", "gamepad", "console"], e: "M4.75 6H15.5A4.5 4.5 0 0 1 19.9 9.56L21.75 18.25H18L15.25 14.25H8.75L6 18.25H2.25z", c: "M8.25 8.5V12M6.5 10.25H10", co: disc(16.75, 9.4, 0.1, 0.5) + disc(14.25, 11.1, 0.1, 0.5) },
  { name: "gamecontroller.grips", cat: "manette", tags: ["manette", "xbox", "poignées", "sticks décalés", "gamepad"], e: PAD, c: circle(8, 9.5, 1.75), co: disc(13, 11.75, 0.35, 0.5) + disc(14.5, 8.25, 0.1, 0.5) + disc(16.75, 10.1, 0.1, 0.5) },
  { name: "gamecontroller.touchpad", cat: "manette", tags: ["manette", "playstation", "ps5", "dualsense", "pavé tactile", "gamepad"], e: PAD, c: "M9.5 5V8.5H14.5V5", co: [[6.75, 9], [17.25, 9], [9.25, 11.9], [14.75, 11.9]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join("") },
  { name: "dpad", cat: "manette", tags: ["croix directionnelle", "d-pad", "directions", "navigation spatiale"], e: DPAD, co: arm(0, -1) + arm(0, 1) + arm(-1, 0) + arm(1, 0) },
  { name: "dpad.up", cat: "manette", tags: ["d-pad haut", "direction haut", "appuyé"], e: DPAD, f: "M9 3H15V[9 .5]H9z", h: arm(0, -1) },
  { name: "dpad.down", cat: "manette", tags: ["d-pad bas", "direction bas", "appuyé"], e: DPAD, f: "M9 [15 -.5]H15V21H9z", h: arm(0, 1) },
  { name: "dpad.left", cat: "manette", tags: ["d-pad gauche", "direction gauche", "appuyé"], e: DPAD, f: "M3 9H[9 .5]V15H3z", h: arm(-1, 0) },
  { name: "dpad.right", cat: "manette", tags: ["d-pad droite", "direction droite", "appuyé"], e: DPAD, f: "M[15 -.5] 9H21V15H[15 -.5]z", h: arm(1, 0) },
  { name: "a.circle", cat: "manette", tags: ["bouton a", "confirmer", "valider", "manette"], ...button("A") },
  { name: "b.circle", cat: "manette", tags: ["bouton b", "retour", "annuler", "manette"], ...button("B") },
  { name: "x.circle", cat: "manette", tags: ["bouton x", "action", "manette", "xbox"], ...button("X") },
  { name: "y.circle", cat: "manette", tags: ["bouton y", "action secondaire", "manette"], ...button("Y") },
  { name: "triangle.circle", cat: "manette", tags: ["bouton triangle", "playstation", "manette"], e: CIRCLE, c: "M12 7.5L16 14.5H8z" },
  { name: "square.circle", cat: "manette", tags: ["bouton carré", "playstation", "manette"], e: CIRCLE, c: "M8.5 8.5H15.5V15.5H8.5z" },
  { name: "circle.circle", cat: "manette", tags: ["bouton rond", "playstation", "manette"], e: CIRCLE, c: circle(12, 12, 3.75) },
  { name: "l.joystick", cat: "manette", tags: ["stick gauche", "joystick", "analogique", "manette"], ...button("L") },
  { name: "r.joystick", cat: "manette", tags: ["stick droit", "joystick", "analogique", "manette"], ...button("R") },
  { name: "l1.rectangle.roundedbottom", cat: "manette", tags: ["L1", "gâchette", "bouton d'épaule", "manette"], ...bumper("L1") },
  { name: "r1.rectangle.roundedbottom", cat: "manette", tags: ["R1", "gâchette", "bouton d'épaule", "manette"], ...bumper("R1") },
  { name: "l2.rectangle.roundedtop", cat: "manette", tags: ["L2", "gâchette", "bouton d'épaule", "manette"], ...trigger("L2") },
  { name: "r2.rectangle.roundedtop", cat: "manette", tags: ["R2", "gâchette", "bouton d'épaule", "manette"], ...trigger("R2") },
  { name: "lb.rectangle.roundedbottom", cat: "manette", tags: ["LB", "bumper", "xbox", "manette"], ...bumper("LB") },
  { name: "rb.rectangle.roundedbottom", cat: "manette", tags: ["RB", "bumper", "xbox", "manette"], ...bumper("RB") },
  { name: "lt.rectangle.roundedtop", cat: "manette", tags: ["LT", "gâchette", "xbox", "manette"], ...trigger("LT") },
  { name: "rt.rectangle.roundedtop", cat: "manette", tags: ["RT", "gâchette", "xbox", "manette"], ...trigger("RT") },
  { name: "zl.rectangle.roundedtop", cat: "manette", tags: ["ZL", "gâchette", "switch", "manette"], ...trigger("ZL") },
  { name: "zr.rectangle.roundedtop", cat: "manette", tags: ["ZR", "gâchette", "switch", "manette"], ...trigger("ZR") },
  { name: "line.3.horizontal.circle", cat: "manette", tags: ["bouton menu", "options", "start", "manette"], e: CIRCLE, c: "M7.5 8.75H16.5M7.5 12H16.5M7.5 15.25H16.5" },
  { name: "house.circle", cat: "manette", tags: ["bouton home", "accueil", "guide", "manette"], e: CIRCLE, c: "M8 16V11L12 7.5 16 11V16z" },
  { name: "trophy", cat: "manette", tags: ["trophée", "victoire", "récompense", "classement", "succès", "achievement"], e: "M7.5 3.5H16.5V9A4.5 4.5 0 0 1 7.5 9zM8.5 20.5V17H15.5V20.5z", p: "M7.57 5.5H4.25V7A3.25 3.25 0 0 0 7.5 10.25H7.75M16.43 5.5H19.75V7A3.25 3.25 0 0 1 16.5 10.25H16.25M12 13.43V17.07M6.5 20.5H17.5", cut: false },
  { name: "dice", cat: "manette", tags: ["dé", "hasard", "aléatoire", "jeu de société", "chance"], e: SQUARE, co: [[8, 8], [16, 8], [12, 12], [8, 16], [16, 16]].map(([x, y]) => disc(x, y, 0.35, 0.5)).join("") },
  { name: "gamecontroller.split", cat: "manette", tags: ["manette", "switch", "nintendo", "joy-con", "console portable", "écran"], e: surface(2.5, 6.5, 21.5, 17.5), c: "M8 6.5V17.5M16 6.5V17.5", co: [[5.25, 10], [5.25, 14], [18.65, 10], [18.65, 14]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join("") },

  // ——— Objets
  { name: "crown", cat: "objets", tags: ["couronne", "premium", "vip", "roi", "abonnement"], e: "M3.5 19V7.5L7.75 11 12 5 16.25 11 20.5 7.5V19z", c: "M3.5 15H20.5" },
  { name: "rocket", cat: "objets", tags: ["fusée", "lancer", "démarrage", "déploiement", "startup", "publier"], e: "M12 3.25A12.8 12.8 0 0 1 16.5 13V17H7.5V13A12.8 12.8 0 0 1 12 3.25zM7.5 12.25L3.75 16V20.25L7.5 17zM16.5 12.25L20.25 16V20.25L16.5 17z", c: circle(12, 10, 1.75), po: out("M12 16.93V21", "end"), cut: false },
  { name: "scope", cat: "objets", tags: ["cible", "objectif", "viser", "précision", "focus"], p: `${circle(12, 12, 8.5)}${circle(12, 12, 4)}M12 2V5M12 19V22M2 12H5M19 12H22` },
  { name: "wand.and.stars", cat: "objets", tags: ["baguette", "magie", "IA", "retouche automatique", "améliorer", "auto"], p: "M3.5 20.5L12.5 11.5", f: spark(16, 7, 4.25, 1.2) + spark(19, 14.5, 2.5, 0.75) + spark(6.5, 6, 2.5, 0.75) },
  { name: "cursorarrow", cat: "objets", tags: ["curseur", "pointeur", "souris", "cliquer", "sélectionner"], p: "M5 5L18.5 10.5 12.25 12.25 10.5 18.5z", pf: "=" },
  { name: "leaf", cat: "objets", tags: ["feuille", "écologie", "nature", "durable", "bio", "vert"], e: "M19.5 4.5V11A8.5 8.5 0 0 1 11 19.5H4.5V13A8.5 8.5 0 0 1 13 4.5z", c: "M4.5 19.5L14.5 9.5" },
  { name: "graduationcap", cat: "objets", tags: ["diplôme", "formation", "apprentissage", "école", "tutoriel", "cours"], e: "M3.75 9.5L12 5.25 20.25 9.5 12 13.75z", p: "M6.5 10.85V16A8.5 8.5 0 0 0 17.5 16V10.85", po: out("M20.25 9.43V16.5", "end"), cut: false, fade: "p" },
  { name: "book", cat: "objets", tags: ["livre", "documentation", "lecture", "guide", "manuel", "docs"], e: "M12 7.5V19.5H3.5V4.5H9A3 3 0 0 1 12 7.5zM12 7.5V19.5H20.5V4.5H15A3 3 0 0 0 12 7.5z", h: "M[12 -.5] 4V20H[12 .5]V4z" },
  { name: "ticket", cat: "objets", tags: ["billet", "ticket", "événement", "entrée", "coupon", "réservation"], e: "M3.5 6.5H17A3.5 3.5 0 0 1 20.5 10A2 2 0 0 0 20.5 14V17.5H3.5V14A2 2 0 0 0 3.5 10z", c: "M9.5 6.5V17.5" },
  { name: "fork.knife", cat: "objets", tags: ["restaurant", "repas", "manger", "cuisine", "couverts"], p: "M4 3.5V8.5A3 3 0 0 0 10 8.5V3.5M7 3.5V20.5M19.5 20.5V3.5A4.5 4.5 0 0 0 15 8V13.5H19.5" },
  { name: "mug", cat: "objets", tags: ["café", "tasse", "pause", "boisson", "thé"], e: "M15 4.5V16.5H8A4.5 4.5 0 0 1 3.5 12V4.5z", p: "M14.93 7H17.5A2.75 2.75 0 0 1 17.5 12.5H14.93M3.5 20H15", cut: false },
  { name: "cross.case", cat: "objets", tags: ["santé", "médical", "premiers secours", "trousse", "pharmacie", "urgence"], e: surface(3, 7.5, 21, 20), c: "M12 11V16.5M9.25 13.75H14.75", p: "M8.5 7.57V4.5H13.5A2 2 0 0 1 15.5 6.5V7.57", cut: false },
  { name: "pawprint", cat: "objets", tags: ["animal", "patte", "chien", "chat", "vétérinaire"], e: `M6.75 20.5V17.5A5.25 5.25 0 0 1 17.25 17.5V20.5z${circle(4.75, 10.75, 2)}${circle(19.25, 10.75, 2)}${circle(8.75, 5.25, 2)}${circle(15.25, 5.25, 2)}` },
  { name: "moon.stars", cat: "objets", tags: ["nuit", "sommeil", "mode nuit", "étoiles", "coucher"], p: "M17 15.5A7 7 0 0 1 8.5 7A7 7 0 1 0 17 15.5z", pf: "=", f: spark(17.5, 6.25, 3.25, 0.95) + spark(20, 12.25, 2, 0.6) },
  { name: "equal", cat: "objets", tags: ["égal", "identique", "équivalent", "mathématiques"], p: "M4.5 9H19.5M4.5 15H19.5" },

  // ——— Évocations de marques : jamais le logo, toujours l'idée (l'étiquette porte la marque pour la recherche)
  { name: "face.bubble", cat: "marques", tags: ["discord", "bot", "communauté", "chat vocal", "serveur", "assistant"], e: "M2.5 3.5H17A4.5 4.5 0 0 1 21.5 8V17.5H11.5L7 20.5V17.5H2.5z", co: disc(9, 10.5, 0.4, 0.5) + disc(15, 10.5, 0.4, 0.5) },
  { name: "cat.circle", cat: "marques", tags: ["github", "chat", "dépôt", "open source", "code source"], e: CIRCLE, c: "M8 9L10 10.5H14L16 9V13.25A4 4 0 0 1 8 13.25z", co: disc(10.5, 13.25, 0, 0.45) + disc(13.5, 13.25, 0, 0.45) },
  { name: "arrow.branch.diamond", cat: "marques", tags: ["git", "versionnage", "branche", "commit", "contrôle de version"], e: "M12 2.5L21.5 12 12 21.5 2.5 12z", c: "M10 8.5V15.5M14.5 11.75A2.5 2.5 0 0 1 12 14.25H10", co: disc(10, 8, 0.5, 0.5) + disc(10, 16, 0.5, 0.5) + disc(14.5, 11.25, 0.5, 0.5) },
  { name: "fox", cat: "marques", tags: ["gitlab", "firefox", "renard", "navigateur", "animal"], e: "M4 4.5L8.5 8H15.5L20 4.5 19 14 12 21 5 14z", c: "M10.5 16L12 17.5 13.5 16", co: disc(9, 12.25, 0.1, 0.5) + disc(15, 12.25, 0.1, 0.5) },
  { name: "bird", cat: "marques", tags: ["twitter", "oiseau", "tweet", "gazouillis", "animal"], e: "M3.5 19.5A9 9 0 0 1 10.5 10.73V8A3.5 3.5 0 0 1 17.29 6.8L20.25 8.5 17.5 10V12.5A7 7 0 0 1 10.5 19.5z", c: "M8 16A5.5 5.5 0 0 0 13.5 10.5", co: disc(14, 7.75, 0, 0.5) },
  { name: "butterfly", cat: "marques", tags: ["bluesky", "papillon", "réseau social", "animal"], e: "M12 12H8.5A5 5 0 0 1 3.5 7V4.5H6.5A5.5 5.5 0 0 1 12 10zM12 12H15.5A5 5 0 0 0 20.5 7V4.5H17.5A5.5 5.5 0 0 0 12 10zM12 12V14.5A5 5 0 0 1 7 19.5H5V17A5 5 0 0 1 10 12zM12 12V14.5A5 5 0 0 0 17 19.5H19V17A5 5 0 0 0 14 12z", p: "M12 8V20M10.5 3L12 8 13.5 3", keep: true },
  { name: "penguin", cat: "marques", tags: ["linux", "manchot", "pingouin", "animal", "système"], e: "M6.5 9A5.5 5.5 0 0 1 17.5 9V13L19.5 17V20.5H4.5V17L6.5 13z", c: "M8.5 20.5V17A3.5 3.5 0 0 1 15.5 17V20.5", h: "M8.5 21V17A3.5 3.5 0 0 1 15.5 17V21z", co: `${disc(10, 7.25, 0, 0.45)}${disc(14, 7.25, 0, 0.45)}M10.25 9.25H13.75L12 11.5z` },
  { name: "robot", cat: "marques", tags: ["android", "bot", "IA", "automate", "assistant"], e: surface(4.5, 8.5, 19.5, 20.5), c: "M9.5 17H14.5", co: block(9, 13, 0.1, 0.5) + block(15, 13, 0.1, 0.5), p: `${circle(12, 4.25, 1.75)}M12 6V8.57M2 13V16M22 13V16`, cut: false },
  { name: "apple", cat: "marques", tags: ["apple", "pomme", "fruit", "santé", "nutrition"], e: "M12 7.75A4.6 4.6 0 0 0 5 11.5A12 12 0 0 0 9.5 20.5L12 19.75 14.5 20.5A12 12 0 0 0 19 11.5A4.6 4.6 0 0 0 12 7.75z", f: "M12.25 6V5.5A3.5 3.5 0 0 1 15.75 2H16.5V2.5A3.5 3.5 0 0 1 13 6z" },
  { name: "briefcase", cat: "marques", tags: ["linkedin", "mallette", "travail", "emploi", "professionnel", "portfolio"], e: surface(3, 7.5, 21, 19.5), c: "M3 11.5H21", co: out("M12 11.5V14.75", "end"), p: "M8.5 7.57V4.5H13.5A2 2 0 0 1 15.5 6.5V7.57", cut: false },
  { name: "cube.stack", cat: "marques", tags: ["docker", "conteneurs", "pile", "empiler", "infrastructure"], e: "M9 9.5V4.5H13A2 2 0 0 1 15 6.5V9.5H18V14.5H21V19.5H3V14.5H6V9.5z", c: "M12 9.5V14.5M9 14.5V19.5M15 14.5V19.5", co: out("M5.93 9.5H18.07") + out("M2.93 14.5H21.07") },
  { name: "phone.bubble.left", cat: "marques", tags: ["whatsapp", "appel", "messagerie", "téléphone", "contact"], e: "M3.5 20.5V12A8.5 8.5 0 1 1 12 20.5z", co: "M7.6 7.1H10.5L11.4 9.45 10.2 10.3A7.4 7.4 0 0 0 13.7 13.8L14.55 12.6 16.9 13.5V16.4A9.3 9.3 0 0 1 7.6 7.1z" },
  { name: "dot.radiowaves.upright", cat: "marques", tags: ["rss", "flux", "abonnement", "podcast", "fil"], p: "M5.5 5.5A13 13 0 0 1 18.5 18.5M5.5 11.5A7 7 0 0 1 12.5 18.5", f: circle(7.25, 16.75, 1.75) },
  { name: "pen.nib", cat: "marques", tags: ["figma", "plume", "stylo", "design vectoriel", "tracé", "dessin"], e: "M8 3.5H16L18.5 11 12 20.5 5.5 11z", c: `${circle(12, 10.5, 1.75)}M12 12.25V20.5` },
  { name: "music.note.circle", cat: "marques", tags: ["spotify", "musique", "lecture", "playlist", "audio"], e: CIRCLE, c: "M10.5 15V7.75H13.5A2.5 2.5 0 0 1 16 10.25V15", co: disc(9.1, 15, 1.4, 0) + disc(14.6, 15, 1.4, 0) },
  // ——— Vêtements & accessoires
  { name: "figure.stand", cat: "vetements", tags: ["corps", "silhouette", "debout", "personnage", "morphologie"], p: `${circle(12, 4.75, 2.25)}M12 9.5V15M6.5 13L12 9.5 17.5 13M8.75 21L12 15 15.25 21` },
  { name: "hair", cat: "vetements", tags: ["cheveux", "coiffure", "mèche", "coupe", "personnage"], e: "M4.5 19.5V11A7.5 7.5 0 0 1 19.5 11V19.5H16.5V12A3 3 0 0 0 13.5 9L7.5 12V19.5z", p: "M7.5 13.5A4.5 4.5 0 0 0 16.5 13.5", cut: false },
  { name: "helmet", cat: "vetements", tags: ["casque", "chapeau", "couvre-chef", "tête", "tenue"], e: "M4.5 17V14.5A7.5 7.5 0 0 1 19.5 14.5V17z", co: out("M12 7V12", "end"), p: "M2.5 17H21.5", cut: false },
  { name: "tshirt", cat: "vetements", tags: ["t-shirt", "haut", "maillot", "vêtement", "tenue"], e: "M9 4L3.5 6.5V11.5H6.5V20.5H17.5V11.5H20.5V6.5L15 4A3 3 0 0 1 9 4z" },
  { name: "jacket", cat: "vetements", tags: ["veste", "pull", "manteau", "torse", "par-dessus", "tenue"], e: "M8.5 3.5L3.5 6V20.5H20.5V6L15.5 3.5 12 8z", c: "M12 8V20.5M7 12.5V20.5M17 12.5V20.5" },
  { name: "gloves", cat: "vetements", tags: ["gants", "manchettes", "mains", "bras", "tenue"], p: "M9.5 20.5V15.5L5 11.5 7 9.25 9.5 11.25V5.5H12.5V3.5H15.5V5.5H17A2 2 0 0 1 19 7.5V20.5zM12.5 5.5V10M15.5 5.5V10M9.5 16.5H19", pf: "M8.75 9.7V4.75H11.5V10.5H13V2.75H15.5V10.5H17V4.75H17.5A2.25 2.25 0 0 1 19.75 7V15.75H8.65L3.95 11.55 6.9 8.2zM8.75 17.25H19.75V21.25H8.75z" },
  { name: "pants", cat: "vetements", tags: ["pantalon", "pantacourt", "jambes", "bas", "tenue"], e: "M6.5 3.5H17.5L19.5 20.5H14.5L12.75 10.5H11.25L9.5 20.5H4.5z", c: "M6.09 7H17.91" },
  { name: "shoe", cat: "vetements", tags: ["chaussures", "basket", "pieds", "tenue"], e: "M3.5 6.5H8.5L11.5 10.5H16A4.5 4.5 0 0 1 20.5 15V18H3.5z", c: "M3.5 15H20.5", co: out("M9.1 7.3L7.3 8.65") + out("M10.9 9.7L9.1 11.05") },
  { name: "underwear", cat: "vetements", tags: ["sous-vêtements", "slip", "culotte", "caleçon", "tenue"], e: "M3.5 5.5H20.5V9A9 9 0 0 0 14 18H10A9 9 0 0 0 3.5 9z", c: "M3.5 9H20.5" },
  { name: "eyeglasses", cat: "vetements", tags: ["lunettes", "vue", "accessoire", "yeux"], e: circle(6.75, 12.25, 3.75) + circle(17.25, 12.25, 3.75), p: "M10.12 10.75H13.88M3.22 10.97L2.25 7.75M20.78 10.97L21.75 7.75", cut: false },
  { name: "earring", cat: "vetements", tags: ["boucle d'oreille", "oreille", "créole", "bijou", "accessoire"], p: circle(12, 14.5, 5.5), po: out("M7.5 7.5V5.5A2.25 2.25 0 0 1 9.75 3.25A2.25 2.25 0 0 1 12 5.5V9", "start") },
  { name: "necklace", cat: "vetements", tags: ["collier", "cou", "foulard", "pendentif", "bijou", "accessoire"], e: "M12 15L14.25 17.75 12 20.75 9.75 17.75z", p: "M4.5 3.5A13 13 0 0 0 12 15.07A13 13 0 0 0 19.5 3.5", cut: false },
  { name: "bracelet", cat: "vetements", tags: ["bracelet", "poignet", "montre", "bijou", "accessoire"], e: Array.from({ length: 8 }, (_, i) => polar(7.75, i * 45).split(" ").map(Number)).map(([x, y]) => circle(x, y, 1.6)).join("") },
  { name: "anklet", cat: "vetements", tags: ["chevillère", "cheville", "bracelet de cheville", "bijou", "accessoire"], p: "M11.25 3V13.5L5.5 16.5V20.5H18.25V3", f: "M11.25 9H18.25V11.5H11.25z" },
  { name: "ring", cat: "vetements", tags: ["bague", "doigts", "alliance", "bijou", "accessoire"], e: "M9.5 3H14.5L16.75 6 12 9.5 7.25 6z", p: circle(12, 15, 5.5), cut: false },
  { name: "vest", cat: "vetements", tags: ["gilet", "gilet pare-balles", "protection", "torse", "accessoire"], e: "M6.5 3.5H9.5L12 7.5 14.5 3.5H17.5V7.5L19.5 10V20.5H4.5V10L6.5 7.5z", c: "M12 7.5V20.5M4.5 14.5H19.5" },
  { name: "parachute", cat: "vetements", tags: ["parachute", "saut", "chute", "accessoire"], e: "M3.38 12.5A8.75 8.75 0 1 1 20.62 12.5A3.75 3.75 0 0 0 16.31 12.5A3.75 3.75 0 0 0 12 12.5A3.75 3.75 0 0 0 7.69 12.5A3.75 3.75 0 0 0 3.38 12.5zM10 17.5H14V21H10z", p: "M3.38 12.5L10.07 17.57M20.62 12.5L13.93 17.57M12 12.43V17.57", cut: false },
  { name: "hat", cat: "vetements", tags: ["chapeau", "feutre", "borsalino", "couvre-chef", "tenue"], e: `${surface(7.5, 6.5, 16.5, 15)}M2.5 15H21.5V17.75H2.5z`, c: "M7.5 12H16.5" },
  { name: "cap", cat: "vetements", tags: ["casquette", "visière", "couvre-chef", "tenue"], e: "M3.5 17V14A7 7 0 0 1 17.5 14H21.5V17z" },
  { name: "beanie", cat: "vetements", tags: ["bonnet", "pompon", "hiver", "couvre-chef", "tenue"], e: "M5 15.5V12A7 7 0 0 1 19 12V15.5zM4 15.5H20V20H4z", c: "M4 15.5H20M8 15.5V20M12 15.5V20M16 15.5V20", f: circle(12, 3.75, 1.75) },
  { name: "helmet.motorcycle", cat: "vetements", tags: ["casque moto", "casque intégral", "visière", "motard", "tenue"], e: "M3.5 19.5V12A8.5 8.5 0 0 1 20.5 12V15.5L17.5 19.5z", c: "M20.12 9.5H10V11.5A2.5 2.5 0 0 0 12.5 14H20.5M12.5 16.75H16.25" },
  { name: "helmet.motocross", cat: "vetements", tags: ["casque motocross", "cross", "enduro", "mentonnière", "tenue"], e: "M3 19.5V12A7.5 7.5 0 0 1 10.5 4.5H15.5V9.5H10.5V14H16L20.5 17V19.5zM15.5 4.5H21L19 7.5H15.5z", c: "M13 16.75H16.5" },
  { name: "vest.armor", cat: "vetements", tags: ["gilet pare-balles", "kevlar", "porte-plaques", "protection", "accessoire"], e: "M6.5 3.5H9.5V7H14.5V3.5H17.5V7.5L19.5 9.5V20.5H4.5V9.5L6.5 7.5z", c: "M4.5 12H19.5M8 15H16M8 17.75H16" },
  { name: "boot", cat: "vetements", tags: ["botte", "bottine", "rangers", "chaussures", "tenue"], e: "M5 3.5H12V12.5H14.5A4.5 4.5 0 0 1 19 17V20.5H5z", c: "M5 17H19M5 6.5H12" },
  { name: "shoe.heel", cat: "vetements", tags: ["talon", "escarpin", "talons hauts", "chaussures", "tenue"], e: "M3.5 18.5A4.5 4.5 0 0 1 8 14A18 18 0 0 0 17 6.5H20.5V18.5H18V10.5L9.5 18.5z" },
  { name: "shorts", cat: "vetements", tags: ["short", "bermuda", "bas", "jambes", "tenue"], e: "M5 6.5H19L20.5 17.5H14.25L12.75 12.5H11.25L9.75 17.5H3.5z", c: "M4.59 9.5H19.41" },
  { name: "skirt", cat: "vetements", tags: ["jupe", "plissée", "bas", "tenue"], e: "M7.5 4.5H16.5L20.5 19.5H3.5z", c: "M6.7 7.5H17.3M10 7.5L8.75 19.5M14 7.5L15.25 19.5" },
  { name: "hoodie", cat: "vetements", tags: ["sweat à capuche", "hoodie", "capuche", "pull", "tenue"], e: "M8 6A4.5 4.5 0 0 1 16 6L20.5 8.5V20.5H3.5V8.5z", c: "M7 12.5V20.5M17 12.5V20.5", co: out("M8 6A4.5 4.5 0 0 0 16 6") + out("M10.5 8.18V12.5", "end") + out("M13.5 8.18V12.5", "end") },
  { name: "shirt", cat: "vetements", tags: ["chemise", "col", "boutons", "haut", "tenue"], e: "M8.5 3.5H15.5L20.5 6V20.5H3.5V6z", c: "M8.5 3.5L10 8 12 5.5 14 8 15.5 3.5M7 12.5V20.5M17 12.5V20.5", co: [10.5, 14, 17.5].map((y) => disc(12, y, 0, 0.5)).join("") },
  { name: "sunglasses", cat: "vetements", tags: ["lunettes de soleil", "solaires", "lunettes", "accessoire"], f: "M3.5 8.5H10.5V12A3.5 3.5 0 0 1 3.5 12zM13.5 8.5H20.5V12A3.5 3.5 0 0 1 13.5 12z", p: "M2.5 8.5H21.5" },
  { name: "goggles", cat: "vetements", tags: ["masque", "masque de motocross", "lunettes de ski", "protection", "accessoire"], e: "M3.5 16V11.5A3.5 3.5 0 0 1 7 8H17A3.5 3.5 0 0 1 20.5 11.5V16H15L13.5 14.5H10.5L9 16z", p: "M3.57 12H1.75M20.43 12H22.25", cut: false },
  { name: "mask", cat: "vetements", tags: ["masque", "cagoule", "visage", "braquage", "tenue"], e: "M4.5 10.5A7.5 7.5 0 0 1 19.5 10.5V14.5L16.5 20.5H7.5L4.5 14.5z", c: "M8 8.75H16V12.25H8zM10 16.25H14" },
  { name: "backpack", cat: "vetements", tags: ["sac à dos", "sac", "bagage", "randonnée", "accessoire"], e: surface(5, 6.5, 19, 21), c: "M5 11.5H19M8.5 14.5H15.5V18H8.5z", p: "M9.5 6.57V3.5H12.5A2 2 0 0 1 14.5 5.5V6.6", cut: false },
  { name: "beard", cat: "vetements", tags: ["barbe", "moustache", "pilosité", "visage", "personnage"], e: "M5 10.5V13.5A7 7 0 0 0 19 13.5V10.5L15 13.5H9z", c: "M10.5 16.75H13.5", p: "M5 10.57V10.5A7 7 0 0 1 19 10.5V10.57", po: disc(9.5, 9.5, 0, 0.5) + disc(14.5, 9.5, 0, 0.5), cut: false },
  { name: "tattoo", cat: "vetements", tags: ["tatouage", "tattoo", "encre", "cœur", "personnage"], e: "M5.17 10A4 4 0 0 1 12 7.17A4 4 0 0 1 18.83 10H21L19.5 12 21 14H16.49L12 18.49 7.51 14H3L4.5 12 3 10z", co: out("M3 10H21") + out("M3 14H21") },
  { name: "dress", cat: "vetements", tags: ["robe", "jupe", "soirée", "tenue"], e: "M8 3.5H10L12 6 14 3.5H16L15 9 20 20.5H4L9 9z", c: "M9 9H15" },

  // ——— Armes : silhouettes de profil, canon à droite, sans accessoire ; les marques restent dans les étiquettes
  { name: "pistol", cat: "armes", tags: ["pistolet", "arme de poing", "glock", "arme"], e: "M4 7H20V10.5H11L10 18H6L7 10.5H4z", p: "M10.6 13.5H14.5V10.43", cut: false },
  { name: "pistol.m1911", cat: "armes", tags: ["m1911", "colt 1911", "pistolet", "arme de poing", "arme"], e: "M4 7H20.5V10H11L10 18H6.5L7.5 10H4z", p: "M10.65 13H14.5V9.93M4.05 7.05L2.5 5.5", cut: false },
  { name: "pistol.magnum", cat: "armes", tags: ["desert eagle", "magnum", "pistolet", "arme de poing", "arme"], e: "M3.5 6H19L21 8V11H11.5L10.5 19H6.5L7.5 11H3.5z", p: "M11.12 14H15V10.93", cut: false },
  { name: "revolver", cat: "armes", tags: ["revolver", "colt anaconda", "barillet", "arme de poing", "arme"], e: "M13.5 7.5H21.5V10.5H13.5zM8.5 6H13.5V12.5H8.5zM8.5 8H5L3 18.5H6.5L8.5 12.5z", p: "M8.5 9.25H13.5M5.07 8.07L3.5 5.75M7.58 15.25H12.5V12.43", cut: false },
  { name: "rifle.ak47", cat: "armes", tags: ["ak47", "kalachnikov", "fusil d'assaut", "arme"], e: "M2.5 9.5L8 8.5H15V11.5H8L2.5 14zM11 11.5A12 12 0 0 0 13.25 17.75L16 16.25A9 9 0 0 1 14.5 11.5z", p: "M14.93 9.5H22", po: SIGHT + GRIP, cut: false },
  { name: "rifle.m4a1", cat: "armes", tags: ["m4a1", "m4", "carabine", "fusil d'assaut", "arme"], e: "M2.5 8.5H5.5V13.5H2.5zM8 8.5H15V11.5H8zM11.5 11.5H14.5L15 17H12z", p: "M5.43 10H8.07M14.93 9.5H22", po: SIGHT + GRIP, cut: false },
  { name: "rifle.m16", cat: "armes", tags: ["m16", "fusil d'assaut", "poignée de transport", "arme"], e: "M2.5 10L8 9.5H15V12.5H8L2.5 14.5zM11.5 12.5H14.5L15 17H12z", p: "M9 9.57V6.75H14V9.57M14.93 10.5H22", po: out("M19.5 10.5V7.75", "end") + out("M8.75 12.43L8 16", "end"), cut: false },
  { name: "rifle.kar98k", cat: "armes", tags: ["kar98k", "mauser", "fusil à verrou", "arme"], e: "M2.5 10L8 9H18V12H9L2.5 15z", p: "M17.93 10H22M12.5 11.93L13.25 13.5", f: circle(13.75, 14.75, 1.4), cut: false },
  { name: "rifle.sniper", cat: "armes", tags: ["sniper", "remington 700", "r700", "fusil de précision", "arme"], e: "M2.5 12L7.5 11H15.5V14H11.5L10.5 17.5H7.5L7 14.5 2.5 16.5zM7.5 5H14.5V7.75H7.5z", p: "M15.43 12.5H22M11 7.68V11.07", cut: false },
  { name: "shotgun", cat: "armes", tags: ["fusil à pompe", "pompe", "shotgun", "arme"], e: "M2.5 10.5L8 9H13V12H8.5L2.5 14.75zM15 9.5H20V12.5H15z", p: "M12.93 9.5H22", po: out("M10 11.93V14.75", "end"), cut: false },
  { name: "smg", cat: "armes", tags: ["pistolet-mitrailleur", "smg", "uzi", "mp5", "arme"], e: "M6 8H17V11.5H6zM11.5 11.5H14.5L15 17.5H12z", p: "M16.93 9.75H21.5M6.07 9.5H2.5V13", po: out("M8.5 11.43L7.75 15.5", "end"), cut: false },
  { name: "smg.drum", cat: "armes", tags: ["thompson", "tommy gun", "chargeur camembert", "pistolet-mitrailleur", "arme"], e: `M2.5 9.5L8 8H16V11H8L2.5 14z${circle(12.5, 14, 3)}`, p: "M15.93 9.5H22", po: out("M19 9.5V13", "end") + out("M8.25 10.93L7.5 14.75", "end"), cut: false },
  { name: "launcher.rpg", cat: "armes", tags: ["rpg", "lance-roquettes", "bazooka", "roquette", "arme"], e: "M2.5 8L5.5 9.5H14.5V12.5H5.5L2.5 14zM14.5 11L17 7.5H18.5L21.5 11 18.5 14.5H17z", po: out("M8.5 12.43L8 16.25", "end") + out("M12 12.43L11.5 16.25", "end"), cut: false },
  { name: "knife", cat: "armes", tags: ["couteau", "lame", "poignard", "corps à corps", "arme"], e: "M10 9.5H17.5A4.5 4.5 0 0 1 22 14H10zM2.5 10H10V13.5H2.5z", p: "M10 7.5V16.5", cut: false },
  { name: "bat", cat: "armes", tags: ["batte", "baseball", "corps à corps", "arme"], e: "M16.5 4A3.5 3.5 0 0 1 20 7.5L8.25 17.5 6.5 15.75z", p: "M7.4 16.6L5 19M3.25 17.25L6.75 20.75", cut: false },
  { name: "grenade", cat: "armes", tags: ["grenade", "explosif", "lancer", "arme"], e: `${circle(11.5, 14.5, 6)}M9.5 5H13.5V8.84A6 6 0 0 0 9.5 8.84z`, c: "M5.5 14.5H17.5", p: circle(7.25, 5.75, 2.25), po: out("M13.43 5H16.5L19.5 9.5", "end"), cut: false },
  { name: "ammo", cat: "armes", tags: ["munitions", "balles", "cartouches", "chargeur", "arme"], e: BULLETS.map((x) => `M${x} 19.5V9.5A7 7 0 0 1 ${x + 1.75} 5A7 7 0 0 1 ${x + 3.5} 9.5V19.5z`).join(""), c: BULLETS.map((x) => `M${x} 9.5H${x + 3.5}M${x} 16.5H${x + 3.5}`).join("") },
  { name: "crosshair", cat: "armes", tags: ["viseur", "réticule", "cible", "visée", "arme"], p: `${circle(12, 12, 7)}M12 2.5V7.5M12 16.5V21.5M2.5 12H7.5M16.5 12H21.5`, po: disc(12, 12, 0.25, 0.5) },

  // ——— Survie
  { name: "skull", cat: "survie", tags: ["crâne", "mort", "danger", "poison", "game over"], e: "M4.5 11A7.5 7.5 0 0 1 19.5 11V16H16.5V20.5H7.5V16H4.5z", c: "M10.5 17.5V20.5M13.5 17.5V20.5", co: disc(9, 11.25, 1.1, 0.5) + disc(15, 11.25, 1.1, 0.5) },
  { name: "sword", cat: "survie", tags: ["épée", "lame", "corps à corps", "combat", "arme"], e: "M20.5 3.5V6.5L10.5 16.5 7.5 13.5 17.5 3.5z", p: "M6 12L12 18M9 15L5.5 18.5", f: circle(4.75, 19.25, 1.4), cut: false },
  { name: "axe", cat: "survie", tags: ["hache", "bois", "couper", "outil", "arme"], e: "M16.5 5H12.5L8 2.75A12 12 0 0 0 8 13.25L12.5 11H16.5z", po: out("M14.5 10.93V21.5", "end"), cut: false },
  { name: "pickaxe", cat: "survie", tags: ["pioche", "miner", "minerai", "creuser", "outil"], e: "M3 10.5V9A11 11 0 0 1 21 9V10.5A15 15 0 0 0 3 10.5z", po: out("M12 7.43V21", "end"), cut: false },
  { name: "tent", cat: "survie", tags: ["tente", "camp", "abri", "refuge", "bivouac"], e: "M12 5L3.5 20.5H20.5z", c: "M9 20.5L12 13 15 20.5", h: "M12 13L15.2 21H8.8z", p: "M12 5L10.77 2.75M12 5L13.23 2.75", cut: false },
  { name: "campfire", cat: "survie", tags: ["feu de camp", "bûches", "chaleur", "cuisson", "camp"], e: "M7.32 11.35A7.96 7.96 0 0 1 9.12 6.31L10.74 8.11 12.9 3.25A10.57 10.57 0 0 1 16.68 11.35A4.68 4.68 0 0 1 12 16.03A4.68 4.68 0 0 1 7.32 11.35z", p: "M4.5 21L19.5 18M19.5 21L4.5 18", cut: false },
  { name: "flashlight", cat: "survie", tags: ["lampe torche", "lampe", "lumière", "éclairage", "nuit"], e: `M3.5 7H6.5L10 9.5V14.5L6.5 17H3.5z${surface(10, 9.5, 20.5, 14.5)}`, c: "M13.5 12H16.5" },
  { name: "pill", cat: "survie", tags: ["pilule", "gélule", "médicament", "soin", "santé"], e: "M5.6 18.4A3.54 3.54 0 0 1 5.6 13.4L13.4 5.6A3.54 3.54 0 0 1 18.4 10.6L10.6 18.4A3.54 3.54 0 0 1 5.6 18.4z", c: "M9.5 9.5L14.5 14.5" },
  { name: "syringe", cat: "survie", tags: ["seringue", "piqûre", "adrénaline", "soin", "santé"], e: "M13.5 6.5L17.5 10.5 9.5 18.5H5.5V14.5z", c: "M11 9L13.25 11.25M8.25 11.75L10.5 14", p: "M5.55 18.45L2.75 21.25M15.45 8.55L19.5 4.5M17.5 2.5L21.5 6.5", cut: false },
  { name: "bandage", cat: "survie", tags: ["pansement", "bandage", "blessure", "soin", "santé"], e: "M13.08 5.32A3 3 0 0 1 17.32 5.32L20.8 8.8 8.8 20.8 3.2 15.2z", c: "M11.5 6.9L17.1 12.5M6.9 11.5L12.5 17.1", co: disc(10.75, 10.75, 0.1, 0.5) + disc(13.25, 13.25, 0.1, 0.5) },
  { name: "bottle", cat: "survie", tags: ["bouteille", "eau", "soif", "boisson", "gourde"], e: "M10 3.5H14V7L16.5 10V20.5H7.5V10L10 7z", c: "M7.5 12.5H16.5M7.5 16.5H16.5" },
  { name: "can", cat: "survie", tags: ["conserve", "boîte", "nourriture", "faim", "ration"], e: "M5 6.5A9.67 9.67 0 0 1 19 6.5V17.5A9.67 9.67 0 0 1 5 17.5z", c: "M5 6.5A9.67 9.67 0 0 0 19 6.5M5 12A9.67 9.67 0 0 0 19 12M10.5 6.5H13.5" },
  { name: "jerrycan", cat: "survie", tags: ["jerrican", "essence", "carburant", "bidon", "véhicule"], e: "M5 6.5H14L18 10.5V20.5H5z", c: "M8.5 11.5L14.5 17.5M14.5 11.5L8.5 17.5", p: "M7.5 6.57V3.5H12V6.57M15.95 8.55L18.5 6 20.25 7.75", cut: false },
  { name: "binoculars", cat: "survie", tags: ["jumelles", "observer", "repérer", "explorer", "vue"], e: `${circle(7, 15.5, 4)}${circle(17, 15.5, 4)}M9.5 12.38V5.5H5L3.2 14.25M20.8 14.25L19 5.5H14.5V12.38`, p: "M9.43 9H14.57", cut: false },

  // ——— Véhicules et interface, ajoutés en fin de liste pour garder les codepoints
  { name: "bicycle", cat: "cartes", tags: ["vélo", "bicyclette", "cyclisme", "trajet", "transport"], p: `${circle(5.25, 15.5, 3.5)}${circle(18.75, 15.5, 3.5)}M5.25 15.5H11.75L16 7.75H9.25L11.75 15.5M18.75 15.5L15.5 5.5H18.25M9.25 7.75L8.5 5.5M6.5 5.5H10.5` },
  { name: "motorcycle", cat: "cartes", tags: ["moto", "motocyclette", "deux-roues", "trajet", "transport"], e: "M5.5 9.25H11.5L13 7.75H16.2L12 14.75H9.75L7.5 11.25z", p: `${circle(5.25, 15.25, 3.5)}${circle(18.75, 15.25, 3.5)}M5.25 15.25L7.54 11.18M18.75 15.25L15.6 5.75H18.35`, cut: false },
  { name: "sailboat", cat: "cartes", tags: ["bateau", "voilier", "mer", "navigation", "transport"], e: "M3 16.5H21L18.5 20.5H5.5zM12 5.5V14H5zM12 7A7 7 0 0 1 19 14H12z", po: out("M12 16.57V2.75", "end"), cut: false },
  { name: "helicopter", cat: "cartes", tags: ["hélicoptère", "hélico", "vol", "secours", "transport"], e: surface(9.75, 8.25, 20.75, 15.75, 4.5), c: "M16.25 8.25V12.75H20.75", p: "M6 4.75H20M13 4.75V8.32M10 19H20.5M12.5 15.68V19M18 15.68V19", po: out("M9.82 10.75H3.5V7.5", "end"), cut: false },
  { name: "truck.box", cat: "cartes", tags: ["camion", "livraison", "fourgon", "transport", "logistique"], e: `${surface(2.5, 5, 14.5, 15)}${surface(14.5, 8.5, 21, 15, 3.5)}`, c: "M14.5 8.5V15M14.5 12H21", p: circle(7, 17, 2) + circle(17, 17, 2), cut: false },
  { name: "square.and.pencil", cat: "actions", tags: ["rédiger", "modifier", "nouveau message", "éditer", "composer"], p: "M11 4.5H4V20H19.5V13M17.25 3.5L20.25 6.5 12 14.75 8.5 15.25 9 11.75z" },
  { name: "checklist", cat: "texte", tags: ["liste de tâches", "à faire", "todo", "cocher", "tâches"], rtl: true, p: "M10.5 6H21M10.5 12H21", po: [6, 12, 18].map((y) => out(`M3.5 ${y}L5 ${y + 1.5}L7.5 ${y - 1}`, "start")).join("") + out("M10.5 18H18", "end") },
  { name: "clock.arrow.circlepath", cat: "temps", tags: ["historique", "récents", "restaurer", "versions", "annuler"], po: out("M4.22 11.2V12A7.78 7.78 0 1 0 6.5 6.5", "start") + out("M6.5 2.25V6.5H10.5") + out("M12 8.25V12.5L15 14.4", "start") },
  { name: "paintpalette", cat: "reglages", tags: ["palette", "couleurs", "thème", "peinture", "design"], e: "M12 3.5A8.5 8.5 0 0 0 12 20.5H13.5V17A3 3 0 0 1 16.5 14H20.26A8.5 8.5 0 0 0 12 3.5z", co: [[7.67, 14.5], [7.67, 9.5], [12, 7], [16.33, 9.5]].map(([x, y]) => disc(x, y, 0.35, 0.5)).join("") },
  // ——— Marque de la maison : seul logo du jeu, forme fixe et pleine (LICENSE-BRANDS)
  { name: "m.shard", cat: "marques", tags: ["miralabs", "miralabs.tech", "mira", "logo", "lettre m", "éclat"], f: "M4 15.5V6h4.5A4.5 4.5 0 0 1 12 7.67a4.5 4.5 0 0 1 8 2.83v5h-2v-5a2.5 2.5 0 0 0-5 0v5h-2v-5a2.5 2.5 0 0 0-2.5-2.5H6v6.22zM4 16.8l2-1.28v2.3l-2 1.28z" },
  // ——— Gaps found in the apps that use the set
  { name: "phone.down", cat: "communication", tags: ["raccrocher", "fin d'appel", "refuser", "téléphone"], p: "M2.5 12.25A11.53 11.53 0 0 1 21.5 12.25V16.75L16.25 15.25V12.35A7.7 7.7 0 0 0 7.75 12.35V15.25L2.5 16.75z", pf: "=" },
  { name: "phone.arrow.down.left", cat: "communication", tags: ["appel entrant", "appel reçu", "téléphone"], e: PHONE, po: out("M20.5 3.5L15 9") + out("M15 4.5V9H19.5"), cut: false },
  { name: "phone.arrow.up.right", cat: "communication", tags: ["appel sortant", "appel émis", "téléphone"], e: PHONE, po: out("M15 9L20.5 3.5") + out("M16 3.5H20.5V8"), cut: false },
  { name: "video.slash", cat: "communication", tags: ["caméra coupée", "sans vidéo", "visio"], e: VIDEO, p: SLASH, keep: true },
  { name: "cloud.sun", cat: "meteo", tags: ["éclaircies", "partiellement nuageux", "nuage et soleil", "météo"], e: CLOUD_LOW, p: "M12.48 7.59A3 3 0 1 1 17.38 10.86M15.25 3.7V1.75M20.3 8.75H22.25M18.82 5.18L20.2 3.8M11.68 5.18L10.3 3.8", cut: false, fade: "p" },
  { name: "cloud.moon", cat: "meteo", tags: ["nuit nuageuse", "nuage et lune", "météo"], e: CLOUD_LOW, p: "M13.39 7.43A4 4 0 0 1 16.16 2.77A4 4 0 0 0 21.13 7.74A4 4 0 0 1 17.3 10.6", cut: false, fade: "p" },
  { name: "cloud.fog", cat: "meteo", tags: ["brouillard", "brume", "météo"], e: CLOUD_HIGH, p: "M4.5 18.75H19.5", po: out("M7.5 21.75H16.5", "end"), cut: false, fade: "p" },
  { name: "cloud.snow", cat: "meteo", tags: ["neige", "flocons", "hiver", "météo"], e: CLOUD_HIGH, po: [[7.5, 18.75], [12, 18.75], [16.5, 18.75], [9.75, 21.75], [14.25, 21.75]].map(([x, y]) => disc(x, y, 0.1, 0.5)).join(""), cut: false, fade: "p" },
  { name: "doc.badge.plus", cat: "fichiers", tags: ["nouveau fichier", "ajouter un document", "créer"], e: DOC, c: `${FOLD}M12 10.75V17.75M8.5 14.25H15.5` },
  { name: "arrow.up.doc", cat: "fichiers", tags: ["envoyer un fichier", "importer un document", "téléverser", "upload"], e: DOC, c: FOLD, co: out("M12 17.5V10.5", "start") + out("M9 13.5L12 10.5L15 13.5") },
  { name: "folder.badge.minus", cat: "fichiers", tags: ["retirer un dossier", "supprimer un dossier"], e: FOLDER, c: "M8.75 13.75H15.25" },
  { name: "person.badge.minus", cat: "personnes", tags: ["retirer un contact", "exclure", "supprimer un utilisateur"], e: PERSON_LEFT, p: "M16.5 13H22", cut: false },
  { name: "plusminus", cat: "dev", tags: ["modifications", "différences", "diff", "plus ou moins"], p: "M12 4V14.5M6.75 9.25H17.25M6.75 19H17.25" },
  { name: "rectangle.split.3x1", cat: "formes", tags: ["tableau", "kanban", "trois colonnes", "vue divisée"], e: RECTANGLE, c: "M9 5V19M15 5V19" },
  { name: "rectangle.split.1x2", cat: "formes", tags: ["deux rangées", "séparer", "haut et bas", "vue divisée"], e: RECTANGLE, c: "M3 12H21" },
  { name: "chevron.down.chevron.up", cat: "navigation", tags: ["tout replier", "refermer", "réduire"], p: "M7.5 5L12 9.5 16.5 5M7.5 19L12 14.5 16.5 19" },
  { name: "piggybank", cat: "commerce", tags: ["tirelire", "épargne", "économies", "livret"], e: "M10 6.5H14.5L18 4.25V8.25L20 10.75H21.5V15H19.6L17.5 17.25V20H14V18.5H10V20H6.5V17.4A6 6 0 0 1 10 6.5z", c: "M9.5 9.5H12.5", co: disc(16.5, 11.75, 0.2, 0.5), p: "M4.5 10A2 2 0 0 1 2.5 8", cut: false },
  { name: "powerplug", cat: "appareils", tags: ["prise", "brancher", "connexion", "secteur", "alimentation"], e: "M6.5 7.5H17.5V11A5.5 5.5 0 0 1 6.5 11z", po: out("M9 3V7.57", "start") + out("M15 3V7.57", "start") + out("M12 16.43V21", "end"), cut: false },
  { name: "progress.indicator", cat: "statut", tags: ["chargement", "en cours", "patienter", "spinner", "loader"], po: out("M12 3A9 9 0 0 0 3 12A9 9 0 0 0 12 21A9 9 0 0 0 21 12V11.5", "end") },
  { name: "circle.dashed", cat: "formes", tags: ["vide", "inconnu", "emplacement", "pointillés"], p: Array.from({ length: 8 }, (_, i) => `M${polar(9, i * 45 - 14)}A9 9 0 0 1 ${polar(9, i * 45 + 14)}`).join("") },
];

export const SYMBOLS: readonly SymbolSource[] = DRAWINGS.map((s) => ({ ...s, sq: true }));
export const ICONS: readonly SymbolSource[] = SYMBOLS;
export const byName: SymbolIndex = Object.fromEntries(SYMBOLS.map((s) => [s.name, s] as const)) as SymbolIndex;
