import { describe, expect, test } from "bun:test";
import { codeFor, FAMILIES, ICONS, iconOf, type Look, search, sheet, svgOf, WEIGHTS } from "../src/icons";
import { wall } from "../src/wall";

const plain: Look = { weight: "regular", shape: "outline", tone: "mono" };
const names = (query: string) => search(ICONS, query).map((s) => s.name);

describe("the wall", () => {
  test("gives one place to each icon, whatever their number", () => {
    for (let count = 100; count < 900; count += 7) expect(wall(count)).toHaveLength(count);
    expect(wall(ICONS.length)).toHaveLength(ICONS.length);
  });

  test("keeps every icon apart from its neighbours and inside the m", () => {
    const cells = wall(ICONS.length);
    for (const [i, a] of cells.entries()) {
      expect(a.x > 0 && a.x < 8 && a.y > 0 && a.y < 6.55).toBe(true);
      for (const b of cells.slice(i + 1)) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThan(0.17);
    }
  });
});

describe("the search", () => {
  test("reads a name in every spelling", () => {
    for (const query of ["square.and.arrow.up", "squareAndArrowUp", "Square and arrow up", "  SQUARE-AND-ARROW-UP "]) expect(names(query)).toContain("square.and.arrow.up");
  });

  test("ignores accents, capitals, plurals and linking words", () => {
    expect(names("CORBEILLES")).toContain("trash");
    expect(names("fleche")).toEqual(names("flèches"));
    expect(names("flèche vers le haut")).toEqual(names("flèche haut"));
  });

  test("looks inside words only when no word starts that way", () => {
    expect(names("rash")).toContain("trash");
    expect(names("or")).not.toContain("alarm");
  });

  test("finds every icon by its own name, everything without a question, nothing for nonsense", () => {
    for (const s of ICONS) expect(names(s.name)).toContain(s.name);
    expect(names("  ")).toHaveLength(ICONS.length);
    expect(names("zzzz")).toEqual([]);
  });
});

test("every icon stands in one collection", () => {
  expect(FAMILIES.flatMap((f) => f.icons)).toHaveLength(ICONS.length);
  for (const f of FAMILIES) expect(iconOf(f.glyph)).toBeDefined();
});

test("the sheet draws every icon once, in every look, with ids used once", () => {
  for (const { id: weight } of WEIGHTS)
    for (const shape of ["outline", "fill"] as const)
      for (const tone of ["mono", "hier"] as const) {
        const ids = [...sheet({ weight, shape, tone }).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.filter((id) => id?.startsWith("i-"))).toHaveLength(ICONS.length);
      }
});

test("the code carries the look, and leaves out what is the default", () => {
  const trash = iconOf("trash");
  if (!trash) throw new Error("trash is gone");
  expect(codeFor("react", trash, plain)).toContain("<Symbol symbol={trash} size=");
  expect(codeFor("react", trash, { weight: "bold", shape: "fill", tone: "hier" })).toContain('symbol={trash} weight="bold" shape="fill" tone="hier"');
  expect(codeFor("html", trash, plain)).toContain('<mira-symbol name="trash" size="md">');
  expect(codeFor("c", trash, { ...plain, weight: "semibold", shape: "fill" })).toContain("MIRA_SEMIBOLD, MIRA_FILL");
  expect(svgOf(trash, plain)).toContain('width="24" height="24"');
});
