// @miralabs-tech/icones — représentation intermédiaire (IR) de rendu.
// Un symbole × une forme → une liste d'opérations de peinture, sans rien de propre au SVG.
// C'est LE contrat que tout moteur de rendu implémente (web : render.js ; natif : native/mira_symbols.h) :
//
//   op = { layer, kind: "fill" | "stroke", d, w?: [k, c], cut?: [ { kind, d, w?, cap? } ], cap? }
//   · d          chemin SVG sur la grille 24 × 24, remplissage nonzero ; un nombre écrit [a k] vaut a + k·sw
//   · cap        absent : extrémités et jointures RONDES ; "butt" | "square" : ces extrémités, jointures à onglet (limite 4)
//   · w = [k, c] largeur de trait = k·sw + c, sw étant la largeur de la graisse (WEIGHT_STROKE) ; ≤ 0 → ne rien dessiner
//   · cut        formes SOUSTRAITES de cette opération seule : couverture(op) = couverture(d) × Π (1 − couverture(cut_i))
//   · résultat   union des opérations dans l'ordre (a ∪ b = a + b − a·b), une seule couleur (currentColor)
//   · layer      "e" enveloppe · "c" découpes · "f" toujours pleine · "p" glyphe primaire · "back" fond du glyphe Plein
//                — ne sert qu'au rendu Hiérarchique du web ; un moteur mono l'ignore.
//
// Les couches d'un symbole (voir data.js) : p, e, c, f, h, pf, po, co, cut, keep, fade, sq.

import type { SymbolCut, SymbolData, SymbolOp, SymbolShape, SymbolWeight } from "./types.js";

export const WEIGHT_STROKE: Record<SymbolWeight, number> = { thin: 1, light: 1.25, regular: 1.5, medium: 1.75, semibold: 2, bold: 2.4 };
export const SHAPES: readonly SymbolShape[] = ["outline", "fill"];

/** hier : ajoute le trait primaire par-dessus la découpe (rendu Hiérarchique, web seulement). */
export function symbolOps(sym: SymbolData, shape: SymbolShape = "outline", { hier = false }: { hier?: boolean } = {}): SymbolOp[] {
  const ops: SymbolOp[] = [];
  const ends = sym.sq ? { cap: "butt" as const } : {};
  // A stroke that cuts runs half its width past its ends: a butt end would leave a hairline of the edge it lands on.
  const past = sym.sq ? { cap: "square" as const } : {};
  const stroke = (layer: SymbolOp["layer"], d: string, w: [number, number] = [1, 0]) => ops.push({ layer, kind: "stroke", d, w, ...ends });
  const fill = (layer: SymbolOp["layer"], d: string, cut?: SymbolCut[]) => ops.push(cut && cut.length ? { layer, kind: "fill", d, cut } : { layer, kind: "fill", d });
  const hole: SymbolCut[] = sym.h ? [{ kind: "fill", d: sym.h }] : [];
  const back = sym.pf && sym.pf !== "=" ? sym.pf : null;
  if (shape !== "fill" || (!sym.e && !sym.pf)) {
    // Contour : tout au trait, sauf f (toujours pleine, trouée par h)
    if (sym.e) stroke("e", sym.e);
    if (sym.c) stroke("c", sym.c);
    if (sym.co) fill("c", sym.co);
    if (sym.f) fill("f", sym.f, hole);
    if (sym.p) stroke("p", sym.p);
    if (sym.po) fill("p", sym.po);
  } else if (sym.e) {
    // Plein avec enveloppe : e devient pleine, p et c s'y découpent (sauf cut:false), h la troue
    const cut = sym.cut !== false && !back;
    const parts = [...hole];
    if (sym.p && cut) parts.push({ kind: "stroke", d: sym.p, w: sym.keep ? [1, 1.4] : [1, 0], ...past });
    if (sym.po && cut) parts.push({ kind: "fill", d: sym.po });
    if (sym.po && cut && sym.keep) parts.push({ kind: "stroke", d: sym.po, w: [0, 1.4], ...past });
    if (sym.c) parts.push({ kind: "stroke", d: sym.c, w: [1, 0], ...past });
    if (sym.co) parts.push({ kind: "fill", d: sym.co });
    if (back) fill("back", back, [{ kind: "fill", d: sym.e }, { kind: "stroke", d: sym.e, w: [1, 1], ...past }]);
    fill("e", sym.e, parts);
    if (sym.f) fill("f", sym.f, hole);
    const over = !back && (!cut || sym.keep || hier);
    if (sym.p && over) stroke("p", sym.p);
    if (sym.po && over) fill("p", sym.po);
  } else {
    // Plein sans enveloppe : le glyphe lui-même est plein ; au-delà de Régulier il grossit d'un trait de sw − 1.5
    const d = (sym.pf === "=" ? sym.p : sym.pf)!;
    fill("p", d);
    stroke("p", d, [1, -1.5]);
    if (sym.f) fill("f", sym.f, hole);
  }
  return ops;
}
