// Public type contracts, types only. SymbolName, SymbolCollection and SymbolWeight are generated into ./names.ts.

import type { SymbolCollection, SymbolName, SymbolWeight } from "./names.js";

export type { SymbolCollection, SymbolName, SymbolWeight } from "./names.js";

export type SymbolShape = "outline" | "fill";
export type SymbolTone = "mono" | "hier";
export type SymbolSize = "sm" | "md" | "lg" | (string & {});

export interface SymbolData {
  name: SymbolName;
  tags: string[];
  rtl?: boolean;
  p?: string;
  e?: string;
  c?: string;
  f?: string;
  h?: string;
  pf?: string;
  cut?: boolean;
  keep?: boolean;
  fade?: "e" | "p";
  /** Layer `p`, given as the outline of its strokes: painted filled wherever `p` is stroked. */
  po?: string;
  /** Layer `c`, given as the outline of its strokes. */
  co?: string;
  /** Square drawing: butt caps and mitre joins (limit 4) on every stroke. */
  sq?: boolean;
}

export interface SymbolSource extends SymbolData {
  cat: SymbolCollection;
}

export interface SymbolOptions {
  weight?: SymbolWeight | number;
  shape?: SymbolShape;
  tone?: SymbolTone;
  size?: SymbolSize;
  label?: string;
  mirror?: boolean;
  className?: string;
  id?: string;
  pretty?: boolean;
}

export interface SymbolCut {
  kind: "fill" | "stroke";
  /** SVG path; a number written `[a k]` is a + k × stroke width of the weight. */
  d: string;
  w?: [number, number];
  /** Stroke ends of a square drawing, whose joins are mitred (limit 4); absent, ends and joins are round. */
  cap?: "butt" | "square";
}

export interface SymbolOp {
  layer: "e" | "c" | "f" | "p" | "back";
  kind: "fill" | "stroke";
  /** SVG path; a number written `[a k]` is a + k × stroke width of the weight. */
  d: string;
  w?: [number, number];
  cut?: SymbolCut[];
  /** Stroke ends of a square drawing, whose joins are mitred (limit 4); absent, ends and joins are round. */
  cap?: "butt" | "square";
}

export interface SvgNode {
  tag: string;
  attrs: Record<string, string | number>;
  children: SvgNode[];
}

export interface WeightDef {
  id: SymbolWeight;
  label: string;
  sw: number;
  font: number;
}

export interface CategoryDef {
  id: SymbolCollection;
  label: string;
  glyph: SymbolName;
}

export type SymbolIndex = { readonly [K in SymbolName]: SymbolSource } & { readonly [k: string]: SymbolSource | undefined };
