/** Draws the pictures of the READMEs, in docs/, with the m, the font and the colours of the site: bun scripts/preview.ts [address of the site] */
import { join } from "node:path";
import { exportDocument } from "@standarx/graph/export";
import { chromium } from "playwright";
import { byName, WEIGHTS } from "../src/data.js";
import { symbolToString } from "../src/render.js";
import type { SymbolOptions } from "../src/types.js";

const site = process.argv[2] ?? "https://miralabs-tech.github.io/miralabs-icones/";
const docs = join(import.meta.dir, "../docs");
const WIDTH = 1200;

const ROWS: readonly (readonly [string, SymbolOptions])[] = [
  ["outline", {}],
  ["fill", { shape: "fill" }],
  ["hier", { tone: "hier" }],
];

const variants = `
  <style>
    .picture { display: grid; grid-template-columns: 150px repeat(6, 1fr); gap: 44px 0; align-items: center; padding: 64px 72px 56px; }
    .picture svg { display: block; margin: auto; }
    .picture span { color: var(--sui-color-muted); font-size: 24px; }
    .picture b { color: var(--sui-color-fg); font-size: 24px; text-align: center; }
  </style>
  <div class="picture">
    ${ROWS.map(([label, look]) => `<span>${label}</span>${WEIGHTS.map((w) => symbolToString(byName.camera, { ...look, weight: w.id, size: "104px", id: `${label}-${w.id}` })).join("")}`).join("")}
    <span></span>${WEIGHTS.map((w) => `<b style="font-weight:${w.font}">${w.id}</b>`).join("")}
  </div>`;

const TEXT = {
  en: { data: "layers, drawn by hand", ir: "paint operations", web: "web engine", c: "C99 engine", json: "for another engine", page: "in the page", mask: "8-bit mask", any: "any path renderer" },
  fr: { data: "couches, dessinées à la main", ir: "opérations de dessin", web: "moteur web", c: "moteur C99", json: "pour un autre moteur", page: "dans la page", mask: "masque 8 bits", any: "tout moteur de tracés" },
};

/** The line under a label is the type of the node, and the colours are given by type. */
async function engines(t: (typeof TEXT)["en"]): Promise<string> {
  const nodes = [
    ["data", "src/data.ts", t.data, 0, 1],
    ["ir", "src/ir.ts", t.ir, 1, 1],
    ["web", "render.js", t.web, 2, 0],
    ["c", "mira_symbols.h", t.c, 2, 1],
    ["json", "ir.json", t.json, 2, 2],
    ["page", "SVG, HTML, React, Vue…", t.page, 3, 0],
    ["mask", "C, Rust, Python…", t.mask, 3, 1],
    ["any", "Skia, Cairo, canvas…", t.any, 3, 2],
  ].map(([id, label, type, column, row]) => ({ id, label, type, position: { x: Number(column) * 240, y: Number(row) * 88 } }));
  const edges = [
    ["data", "ir"],
    ["ir", "web"],
    ["ir", "c"],
    ["ir", "json"],
    ["web", "page"],
    ["c", "mask"],
    ["json", "any"],
  ].map(([from, to]) => ({ from, to, directed: true }));
  const lit = { fill: "#2b2a6b", stroke: "#939cff" };
  const { svg } = await exportDocument(
    { version: 1, kind: "graph", direction: "right", nodes, edges },
    {
      formats: ["svg"],
      theme: {
        base: "dark",
        palette: false,
        tokens: { bg: "#0a0820", fg: "#f6f5ff", muted: "#b7b3da", nodeFill: "#14112f", nodeStroke: "#7d77b8", edge: "#7d77b8" },
        types: { [t.data]: lit, [t.ir]: lit },
      },
    },
  );
  return `<style>.picture { padding: 52px 40px 36px 56px; } .picture svg { display: block; overflow: visible; width: 100%; height: auto; font-family: var(--font-sans); }</style><div class="picture">${svg?.slice(svg.indexOf("<svg"))}</div>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: 1.25, reducedMotion: "reduce" });
await page.goto(site);
await page.addStyleTag({ content: ".bar, .pitch, .looks > :not(.weights) { display: none !important; } .hero { padding-block: 64px 250px !important; }" });
await page.locator(".weights label").evaluateAll((labels, ids) => labels.forEach((label, i) => {
  const text = document.createTreeWalker(label, NodeFilter.SHOW_TEXT).nextNode();
  if (text) text.textContent = ids[i] ?? "";
}), WEIGHTS.map((w) => w.id));
await page.evaluate(() => document.fonts.ready);
await page.locator(".hero").screenshot({ path: join(docs, "preview.png") });

for (const [name, html] of [["variants", variants], ["engines", await engines(TEXT.en)], ["engines.fr", await engines(TEXT.fr)]] as const) {
  await page.evaluate((picture) => {
    document.body.innerHTML = `<main class="page" data-theme="tech-nuit">${picture}</main>`;
  }, html);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".picture").screenshot({ path: join(docs, `${name}.png`) });
}
await browser.close();
