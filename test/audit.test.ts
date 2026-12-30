import { describe, expect, it } from "bun:test";
import { ACCEPTED, accepted, audit } from "../scripts/audit.js";
import { circle, out, shard, SYMBOLS, WORDS } from "../src/data.js";
import { SYMBOLS as ROUND } from "../src/data.round.js";

const shown = (symbol: (typeof SYMBOLS)[number]) => audit(symbol).filter((d) => !accepted(d)).map((d) => `${d.kind} at ${d.at} (${d.size})`);

describe("the laws of the drawings", () => {
  for (const symbol of SYMBOLS) {
    it(symbol.name, () => expect(shown(symbol)).toEqual([]));
  }
  for (const symbol of ROUND) it(`${symbol.name} (round)`, () => expect(shown(symbol)).toEqual([]));
  it("every accepted defect is still there", () => expect([...new Set(SYMBOLS.flatMap(audit).filter(accepted).map((d) => `${d.symbol} ${d.kind}`))]).toEqual(Object.keys(ACCEPTED)), 30_000);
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
  it("sees them in the outlined strokes of a square drawing", () => {
    const kinds = (po: string, p?: string) => audit({ name: "plus", cat: "formes", tags: [], sq: true, po, ...(p && { p }) }).map((d) => d.kind);
    expect(kinds(out("M4 12H20") + out("M12 4V12"))).toEqual([]);
    expect(kinds(out("M12 4V12.5", "start"), "M4 12H20")).toEqual(["sticks out"]);
    expect(kinds(out("M12 4V11", "start"), "M4 12H20")).toEqual(["falls short"]);
    expect(kinds(out("M12 4V10.25", "end"), "M4 12H20")).toEqual(["nearly touches"]);
    expect(kinds(out("M1 12H16", "end"))).toEqual(["margin"]);
    expect(kinds(out("M8 8H16V10.6H8V8"))).toEqual(["clogs"]);
    expect(kinds(shard(12, 12), "M8 8H16V16H8z")).toEqual([]);
    expect(kinds(shard(10.5, 10.5), "M8.5 8.5H12.5V12.5H8.5z")).toEqual(["clogs"]);
  });
  it("sees a bar cut along the slope of an upright", () => {
    const kinds = (po: string) => audit({ name: "plus", cat: "formes", tags: [], sq: true, po }).map((d) => `${d.kind} ${d.size}`);
    expect(kinds(out("M4 12H20", "both") + out("M12 4V8", "start"))).toEqual([]);
    expect(kinds("M[4 -.781] [12 .5]L20 [12 .5]L20 [12 -.5]L[4 .781] [12 -.5]z")).toEqual(["wrong cut 1.56"]);
    expect(kinds("M[12 -.5] [4 .5]L[12 -.5] 20L[12 .5] 20L[12 .5] [4 -.5]z")).toEqual(["wrong cut 1"]);
  });
  it("sees letters that share a centre line and not the edge of their ink", () => {
    const kinds = (letters: string[], e?: string) => {
      const co = letters.join("");
      WORDS.set(co, letters);
      const found = audit({ name: "plus", cat: "formes", tags: [], sq: true, co, ...(e && { e }) }).map((d) => `${d.kind} ${d.at}`);
      WORDS.delete(co);
      return found;
    };
    const E = out("M10 9H7V15H10"), bar = (x: number, y0: string, y1: string) => out(`M${x} ${y0}V${y1}`);
    expect(kinds([E, bar(17, "[9 -.5]", "[15 .5]")])).toEqual([]);
    expect(kinds([E, bar(17, "9", "[15 .5]")])).toEqual(["uneven letters head", "uneven letters height"]);
    expect(kinds([E, bar(17, "[9 -.5]", "15")])).toEqual(["uneven letters foot", "uneven letters height"]);
    expect(kinds([E, bar(14, "[9 -.5]", "[15 .5]")])).toEqual(["off centre x"]);
    expect(kinds([E, bar(17, "[9 -.5]", "[15 .5]")], "M3 4H21V21H3z")).toEqual(["off centre y"]);
  });
  it("sees the white that a mitred corner takes in Bold", () => {
    const kinds = (sq: boolean) => audit({ name: "plus", cat: "formes", tags: [], sq, p: "M6.2 4L8 8.4L9.8 4V11.6H6.2z" }).map((d) => d.kind);
    expect(kinds(false)).toEqual([]);
    expect(kinds(true)).toEqual(["clogs"]);
  });
});
