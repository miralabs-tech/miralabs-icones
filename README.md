# The site of Miralabs Icônes

[miralabs-tech.github.io/miralabs-icones](https://miralabs-tech.github.io/miralabs-icones/): the page that shows the icons and gives their code. This branch holds the site alone; the icons live on [`main`](https://github.com/miralabs-tech/miralabs-icones/tree/main) and reach it through npm.

Made with [standarui](https://github.com/miralabs-tech/standarui) and [bun](https://bun.sh).

```sh
bun install
bun run dev        # http://localhost:4174/miralabs-icones/
bun run preview    # the icons of ../miralabs-icones, a checkout of main, before their release; bun install --force brings npm's back
bun run test
bun run e2e        # Chromium, Firefox and WebKit; needs bunx playwright install once
bun add @miralabs-tech/icones@latest   # after a release of the icons
```

A push on this branch publishes it.
