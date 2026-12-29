/** Shows the icons of ../miralabs-icones, a checkout of main, before they are released. `bun install --force` brings the released ones back. */
import { cp, rm } from "node:fs/promises";
import { join } from "node:path";
import { $ } from "bun";

const from = join(import.meta.dir, "../../miralabs-icones");
const to = join(import.meta.dir, "../node_modules/@miralabs-tech/icones");

await $`bun run build`.cwd(from);
/** Removed first: on some systems bun links these files to its cache, and writing over them would change it. */
await rm(to, { recursive: true, force: true });
await Promise.all(["package.json", "dist", "adapters"].map((part) => cp(join(from, part), join(to, part), { recursive: true })));

const { build } = await import("./build");
const { serve } = await import("./serve");
await build();
console.log(`${serve(4174).url}miralabs-icones/`);
