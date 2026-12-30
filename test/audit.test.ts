import { describe, expect, it } from "bun:test";
import { ACCEPTED, audit } from "../scripts/audit.js";
import { circle, SYMBOLS } from "../src/data.js";

const shown = (symbol: (typeof SYMBOLS)[number]) => audit(symbol).map((d) => `${d.kind} at ${d.at} (${d.size})`);

describe("the three laws of the drawings", () => {
  for (const symbol of SYMBOLS.filter((s) => !ACCEPTED[s.name])) {
    it(symbol.name, () => expect(shown(symbol)).toEqual([]));
  }
  for (const name of Object.keys(ACCEPTED)) {
    it(`${name} is accepted and still needs it`, () => expect(shown(SYMBOLS.find((s) => s.name === name)!)).not.toEqual([]));
  }
  it("sees each kind of defect", () => {
    const kinds = (p: string) => audit({ name: "plus", cat: "formes", tags: [], p }).map((d) => d.kind);
    expect(kinds("M4 12h16M12 4v8")).toEqual([]);
    expect(kinds("M4 12h16M12 4v6")).toEqual([]);
    expect(kinds("M4 12h16M12 4v10")).toEqual([]);
    expect(kinds("M4 12h16M12 4v8.5")).toEqual(["sticks out"]);
    expect(kinds("M4 12h16M12 4v7")).toEqual(["falls short"]);
    expect(kinds("M4 12h16M12 4v6.25")).toEqual(["nearly touches"]);
    expect(kinds("M12 12V6h4v5.4h-2.4")).toEqual(["nearly touches", "nearly touches"]);
    expect(kinds("M8 8h2v2h-2z")).toContain("clogs");
    expect(kinds("M8 8h8v2.64h-8z")).toEqual(["clogs"]);
    expect(kinds("M8 8h8v2.68h-8z")).toEqual([]);
    expect(kinds(`${circle(18, 15, 3.75)}M12 15l4-6.5M18 15 15.25 6`)).toEqual(["clogs"]);
    expect(kinds("M1 12h16")).toEqual(["margin"]);
  });
});
