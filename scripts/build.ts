/** Writes the site in dist/: one bundle, and the page already rendered. */
import { cp, rm } from "node:fs/promises";
import { join } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { FAMILIES, ICONS } from "../src/icons";
import { Site } from "../src/site";

const site = join(import.meta.dir, "..");
export const dist = join(site, "dist");

const FACES = [
  ["Light", 300],
  ["Regular", 400],
  ["Medium", 500],
  ["SemiBold", 600],
  ["Bold", 700],
] as const;
const PRELOADED: readonly string[] = ["Regular", "SemiBold"];

const TITLE = "Miralabs Icônes, des icônes dessinées à la main";
const DESCRIPTION = `${ICONS.length} icônes en ${FAMILIES.length} collections, six graisses, contour ou pleines. Cherchez, copiez en SVG, React, HTML ou C.`;

function html(script: string, style: string): string {
  const file = (face: string) => `fonts/MiraSans-${face}.woff2`;
  const faces = FACES.map(([face, weight]) => `@font-face{font-family:"Mira Sans";font-weight:${weight};font-display:swap;src:url("${file(face)}") format("woff2")}`);
  return `<!doctype html>
<html lang="fr" data-theme="tech-nuit">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
<link rel="icon" href="icon.svg" type="image/svg+xml">
${PRELOADED.map((face) => `<link rel="preload" href="${file(face)}" as="font" type="font/woff2" crossorigin>`).join("\n")}
<style>${faces.join("")}</style>
<link rel="stylesheet" href="assets/${style}">
<script type="module" src="assets/${script}"></script>
</head>
<body><div id="site">${renderToString(createElement(Site))}</div></body>
</html>
`;
}

export async function build(): Promise<void> {
  await rm(dist, { recursive: true, force: true });
  const bundle = await Bun.build({
    entrypoints: [join(site, "src/client.tsx")],
    outdir: join(dist, "assets"),
    naming: "[name]-[hash].[ext]",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const named = (ext: string) => {
    const found = bundle.outputs.find((o) => o.path.endsWith(ext));
    if (!found) throw new Error(`the bundle holds no ${ext} file`);
    return found.path.split(/[\\/]/).at(-1) as string;
  };
  const page = html(named(".js"), named(".css"));
  await Promise.all([
    Bun.write(join(dist, "index.html"), page),
    ...FACES.map(([face]) => cp(join(site, `font/released/MiraSans-${face}.woff2`), join(dist, `fonts/MiraSans-${face}.woff2`))),
    cp(join(site, "font/OFL.txt"), join(dist, "fonts/OFL.txt")),
    cp(join(site, "src/icon.svg"), join(dist, "icon.svg")),
  ]);
  const weigh = (name: string, bytes: Uint8Array<ArrayBuffer> | string) => console.log(name, `${Math.round(Bun.gzipSync(bytes).length / 1000)} kB gzipped`);
  weigh("index.html", page);
  for (const o of bundle.outputs) weigh(o.path.split(/[\\/]/).at(-1) as string, new Uint8Array(await o.arrayBuffer()));
}

if (import.meta.main) await build();
