#!/usr/bin/env bun
// Build de @miralabs-tech/icones.
//   bun scripts/build.ts            → dist/ (modules transpilés, déclarations, metadata, symbols.json, ir.json, esm, round, sprites, css police, miralabs-m.ttf) + native/mira_symbols_data.h
//   bun scripts/build.ts --static   → + dist/svg/<graisse>/<forme>/<nom>.svg
//   bun scripts/build.ts --font     → + dist/font/mira-symbols.{ttf,woff2} (héritage ; dépendances optionnelles)
//   bun scripts/build.ts --check    → n'écrit rien : compare les deux fichiers générés que git suit (src/names.ts, native/mira_symbols_data.h), sort 1 en cas d'écart
//
// Police : nos glyphes sont des TRAITS ; une police exige des contours pleins. Le pas « stroke → outline »
// est donc obligatoire et non réversible : c'est pourquoi la police est un format d'héritage, dérivé, jamais la source.

import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { generate, generateNativeHeader } from "./build-core.js";
import { NAMES_REL, namesSource, readNames, writeNames } from "./codegen.js";
import { miralabsMFont } from "./miralabs-m.js";
import * as data from "../src/data.js";
import { SYMBOLS as ROUND } from "../src/data.round.js";
import * as render from "../src/render.js";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\\/g, "/").replace(/\/+$/, "");
const dist = `${root}/dist`;
const HEADER_REL = "native/mira_symbols_data.h";
const header = `${root}/${HEADER_REL}`;
const M_FONT = "font/miralabs-m.ttf";
const args = new Set(process.argv.slice(2));
const pkg = (await Bun.file(`${root}/package.json`).json().catch(() => ({ name: "@miralabs-tech/icones", version: "0.3.0" }))) as { name: string; version: string };
const opts = { version: pkg.version, name: pkg.name, staticSvg: args.has("--static") };

async function run(cmd: string[]): Promise<void> {
  const proc = Bun.spawn(cmd, { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [code, out, err] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  if (code !== 0) throw new Error(`${cmd.join(" ")} → code ${code}\n${out}${err}`.trimEnd());
}

async function textOf(path: string): Promise<string | null> {
  const file = Bun.file(path);
  return (await file.exists()) ? await file.text() : null;
}

const ENTRIES = ["src/ir.ts", "src/render.ts", "src/mira-symbol.ts", "src/mira-symbol.all.ts"];

// Bun.build({ bundle: false }) is ignored in Bun 1.4 and inlines imported modules into their importer;
// only the CLI's --no-bundle transpiles one file per entry and keeps the "./x.js" specifiers verbatim.
async function compile(outDir: string): Promise<void> {
  await Promise.all([
    run(["bun", "x", "tsc", "-p", "tsconfig.build.json", "--outDir", outDir]),
    run(["bun", "build", ...ENTRIES, "--no-bundle", "--root=src", "--target=browser", "--format=esm", `--outdir=${outDir}`]),
    // Bundled, so that data.js carries signs.json: a JSON import does not load everywhere.
    run(["bun", "build", "src/data.ts", "--root=src", "--target=browser", "--format=esm", `--outdir=${outDir}`]),
  ]);
}

if (args.has("--check")) {
  const drift: string[] = [];
  if ((await readNames()) !== namesSource()) drift.push(NAMES_REL);
  if ((await textOf(header)) !== generateNativeHeader(data, render, { version: pkg.version })) drift.push(HEADER_REL);
  if (drift.length) {
    console.error(`✗ ${drift.length} fichier(s) périmé(s) — lancez : bun run build`);
    for (const d of drift) console.error(`  ${d}`);
    process.exit(1);
  }
  console.log(`✓ ${NAMES_REL} + ${HEADER_REL} à jour (${data.SYMBOLS.length} symboles)`);
} else {
  await rm(dist, { recursive: true, force: true });
  if (await writeNames()) console.log(`✓ ${NAMES_REL} régénéré`);

  await compile(dist);

  const files = generate(data, ROUND, render, opts);
  for (const f of files) await Bun.write(`${dist}/${f.path}`, f.content);
  await Bun.write(`${dist}/${M_FONT}`, miralabsMFont(data));
  await Bun.write(header, generateNativeHeader(data, render, { version: pkg.version }));
  console.log(`✓ ${files.length} fichiers → dist/ + native/mira_symbols_data.h (${data.SYMBOLS.length} symboles)`);

  if (args.has("--font")) await (await import("./font.js")).buildFont(dist, data, render);
}
