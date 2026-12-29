/** Checks the built site in real browsers: bun e2e/check.ts [folder for screenshots]. Exit 1 when something is off. */
import { join } from "node:path";
import { type Browser, type BrowserContextOptions, chromium, firefox, type Page, webkit } from "playwright";
import { build } from "../scripts/build";
import { serve } from "../scripts/serve";
import { FAMILIES, ICONS, search } from "../src/icons";

const WIDTHS = [320, 390, 768, 1024, 1440, 1920];
const AT_ONCE = 6;
const shots = process.argv[2];

let faults = 0;
const fault = (text: string) => {
  faults++;
  console.log("FAULT", text);
};
const expect = (holds: boolean, text: string) => holds || fault(text);

await build();
const server = serve(0);
const site = `${server.url}miralabs-icones/`;
const [chrome, fox, safari] = await Promise.all([chromium.launch(), firefox.launch(), webkit.launch()]);
const browsers = { chromium: chrome, firefox: fox, webkit: safari };

interface Visit extends BrowserContextOptions {
  readonly browser?: Browser;
  readonly width?: number;
  readonly height?: number;
  readonly settle?: number;
}

async function visit(path: string, use: (page: Page) => Promise<void>, { browser = chrome, width = 1440, height = 900, settle = 1700, ...options }: Visit = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const where = `/${path} ${width}`;
  page.on("pageerror", (e) => fault(`${where}: ${String(e).slice(0, 300)}`));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && fault(`${where}: ${m.text().slice(0, 300)}`));
  await page.goto(site + path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(settle);
  await use(page);
  await context.close();
}

const shot = async (page: Page, name: string, fullPage = false) => {
  if (shots) await page.screenshot({ path: join(shots, `${name}.png`), fullPage });
};

const tile = (page: Page, name: string) => page.locator(`.tiles label[data-value="${name}"]`);
const chosen = (page: Page) => page.locator(".sheet h3").textContent();

/** Overflow, targets under 44 px, cut labels and weak contrast, read on what is painted. */
const audit = (page: Page) =>
  page.evaluate(() => {
    const found = new Set<string>();
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) found.add(`id used twice: ${id}`);
    const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const light = ([r = 0, g = 0, b = 0]: number[]) => 0.2126 * channel(r / 255) + 0.7152 * channel(g / 255) + 0.0722 * channel(b / 255);
    const rgba = (css: string) => {
      const n = (css.match(/[\d.]+/g) ?? []).map(Number);
      const unit = css.startsWith("color(srgb") ? 255 : 1;
      return [(n[0] ?? 0) * unit, (n[1] ?? 0) * unit, (n[2] ?? 0) * unit, n[3] ?? 1];
    };
    const ground = (e: Element): number[] => {
      const chosen = e.closest("[data-part~='toggle-group:item'][data-state='on']");
      if (chosen) return rgba(getComputedStyle(chosen.parentElement?.querySelector("[data-part~='toggle-group:indicator']") as Element).backgroundColor);
      for (let at: Element | null = e; at; at = at.parentElement) {
        const c = rgba(getComputedStyle(at).backgroundColor);
        if ((c[3] ?? 0) > 0.99) return c;
      }
      return [255, 255, 255];
    };
    for (const e of document.querySelectorAll<HTMLElement>(".page *")) {
      const box = e.getBoundingClientRect();
      if (!box.width || !box.height || e.closest("svg, .unseen")) continue;
      const style = getComputedStyle(e);
      const label = `${e.tagName}.${e.className} "${(e.textContent ?? "").trim().slice(0, 24)}"`;
      const beyond = Math.round(box.right - document.documentElement.clientWidth);
      if ((beyond > 1 || box.left < -1) && !e.closest(".mark, .aim")) found.add(`leaves the screen by ${Math.max(beyond, Math.round(-box.left))} px: ${label}`);
      if (e.matches("a, button, input:not(label input), textarea, label:has(input)") && box.height < 43.5) found.add(`target of ${Math.round(box.height)} px: ${label}`);
      if (e.matches("a, button") && e.scrollWidth > e.clientWidth + 1 && style.display !== "inline") found.add(`cut label: ${label}`);
      const speaks = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
      if (!speaks || style.visibility === "hidden" || !e.checkVisibility({ opacityProperty: true }) || e.closest(":disabled") || style.opacity === "0") continue;
      const [high = 0, low = 0] = [light(rgba(style.color)), light(ground(e))].sort((a, b) => b - a);
      const contrast = (high + 0.05) / (low + 0.05);
      if (contrast < (Number.parseFloat(style.fontSize) >= 24 ? 3 : 4.5)) found.add(`contrast of ${contrast.toFixed(2)}: ${label}`);
    }
    return [...found];
  });

