/** Builds the site, then serves dist/ under /miralabs-icones/, the path it has on GitHub Pages. */
import { join } from "node:path";
import { build, dist } from "./build";

const BASE = "/miralabs-icones/";

export const serve = (port: number) =>
  Bun.serve({
    port,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (!pathname.startsWith(BASE)) return Response.redirect(BASE);
      const file = Bun.file(join(dist, decodeURIComponent(pathname.slice(BASE.length)), pathname.endsWith("/") ? "index.html" : ""));
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
    },
  });

if (import.meta.main) {
  await build();
  console.log(`${serve(4174).url}miralabs-icones/`);
}
