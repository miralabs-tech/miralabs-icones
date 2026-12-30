import { describe, expect, it } from "bun:test";
import { existsSync } from "node:fs";
import * as data from "../src/data.js";
import { SYMBOLS as ROUND } from "../src/data.round.js";
import * as render from "../src/render.js";
import { generate, generateNativeHeader, codepoint } from "../scripts/build-core.js";
import { miralabsMFont } from "../scripts/miralabs-m.js";

const pkg = JSON.parse(await Bun.file("package.json").text());
const opts = { version: pkg.version, name: pkg.name };
const files = generate(data, ROUND, render, opts);
const byPath = new Map(files.map((f) => [f.path, f.content]));

describe("generate() — déterminisme et forme", () => {
  it("deux appels donnent des fichiers identiques", () => {
    const again = generate(data, ROUND, render, opts);
    expect(again).toEqual(files);
  });

  it("935 fichiers", () => {
    expect(files.length).toBe(935);
  });

  it("chaque fichier généré == le fichier commité sous dist/, octet pour octet", async () => {
    for (const f of files) {
      const committed = await Bun.file(`dist/${f.path}`).text();
      expect(f.content).toBe(committed);
    }
  });

  it("generateNativeHeader() == native/mira_symbols_data.h, octet pour octet", async () => {
    const header = generateNativeHeader(data, render, { version: pkg.version });
    const committed = await Bun.file("native/mira_symbols_data.h").text();
    expect(header).toBe(committed);
  });
});

describe("sprites", () => {
  const shapes = ["outline", "fill"];
  it("12 sprites <graisse>-<forme>.svg", () => {
    const sprites = files.filter((f) => f.path.startsWith("sprite/"));
    expect(sprites.length).toBe(data.WEIGHTS.length * shapes.length);
  });

  for (const w of data.WEIGHTS) {
    for (const shape of shapes) {
      it(`sprite/${w.id}-${shape}.svg contient un <symbol> par symbole`, () => {
        const content = byPath.get(`sprite/${w.id}-${shape}.svg`)!;
        expect(content).toBeDefined();
        const ids = [...content.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
        expect(ids).toEqual(data.SYMBOLS.map((s) => s.name));
      });
    }
  }
});

describe("codepoints.json", () => {
  it("contigus depuis U+E000 dans l'ordre de SYMBOLS", () => {
    const cp = JSON.parse(byPath.get("font/codepoints.json")!);
    data.SYMBOLS.forEach((s, i) => expect(cp[s.name]).toBe(codepoint(i)));
    expect(codepoint(0)).toBe("U+E000");
  });
});

describe("mira-symbols.css", () => {
  it("une règle ::before par symbole", () => {
    const css = byPath.get("font/mira-symbols.css")!;
    for (const s of data.SYMBOLS) {
      expect(css).toContain(`.mira-symbol-${s.name.replace(/\./g, "-")}::before`);
    }
    const rules = [...css.matchAll(/::before/g)];
    expect(rules.length).toBe(data.SYMBOLS.length);
  });
});

describe("miralabs-m", () => {
  const font = miralabsMFont(data);
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const table = (tag: string): number => {
    for (let i = 0; i < view.getUint16(4); i++) {
      const record = 12 + 16 * i;
      if (String.fromCharCode(...font.subarray(record, record + 4)) === tag) return view.getUint32(record + 8);
    }
    throw new Error(`table ${tag} absente`);
  };

  const onCurveBox = (): number[] => {
    let p = table("glyf");
    const contours = view.getInt16(p);
    const count = view.getUint16(p + 10 + 2 * (contours - 1)) + 1;
    p += 10 + 2 * contours;
    p += 2 + view.getUint16(p);
    const flags: number[] = [];
    while (flags.length < count) {
      const flag = font[p++]!;
      flags.push(flag);
      if (flag & 8) for (let n = font[p++]!; n > 0; n--) flags.push(flag);
    }
    const axis = (short: number, same: number): number[] => {
      let at = 0;
      const all = flags.map((flag) => {
        if (flag & short) at += flag & same ? font[p++]! : -font[p++]!;
        else if (!(flag & same)) {
          at += view.getInt16(p);
          p += 2;
        }
        return at;
      });
      return all.filter((_, i) => flags[i]! & 1);
    };
    const x = axis(2, 16), y = axis(4, 32);
    return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
  };

  it("deux générations identiques, égales à dist/font/miralabs-m.ttf, octet pour octet", async () => {
    expect(miralabsMFont(data)).toEqual(font);
    const committed = new Uint8Array(await Bun.file("dist/font/miralabs-m.ttf").arrayBuffer());
    expect(Buffer.from(committed).equals(font)).toBe(true);
  });

  it("le glyphe tient sur les métriques de Mira Sans", () => {
    const hhea = table("hhea"), hmtx = table("hmtx");
    expect(onCurveBox()).toEqual([76, -202, 972, 532]);
    expect(view.getInt16(hhea + 4)).toBe(960);
    expect(view.getInt16(hhea + 6)).toBe(-240);
    expect(view.getUint16(hmtx + 4)).toBe(1048);
  });

  it("la CSS porte le point de code de m.shard", () => {
    const code = JSON.parse(byPath.get("font/codepoints.json")!)["m.shard"].slice(2);
    const css = byPath.get("font/miralabs-m.css")!;
    expect(css).not.toContain("unicode-range");
    expect(css).toContain(`content: "\\${code}" / "m";`);
  });

  it("les exports miralabs-m pointent sur des fichiers présents", () => {
    for (const key of ["./miralabs-m.css", "./miralabs-m.ttf"]) expect(existsSync(pkg.exports[key])).toBe(true);
  });
});

describe.each(["esm", "round"])("%s/*.js", (dir) => {
  it("export default sans clé cat, nom correspondant au fichier", () => {
    for (const s of data.SYMBOLS) {
      const content = byPath.get(`${dir}/${s.name}.js`)!;
      expect(content).toBeDefined();
      expect(content.startsWith("export default {")).toBe(true);
      expect(content.trim().endsWith("};")).toBe(true);
      const obj = JSON.parse(content.slice("export default ".length, content.lastIndexOf(";")));
      expect(obj.name).toBe(s.name);
      expect(obj.cat).toBeUndefined();
    }
  });

  it("index.js : une ligne de ré-export par symbole", () => {
    const content = byPath.get(`${dir}/index.js`)!;
    const lines = content.trim().split("\n");
    expect(lines.length).toBe(data.SYMBOLS.length);
    data.SYMBOLS.forEach((s, i) => {
      expect(lines[i]).toBe(`export { default as ${render.identifier(s.name)} } from "./${s.name}.js";`);
    });
  });
});