const jobs: (() => Promise<void>)[] = [];

for (const width of WIDTHS)
  jobs.push(() =>
    visit(
      "",
      async (page) => {
        for (const f of await audit(page)) fault(`${width}: ${f}`);
        await shot(page, `page-${width}`, true);
        await page.getByRole("button", { name: /Filtres/ }).click();
        await page.waitForTimeout(600);
        for (const f of await audit(page)) fault(`${width}, filters open: ${f}`);
        await shot(page, `filters-${width}`);
      },
      { width },
    ),
  );

jobs.push(() =>
  visit("", async (page) => {
    const tiles = page.locator(".tiles label");
    const title = page.locator("#icones h2");
    expect((await tiles.count()) === ICONS.length, `the index opens with ${await tiles.count()} icons`);
    const box = page.getByRole("searchbox");
    for (const query of ["corbeille", "arrow.up", "flèches haut", "Météo"]) {
      await box.fill(query);
      await page.waitForTimeout(250);
      const want = search(ICONS, query).length;
      expect(want > 0 && (await tiles.count()) === want, `searching ${query} shows ${await tiles.count()} icons instead of ${want}`);
      expect((await title.textContent())?.startsWith(`${want} icône`) === true, `searching ${query}, the title says ${await title.textContent()}`);
    }
    await page.waitForTimeout(900);
    const top = (await title.boundingBox())?.y ?? 0;
    expect(top > 84 && top < 200, `a search leaves its results at ${Math.round(top)} px`);
    await box.fill("zzzz");
    await page.waitForTimeout(250);
    expect(await page.getByText("Aucune icône ne correspond.").isVisible(), "an empty search says nothing");
    await page.getByRole("button", { name: "Tout afficher" }).click();
    await page.waitForTimeout(250);
    expect((await tiles.count()) === ICONS.length, `everything shows ${await tiles.count()} icons`);
  }),
);

jobs.push(() =>
  visit("", async (page) => {
    const tiles = page.locator(".tiles label");
    const filters = page.getByRole("button", { name: /Filtres/ });
    const size = (label: string) => FAMILIES.find((f) => f.label === label)?.icons.length ?? 0;
    await filters.click();
    for (const label of ["Météo", "Flèches"]) await page.locator(".families label", { hasText: label }).click();
    await page.waitForTimeout(250);
    expect((await tiles.count()) === size("Météo") + size("Flèches"), `two collections show ${await tiles.count()} icons`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    expect((await page.getByRole("dialog").count()) === 0, "Escape leaves the filters open");
    expect(await filters.evaluate((e) => e === document.activeElement), "focus does not come back to Filtres");
    expect((await page.locator(".count").textContent()) === "2", "the button does not say how many collections are chosen");
    await page.getByRole("searchbox").fill("corbeille");
    await page.waitForTimeout(250);
    expect(await page.getByText("Rien dans les collections choisies, 1 icône ailleurs.").isVisible(), "a search emptied by the filters does not say so");
    await page.getByRole("button", { name: "Chercher partout" }).click();
    await page.waitForTimeout(250);
    expect((await tiles.count()) === 1, `searching everywhere shows ${await tiles.count()} icons`);
  }),
);

/** Firefox and WebKit give no way to read the clipboard back: there, the button says whether the copy went through. */
for (const [name, browser] of Object.entries(browsers))
  jobs.push(() =>
    visit(
      "",
      async (page) => {
        await tile(page, "trash").scrollIntoViewIfNeeded();
        await tile(page, "trash").click();
        expect((await chosen(page)) === "trash", `${name}: the sheet shows ${await chosen(page)}`);
        expect(page.url().endsWith("#trash"), `${name}: the address is ${page.url()}`);
        await page.locator(".variants label").nth(11).click();
        await page.getByRole("radio", { name: "React", exact: true }).click();
        const copy = page.locator(".sheet .action button");
        const width = (await copy.boundingBox())?.width;
        await copy.click();
        await page.waitForTimeout(700);
        expect((await copy.getAttribute("data-status")) === "done", `${name}: the button does not say it is done`);
        expect((await copy.boundingBox())?.width === width, `${name}: the button changes width`);
        await shot(page, `copied-${name}`);
        if (name === "chromium") {
          const text = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n");
          expect(text.includes('<Symbol symbol={trash} weight="bold" shape="fill" size="md" />'), `the copied code is ${text}`);
          expect((await page.locator(".code pre").textContent()) === text, "the code shown below is not the code copied");
        }
        const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Télécharger" }).click()]);
        expect(download.suggestedFilename() === "trash.svg", `${name}: the file is called ${download.suggestedFilename()}`);
        const svg = await Bun.file(await download.path()).text();
        expect(svg.startsWith("<svg") && svg.includes('width="24"'), `${name}: the file holds ${svg.slice(0, 80)}`);
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        await page.waitForTimeout(400);
        await shot(page, `bold-fill-${name}`);
      },
      { browser, acceptDownloads: true, ...(name === "chromium" ? { permissions: ["clipboard-read", "clipboard-write"] } : {}) },
    ),
  );

for (const [name, browser] of Object.entries(browsers))
  jobs.push(() =>
    visit(
      "#sailboat",
      async (page) => {
        expect((await chosen(page)) === "sailboat", `${name}: the address of an icon opens ${await chosen(page)}`);
        await page.waitForTimeout(900);
        const box = await tile(page, "sailboat").boundingBox();
        expect(box !== null && box.y > 84 && box.y < 860, `${name}: the icon of the address stands at ${Math.round(box?.y ?? -1)} px`);
        await shot(page, `address-${name}`);
      },
      { browser },
    ),
  );

jobs.push(() =>
  visit("", async (page) => {
    const mark = await page.locator(".aim").boundingBox();
    if (!mark) return fault("the m takes no room");
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      await page.mouse.move(mark.x + mark.width * (0.0125 + i * 0.025), mark.y + 12);
      await page.waitForTimeout(80);
      seen.add((await page.locator(".window .sf").textContent()) ?? "");
    }
    expect(seen.size === 5, `five icons of the m show ${[...seen].join(", ")}`);
    const last = [...seen].at(-1) as string;
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(1300);
    expect((await chosen(page)) === last, `clicking ${last} in the m chooses ${await chosen(page)}`);
    expect(await tile(page, last).evaluate((e) => e.getBoundingClientRect().top > 84 && e.getBoundingClientRect().bottom < innerHeight), `${last} is off the screen after a click in the m`);
  }),
);

