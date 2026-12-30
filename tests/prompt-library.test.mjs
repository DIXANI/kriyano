import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

/*
 * Static checks on the built /prompts/ discovery page.
 *
 * The page is rendered at build time, so these assertions cover the
 * server-rendered contract: every prompt present, one h1, the filter controls
 * wired to real data attributes, and breadcrumb/CollectionPage structured data.
 *
 * The expected prompt total is read from the built output rather than imported
 * from src/data/promptDiscovery.ts. That module uses extensionless relative
 * imports, which Node's ESM resolver does not follow, and re-typing the number
 * here would reintroduce exactly the drift this page was built to remove.
 */

/** Read the built library page and return its HTML plus a JSDOM document. */
async function loadLibrary() {
  const html = await readFile(resolve("dist", "prompts", "index.html"), "utf8");
  return { html, doc: new JSDOM(html).window.document };
}

/**
 * Prompt detail routes = every built directory under dist/prompts/ that does
 * NOT render the category-hub layout. Hub pages (image-generation, writing,
 * ...) render `.prompt-directory`; a prompt detail page renders the prompt
 * page shell instead. Detecting this from the built HTML keeps the expectation
 * derived rather than a hard-coded number.
 */
async function promptRoutes() {
  const entries = await readdir(resolve("dist", "prompts"), { withFileTypes: true });
  const detail = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const html = await readFile(
      resolve("dist", "prompts", entry.name, "index.html"),
      "utf8",
    );
    if (!html.includes('class="prompt-directory"')) detail.push(entry.name);
  }

  return detail;
}

test("prompt library: renders every prompt and wires the filters", async () => {
  const { doc } = await loadLibrary();
  const routes = await promptRoutes();
  const routeCount = routes.length;

  assert.equal(doc.querySelectorAll("h1").length, 1);
  assert.equal(doc.querySelectorAll("main").length, 1);
  assert.ok(routeCount > 0, "prompt routes were built");

  const cells = [...doc.querySelectorAll("[data-prompt-cell]")];
  assert.equal(cells.length, routeCount);

  for (const cell of cells) {
    assert.ok(cell.dataset.promptHaystack.length > 20, "haystack present");
    assert.ok(cell.dataset.promptCategory, "category present");
    assert.ok(cell.querySelector("a.prompt-card__link"), "card link present");
  }

  // Each prompt route is linked exactly once from the grid, and every built
  // detail route is reachable from the grid.
  const hrefs = cells.map((cell) => cell.querySelector("a").getAttribute("href"));
  const gridSlugs = hrefs.map((href) => href.split("/").filter(Boolean).pop());
  assert.equal(new Set(hrefs).size, routeCount);
  assert.deepEqual([...gridSlugs].sort(), [...routes].sort());
  for (const href of hrefs) assert.match(href, /^\/prompts\/[a-z0-9-]+\/$/);

  // Filter controls exist with real options.
  assert.ok(doc.querySelector("#promptSearch"));
  assert.ok(doc.querySelector("#promptReset"));
  assert.ok(doc.querySelector("#promptEmpty"));
  assert.ok(doc.querySelector("#promptEmptyReset"));
  assert.ok(doc.querySelector("#promptCount"));
  assert.ok(doc.querySelector("#promptCategory").options.length > 1);
  assert.ok(doc.querySelector("#promptStyle").options.length > 1);

  // The count quotes the real total rather than a hard-coded number.
  assert.match(
    doc.querySelector("#promptCount").textContent,
    new RegExp(`of ${routeCount} prompts`),
  );
});

test("prompt library: every card ships unhidden for crawlers and no-JS", async () => {
  /*
   * The page is statically built, so the HTML a crawler receives is the
   * unfiltered library. A pre-hidden grid would leave a no-JavaScript visitor
   * - and a crawler that never runs the filter script - looking at nothing.
   */
  const { doc } = await loadLibrary();
  assert.equal(doc.querySelectorAll("[data-prompt-cell][hidden]").length, 0);
  assert.ok(doc.querySelector("#promptEmpty").hasAttribute("hidden"));
  assert.equal(doc.querySelectorAll("#promptGrid").length, 1);
});

test("prompt library: breadcrumbs, structured data and no invented metrics", async () => {
  const { html, doc } = await loadLibrary();

  const crumbs = [...doc.querySelectorAll(".breadcrumbs__item")];
  assert.equal(crumbs.length, 2);
  assert.equal(crumbs[0].textContent.trim(), "Home");
  assert.equal(crumbs[1].textContent.trim(), "Prompt Library");

  // The visible trail and the JSON-LD must describe the same page.
  const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map((node) => node.textContent)
    .join(" ");
  assert.match(ld, /"@type":"CollectionPage"/);
  assert.match(ld, /"@type":"BreadcrumbList"/);
  assert.match(ld, /"@type":"ItemList"/);

  assert.match(
    doc.querySelector("#promptEmpty").textContent,
    /No prompts match those filters/,
  );

  // No popularity, rating or view-count claims: no data source supports them.
  assert.doesNotMatch(html, /trending|most popular|views|ratings/i);
});

test("prompt library: Prompt Builder and CHECK entry points are preserved", async () => {
  const { doc } = await loadLibrary();

  const links = [...doc.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
  assert.ok(links.includes("/tools/prompt-builder/"), "Prompt Builder link kept");
  assert.ok(
    links.some((href) => href.startsWith("/prompts/")),
    "prompt detail links kept",
  );

  // The category tiles link every hub that exists as a route.
  const tiles = [...doc.querySelectorAll(".category-tile")];
  assert.ok(tiles.length > 0, "category tiles rendered");
  for (const tile of tiles) {
    assert.match(tile.getAttribute("href"), /^\/prompts\/[a-z0-9-]+\/$/);
  }
});
