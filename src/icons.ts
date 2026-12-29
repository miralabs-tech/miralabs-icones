/** The set as the page uses it: families, search, the drawings shared by the whole page, and the code to copy. */
import type { SymbolShape, SymbolTone, SymbolWeight } from "@miralabs-tech/icones";
import { CATEGORIES, SYMBOLS, WEIGHTS as DRAWN } from "@miralabs-tech/icones/data";
import { identifier, symbolTree, treeToString } from "@miralabs-tech/icones/render";

export type Icon = (typeof SYMBOLS)[number];

export interface Look {
  readonly weight: SymbolWeight;
  readonly shape: SymbolShape;
  readonly tone: SymbolTone;
}

export interface Family {
  readonly id: string;
  readonly label: string;
  readonly glyph: string;
  readonly icons: readonly Icon[];
}

export const ICONS: readonly Icon[] = SYMBOLS;
export const WEIGHTS = DRAWN;
export const FAMILIES: readonly Family[] = CATEGORIES.map((c) => ({ ...c, icons: SYMBOLS.filter((s) => s.cat === c.id) }));

const named = new Map<string, Icon>(SYMBOLS.map((s) => [s.name, s]));
export const iconOf = (name: string): Icon | undefined => named.get(name);

export const describe = ({ weight, shape, tone }: Look): string =>
  [WEIGHTS.find((w) => w.id === weight)?.label, shape === "fill" ? "pleine" : "contour", ...(tone === "hier" ? ["deux tons"] : [])].join(", ");

const LINKING = new Set(["a", "au", "aux", "d", "de", "des", "du", "en", "et", "l", "la", "le", "les", "un", "une", "vers"]);

/** Accents, capitals, camelCase and dots say nothing here: arrowUp, arrow.up and "Arrow up" are the same words. */
const words = (text: string): string[] =>
  text
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const singular = (word: string): string => (word.length > 3 ? word.replace(/[sx]$/, "") : word);

const known = new Map<Icon, readonly string[]>(
  FAMILIES.flatMap((f) => f.icons.map((s) => [s, words([s.name, f.label, ...s.tags].join(" "))] as const)),
);

/** Every word asked for has to start one of the icon's words; failing that, to be somewhere in one. */
export function search(icons: readonly Icon[], query: string): readonly Icon[] {
  const all = words(query);
  const telling = all.filter((w) => !LINKING.has(w));
  const asked = (telling.length ? telling : all).map(singular);
  if (!asked.length) return icons;
  const having = (test: (word: string, part: string) => boolean) => icons.filter((s) => asked.every((part) => known.get(s)?.some((w) => test(w, part))));
  const starting = having((w, part) => w.startsWith(part));
  return starting.length ? starting : having((w, part) => w.includes(part));
}

/** One <symbol> per icon, in the look of the moment: the m, the index and the sheet all point at these. */
export const sheet = (look: Look): string =>
  ICONS.map((s) => {
    const { attrs, children } = symbolTree(s, { ...look, id: `m-${s.name}` });
    const { xmlns: _xmlns, "aria-hidden": _hidden, viewBox = "0 0 24 24", ...ink } = attrs;
    return treeToString({ tag: "symbol", attrs: { id: `i-${s.name}`, viewBox }, children: [{ tag: "g", attrs: ink, children }] });
  }).join("");

export const TARGETS = [
  { id: "svg", label: "SVG", text: "Le dessin seul, à coller dans une page ou dans un logiciel de dessin." },
  { id: "react", label: "React", text: "Un composant d’une trentaine de lignes. Vue, Svelte et Angular ont le leur." },
  { id: "html", label: "HTML", text: "La balise mira-symbol, sans aucun framework." },
  { id: "c", label: "C", text: "Un seul en-tête C99, pour tout langage qui sait appeler du C." },
] as const;
export type Target = (typeof TARGETS)[number]["id"];

export const svgOf = (icon: Icon, look: Look): string => {
  const tree = symbolTree(icon, { ...look, id: "m" });
  return treeToString({ ...tree, attrs: { ...tree.attrs, width: 24, height: 24 } }, true);
};

export function codeFor(target: Target, icon: Icon, look: Look): string {
  const id = identifier(icon.name);
  const { weight, shape, tone } = look;
  const props = [weight === "regular" ? "" : ` weight="${weight}"`, shape === "fill" ? ' shape="fill"' : "", tone === "hier" ? ' tone="hier"' : ""].join("");
  switch (target) {
    case "svg":
      return svgOf(icon, look);
    case "react":
      return `import { Symbol } from "@miralabs-tech/icones/adapters/react/Symbol.tsx";
import { ${id} } from "@miralabs-tech/icones";

<Symbol symbol={${id}}${props} size="md" />`;
    case "html":
      return `<script type="module">
  import { MiraSymbol } from "@miralabs-tech/icones/mira-symbol";
  import { ${id} } from "@miralabs-tech/icones";
  MiraSymbol.register(${id});
</script>

<mira-symbol name="${icon.name}"${props} size="md"></mira-symbol>`;
    case "c":
      return `int id = mira_symbol_find("${icon.name}");
unsigned char mask[24 * 24];
mira_symbol_raster(id, MIRA_${weight.toUpperCase()}, MIRA_${shape.toUpperCase()}, 24, mask, 24);`;
  }
}