jobs.push(() =>
  visit(
    "",
    async (page) => {
      const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline).length);
      expect(moving === 0, `${moving} animations with reduced motion`);
    },
    { reducedMotion: "reduce", settle: 400 },
  ),
);

jobs.push(() =>
  visit(
    "",
    async (page) => {
      expect(await page.getByRole("heading", { level: 1 }).isVisible(), "no title without JavaScript");
      expect((await page.locator(".tiles label").count()) === ICONS.length, "the icons are missing without JavaScript");
      const lost = await page.evaluate(() => [...document.querySelectorAll("use")].filter((u) => !document.querySelector(CSS.escape(u.getAttribute("href") ?? "").replace("\\#", "#"))).length);
      expect(lost === 0, `${lost} icons point at no drawing`);
    },
    { javaScriptEnabled: false },
  ),
);

jobs.push(() =>
  visit("", async (page) => {
    const seen: string[] = [];
    for (let i = 0; i < 26; i++) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() => {
          const e = document.activeElement as HTMLElement;
          if (e === document.body) return "(end)";
          const ringed = [e, e.closest("label")].some((x) => {
            const s = x && getComputedStyle(x);
            return s && s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) >= 3;
          });
          return `${ringed ? "" : "NO RING "}${(e.closest("label") ?? e).textContent?.trim().slice(0, 18) || e.getAttribute("aria-label") || e.tagName}`;
        }),
      );
    }
    for (const s of seen.filter((x) => x.startsWith("NO RING"))) fault(`keyboard: ${s}`);
    expect(seen.filter((s) => ICONS.some((i) => i.name === s)).length === 1, "the index is more than one tab stop");
    console.log("keyboard:", seen.join(" > "));
  }),
);

