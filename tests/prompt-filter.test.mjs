import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, dirname, extname } from "node:path";
import { SourceTextModule } from "node:vm";
import { JSDOM } from "jsdom";

/*
 * Behavioural tests for the /prompts/ filter.
 *
 * These run the page's real production bundle inside a JSDOM document, in the
 * same style as tests/interactions.test.mjs, so they exercise the shipped code
 * rather than a copy of it.
 */
async function loadLibraryPage() {
  const html = await readFile(resolve("dist", "prompts", "index.html"), "utf8");
  const dom = new JSDOM(html, {
    url: "https://kriyano.com/prompts/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const w = dom.window;

  w.requestAnimationFrame = (callback) => {
    callback(0);
    return 0;
  };
  w.cancelAnimationFrame = () => {};
  w.history.replaceState = () => {};

  // The shared navigation bundle (header menu, sticky header) needs these,
  // same as tests/interactions.test.mjs stubs for the tool pages.
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.matchMedia = () => ({ addEventListener() {}, matches: false });
  w.AbortSignal = AbortSignal;

  const context = dom.getInternalVMContext();
  const modules = new Map();

  async function load(code, id) {
    const module = new SourceTextModule(code, { context, identifier: id });
    modules.set(id, module);
    await module.link(async (specifier, parent) => {
      let path = resolve(dirname(parent.identifier), specifier);
      if (!extname(path)) path += ".ts";
      return modules.get(path) || (await load(await readFile(path, "utf8"), path));
    });
    return module;
  }

  for (const [index, script] of [
    ...w.document.querySelectorAll('script[type="module"]'),
  ].entries()) {
    const src = script.getAttribute("src");
    const path = src
      ? resolve("dist", src.slice(1))
      : resolve("dist", "prompts", `inline-${index}.js`);
    const code = src ? await readFile(path, "utf8") : script.textContent;
    const module = modules.get(path) || (await load(code, path));
    if (module.status === "linked") await module.evaluate();
  }

  const document = w.document;

  return {
    w,
    document,
    cells: () => [...document.querySelectorAll("[data-prompt-cell]")],
    visible: () =>
      [...document.querySelectorAll("[data-prompt-cell]")].filter(
        (cell) => !cell.hidden,
      ),
    countText: () => document.querySelector("#promptCount").textContent,
    input: (value) => {
      const el = document.querySelector("#promptSearch");
      el.value = value;
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
    },
    select: (id, value) => {
      const el = document.querySelector(id);
      el.value = value;
      el.dispatchEvent(new w.Event("change", { bubbles: true }));
    },
  };
}

test("prompt filter: query text narrows the grid and updates the count", async () => {
  const p = await loadLibraryPage();
  const total = p.cells().length;
  assert.ok(total > 0);

  p.input("photography");
  const matched = p.visible();
  assert.ok(matched.length > 0, "photography matches something");
  assert.ok(matched.length < total, "photography narrows the grid");
  assert.match(p.countText(), new RegExp(`\\b${matched.length}\\b`));

  // Every visible card really mentions the term.
  for (const cell of matched) {
    assert.match(cell.dataset.promptHaystack, /photography/);
  }

  p.w.close();
});

test("prompt filter: category select narrows to that category only", async () => {
  const p = await loadLibraryPage();

  const option = [...p.document.querySelector("#promptCategory").options].find(
    (o) => o.value === "Marketing",
  );
  assert.ok(option, "Marketing is a category option");

  p.select("#promptCategory", "Marketing");
  const matched = p.visible();
  assert.ok(matched.length > 0);
  for (const cell of matched) {
    assert.equal(cell.dataset.promptCategory, "Marketing");
  }

  // A category plus a query intersects rather than unions.
  p.input("landing");
  for (const cell of p.visible()) {
    assert.equal(cell.dataset.promptCategory, "Marketing");
    assert.match(cell.dataset.promptHaystack, /landing/);
  }

  p.w.close();
});

test("prompt filter: style select narrows by data-derived membership", async () => {
  const p = await loadLibraryPage();

  const styles = [...p.document.querySelector("#promptStyle").options]
    .map((o) => o.value)
    .filter(Boolean);
  assert.ok(styles.length > 0, "style facets rendered");

  const style = styles[0];
  p.select("#promptStyle", style);

  const matched = p.visible();
  assert.ok(matched.length > 0, `${style} matches something`);
  for (const cell of matched) {
    assert.ok(
      cell.dataset.promptStyles.split(" ").includes(style),
      `visible card belongs to ${style}`,
    );
  }

  p.w.close();
});

test("prompt filter: empty state appears and reset restores everything", async () => {
  const p = await loadLibraryPage();
  const total = p.cells().length;

  p.input("zzzznotaprompt");
  assert.equal(p.visible().length, 0);
  assert.equal(p.document.querySelector("#promptEmpty").hidden, false);
  assert.match(p.document.querySelector("#promptEmptyTerm").textContent, /zzzz/);
  assert.match(p.countText(), /\b0\b/);

  p.document.querySelector("#promptEmptyReset").click();
  assert.equal(p.visible().length, total);
  assert.equal(p.document.querySelector("#promptEmpty").hidden, true);
  assert.equal(p.document.querySelector("#promptSearch").value, "");
  assert.equal(p.document.querySelector("#promptCategory").value, "");
  assert.equal(p.document.querySelector("#promptStyle").value, "");

  p.w.close();
});

test("prompt filter: reset button clears query, category and style together", async () => {
  const p = await loadLibraryPage();
  const total = p.cells().length;

  p.input("video");
  p.select("#promptCategory", "Creators");
  p.select(
    "#promptStyle",
    [...p.document.querySelector("#promptStyle").options]
      .map((o) => o.value)
      .filter(Boolean)[0],
  );

  assert.ok(p.visible().length < total);

  p.document.querySelector("#promptReset").click();

  assert.equal(p.visible().length, total);
  assert.equal(p.document.querySelector("#promptSearch").value, "");
  assert.equal(p.document.querySelector("#promptCategory").value, "");
  assert.equal(p.document.querySelector("#promptStyle").value, "");

  p.w.close();
});

test("prompt filter: submits in place instead of navigating", async () => {
  const p = await loadLibraryPage();

  const event = new p.w.Event("submit", { bubbles: true, cancelable: true });
  p.document.querySelector("#promptFilterForm").dispatchEvent(event);

  assert.equal(event.defaultPrevented, true, "submit was intercepted");

  p.w.close();
});