jobs.push(() =>
  visit("", async (page) => {
    for (const [link, title] of [["Icônes", "collections"], ["Utiliser", "Du SVG au C"]] as const) {
      await page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name: link, exact: true }).click();
      await page.waitForTimeout(1500);
      const here = await page.locator(".bar [aria-current]").textContent();
      expect(here === link, `you are here says ${here} on ${link}`);
      const under = await page.evaluate(() => document.querySelector(".bar")?.getBoundingClientRect().bottom ?? 0);
      const top = (await page.getByRole("heading", { name: title }).boundingBox())?.y ?? 0;
      expect(top >= under && top < 300, `${link} lands with its title at ${Math.round(top)} px, the bar ends at ${Math.round(under)}`);
      const shard = await page.evaluate(() => Math.round((document.querySelector(".bar [data-part~='tabs:indicator']")?.getBoundingClientRect().x ?? 0) - (document.querySelector(".bar [aria-current]")?.getBoundingClientRect().x ?? 0)));
      expect(shard >= 0 && shard <= 12, `the shard stands ${shard} px from ${link}`);
      await shot(page, `here-${link}`);
    }
  }),
);

/* The laws of the design system that can be measured. */

for (const [width, height] of [[390, 844], [768, 1024], [1366, 650], [1440, 900]] as const)
  jobs.push(() =>
    visit(
      "",
      async (page) => {
        const last = page.locator(".tiles label").nth(300);
        await last.scrollIntoViewIfNeeded();
        await last.click();
        await page.waitForTimeout(700);
        for (const part of [".sheet h3", ".sheet .take"]) {
          const box = await page.locator(part).boundingBox();
          expect(box !== null && box.y >= 60 && box.y + box.height <= height + 1, `${width} × ${height}: ${part} is off the screen, at ${Math.round(box?.y ?? -1)} px`);
        }
        await shot(page, `chosen-${width}`);
      },
      { width, height },
    ),
  );

for (const width of [390, 1440])
  jobs.push(() =>
    visit(
      "",
      async (page) => {
        const crowded = await page.evaluate(async () => {
          const found: string[] = [];
          for (let y = 0; y < document.documentElement.scrollHeight; y += 300) {
            window.scrollTo({ top: y, behavior: "instant" });
            await new Promise(requestAnimationFrame);
            const lights = [...document.querySelectorAll("[data-variant='filled']")].filter((e) => e.getBoundingClientRect().bottom > 0 && e.getBoundingClientRect().top < innerHeight).length;
            if (lights > 1) found.push(`${lights} at ${y} px`);
          }
          return found;
        });
        for (const c of crowded) fault(`${width}: main actions on one screen: ${c}`);
      },
      { width, settle: 300 },
    ),
  );

jobs.push(() =>
  visit("", async (page) => {
    const slow = await page.evaluate(() => {
      const ms = (list: string) => list.split(",").map((t) => Number.parseFloat(t) * (t.includes("ms") ? 1 : 1000));
      return [...document.querySelectorAll(".page *:not(svg *)")].filter((e) => Math.max(...ms(getComputedStyle(e).transitionDuration)) > 700).map((e) => `${e.tagName}.${e.className}`);
    });
    for (const s of new Set(slow)) fault(`slower than 700 ms: ${s}`);
    for (const target of [".weights label", ".actions a", ".tiles label", ".variants label", ".rules label"]) {
      const one = page.locator(target).first();
      await one.scrollIntoViewIfNeeded();
      await one.hover();
      await page.mouse.down();
      await page.waitForTimeout(130);
      const scale = await one.evaluate((e) => getComputedStyle(e).scale);
      expect(Math.abs(Number(scale) - 0.97) < 0.004, `pressing ${target} for 130 ms shows ${scale}`);
      await page.mouse.move(2, 400);
      await page.mouse.up();
    }
  }),
);

jobs.push(() =>
  visit("", async (page) => {
    const covered = await page.evaluate(async () => {
      const found: string[] = [];
      const all = [...document.querySelectorAll<HTMLElement>("main :is(a, button, pre, input)")].filter((e) => e.checkVisibility());
      for (const [i, e] of all.entries()) {
        if (e.closest(".tiles") && i % 9) continue;
        e.focus();
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const box = (e.closest("label") ?? e).getBoundingClientRect();
        const bar = document.querySelector(".bar")?.getBoundingClientRect().bottom ?? 0;
        if (scrollY > 130 && box.bottom <= bar) found.push(e.textContent || e.getAttribute("value") || e.tagName);
      }
      return found;
    });
    for (const c of covered) fault(`the bar covers the focused ${c}`);
    await page.locator(".tiles input").nth(3).focus();
    const steps = [];
    for (let i = 0; i < 3; i++) {
      const from = await page.evaluate(() => document.activeElement?.closest("label")?.getBoundingClientRect().toJSON());
      const scrolled = await page.evaluate(() => scrollY);
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(120);
      const to = await page.evaluate(() => ({ box: document.activeElement?.closest("label")?.getBoundingClientRect().toJSON(), chosen: document.activeElement?.closest("label")?.dataset.state === "checked", y: scrollY }));
      steps.push(Math.abs(from.x - to.box.x) < 2 && to.box.y + to.y > from.y + scrolled && to.chosen);
    }
    expect(steps.every(Boolean), `arrow down three times, across two collections: ${steps.join(", ")}`);
    const before = await chosen(page);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(120);
    expect((await chosen(page)) !== before, "arrow right does not reach the next icon");
    await page.locator("body").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("/");
    expect(await page.getByRole("searchbox").evaluate((e) => e === document.activeElement), "/ does not reach the search");
  }),
);

/** A slow processor: the answer to a choice still has to come at once. */
jobs.push(() =>
  visit("", async (page) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const answers = await page.evaluate(async () => {
      const next = (run: () => void) =>
        new Promise<number>((done) => {
          const start = performance.now();
          run();
          requestAnimationFrame(() => setTimeout(() => done(Math.round(performance.now() - start))));
        });
      const at = (query: string, i: number) => document.querySelectorAll<HTMLElement>(query)[i] as HTMLElement;
      const took: [string, number][] = [];
      for (const [what, query, i] of [["an icon", ".tiles input", 40], ["a weight", ".weights input", 5]] as const) {
        took.push([what, await next(() => at(query, i).click())]);
        await new Promise((done) => setTimeout(done, 1200));
      }
      return took;
    });
    for (const [what, ms] of answers) expect(ms < 500, `choosing ${what} answers in ${ms} ms on a processor four times slower`);
    console.log("answers, four times slower:", answers.map(([what, ms]) => `${what} ${ms} ms`).join(", "));
  }),
);

jobs.push(() =>
  visit("", async (page) => {
    await page.evaluate(() => {
      const pad = { id: "check", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], timestamp: 0, buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
      Object.assign(window, { pad });
      navigator.getGamepads = () => [pad as unknown as Gamepad, null, null, null];
      window.dispatchEvent(Object.assign(new Event("gamepadconnected"), { gamepad: pad }));
    });
    const push = async (button: number) => {
      for (const pressed of [true, false]) {
        await page.evaluate(
          ([b, down]) => {
            const { pad } = window as unknown as { pad: { timestamp: number; buttons: object[] } };
            pad.buttons[b as number] = { pressed: down, touched: down, value: down ? 1 : 0 };
            pad.timestamp = performance.now();
          },
          [button, pressed] as const,
        );
        await page.waitForTimeout(70);
      }
    };
    const DOWN = 13;
    await page.getByRole("searchbox").fill("cercle");
    await page.waitForTimeout(900);
    const path: string[] = [];
    const at = () => page.evaluate(() => (document.activeElement?.closest("label") ?? document.activeElement)?.textContent?.trim().slice(0, 14) || document.activeElement?.tagName || "");
    const arrived = () => page.evaluate(() => document.activeElement?.closest("footer") !== null);
    for (let i = 0; i < 60 && !(await arrived()); i++) {
      await push(DOWN);
      path.push(await at());
    }
    console.log("gamepad, down:", path.join(" > "));
    expect(await arrived(), `the gamepad stops at ${path.at(-1)} on its way down`);
    const ring = await page.evaluate(() => [document.activeElement, document.activeElement?.closest("label")].some((e) => e && getComputedStyle(e).outlineStyle === "solid"));
    expect(ring, "the gamepad's focus wears no ring");
  }),
);

jobs.push(() =>
  visit(
    "",
    async (page) => {
      const lost = await page.evaluate(() => [".weights > [data-mira]", ".tiles label[data-state='checked']", ".variants label[data-state='checked']", "[data-part~='toggle-group:indicator']"].filter((q) => ["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"].includes(getComputedStyle(document.querySelector(q) as Element).backgroundColor)));
      for (const l of lost) fault(`${l} vanishes under a system palette`);
      await shot(page, "forced-colors");
    },
    { forcedColors: "active" },
  ),
);

const started = performance.now();
const queue = jobs.values();
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (const job of queue) await job().catch((e) => fault(String(e).slice(0, 500)));
  }),
);
await Promise.all(Object.values(browsers).map((b) => b.close()));
server.stop(true);
console.log(`${jobs.length} checks in ${Math.round((performance.now() - started) / 1000)} s,`, faults ? `${faults} faults` : "no fault");
process.exit(faults ? 1 : 0);
