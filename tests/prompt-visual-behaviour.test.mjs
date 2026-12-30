import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

/*
 * Behaviour of the copy control on a result-first prompt page.
 *
 * The failure this guards against is a runtime one that markup assertions
 * cannot see: the clipboard write must send the complete prompt that is
 * currently displayed, including a value the visitor replaced in a custom
 * prompt's field. It also covers the fallback path, because
 * `navigator.clipboard` needs a secure context and is unavailable over plain
 * http.
 *
 * Astro inlines the component script into the page as a module, so the built
 * HTML itself is the source under test - no bundler resolution is simulated.
 */

const CUSTOM = "food-photography";
const PERSONAL = "character-consistency";

/*
 * The built pages are read once, at module load, and every test works from
 * that snapshot.
 *
 * `tests/prompt-artwork.test.mjs` temporarily writes an override into
 * src/data/promptDiscovery.ts and calls `npm run build`, which empties and
 * repopulates dist. Node runs test files concurrently, so a read can land in
 * that window and see a half-written dist. Waiting for the pages to exist
 * before reading avoids it.
 */
async function readBuiltPages() {
  const slugs = [CUSTOM, PERSONAL, "product-photography", "thumbnail-design"];
  const lastError = { value: null };

  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const pages = {};

      for (const slug of slugs) {
        pages[slug] = await readFile(
          resolve("dist", "prompts", slug, "index.html"),
          "utf8",
        );
      }

      return pages;
    } catch (error) {
      lastError.value = error;
      await new Promise((done) => setTimeout(done, 500));
    }
  }

  throw lastError.value ?? new Error("built pages never became readable");
}

const pages = await readBuiltPages();

/** Page HTML for a slug from the load-time snapshot. */
function loadPage(slug) {
  return pages[slug];
}
/** The inline module that wires the prompt controls, if present. */
function componentScript(html) {
  for (const match of html.matchAll(
    /<script type="module">([\s\S]*?)<\/script>/g,
  )) {
    if (match[1].includes("pv-prompt")) return match[1];
  }
  return null;
}

/** Build a DOM for the page with the clipboard stubbed as requested. */
function setup(html, { clipboard = true } = {}) {
  const dom = new JSDOM(html, { runScripts: "outside-only" });
  const { window } = dom;
  const writes = [];

  Object.defineProperty(window.navigator, "clipboard", {
    configurable: true,
    value: clipboard
      ? { writeText: async (value) => writes.push(value) }
      : undefined,
  });

  return { window, writes };

test("copy control: the built page ships the script that wires it", async () => {
  /*
   * A missing script is silent in the built HTML: the button renders and looks
   * correct but does nothing. This asserts the script really made it through
   * the build for both prompt kinds.
   */
  for (const slug of [CUSTOM, PERSONAL]) {
    const html = await loadPage(slug);
    const script = componentScript(html);

    assert.ok(script, `${slug}: the prompt control script is in the page`);
    assert.match(script, /copyPrompt/, `${slug}: script targets the copy button`);
    assert.match(script, /clipboard/, `${slug}: script writes to the clipboard`);
  }
});

test("copy control: copies the complete prompt shown in the panel", async () => {
  const html = await loadPage(CUSTOM);
  const { window, writes } = setup(html);

  window.eval(componentScript(html));

  const panel = window.document.querySelector("#promptText").textContent;
  const button = window.document.querySelector("#copyPrompt");

  button.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  await new Promise((done) => setTimeout(done, 0));

  assert.equal(writes.length, 1, "clipboard written exactly once");
  assert.equal(writes[0], panel, "the clipboard holds exactly the panel text");

  // A truncated excerpt would fail this: the prompt is long and structured.
  assert.ok(writes[0].length > 1000, "the whole prompt was copied");
  assert.match(writes[0], /RESPONSE REQUIREMENTS/, "the prompt reaches its end");

  // The visitor is told what happened.
  assert.match(
    window.document.querySelector("#copyMessage").textContent,
    /copied/i,
  );
});

test("copy control: a replaced field is copied, in the right placeholder", async () => {
  const html = await loadPage(CUSTOM);
  const { window, writes } = setup(html);

  window.eval(componentScript(html));

  const doc = window.document;
  const field = doc.querySelector('[data-pv-input="dish"]');

  field.value = "a plate of Sri Lankan egg hoppers";
  field.dispatchEvent(new window.Event("input", { bubbles: true }));

  const updated = doc.querySelector("#promptText").textContent;

  // The value replaces its own placeholder, and only that placeholder.
  assert.match(updated, /a plate of Sri Lankan egg hoppers/);
  assert.doesNotMatch(updated, /\[Describe the food or beverage\.\]/);

  // Unrelated placeholders are untouched.
  assert.match(updated, /\[Example: overhead, 45-degree angle, eye level, close-up, macro\.\]/);

  doc
    .querySelector("#copyPrompt")
    .dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  await new Promise((done) => setTimeout(done, 0));

  assert.equal(writes[0], updated, "clipboard holds the edited prompt");
});

test("copy control: emptying a field keeps the default already in the prompt", async () => {
  /*
   * Clearing a field must not leave an empty gap or delete the placeholder -
   * the prompt has to stay usable, because the visitor may simply prefer the
   * example left in it.
   */
  const html = await loadPage(CUSTOM);
  const { window } = setup(html);

  window.eval(componentScript(html));

  const doc = window.document;
  const field = doc.querySelector('[data-pv-input="dish"]');
  const before = doc.querySelector("#promptText").textContent;

  field.value = "";
  field.dispatchEvent(new window.Event("input", { bubbles: true }));

  assert.equal(
    doc.querySelector("#promptText").textContent,
    before,
    "an empty field leaves the prompt exactly as it was",
  );
});

test("copy control: without a clipboard it selects the prompt and says so", async () => {
  const html = await loadPage(CUSTOM);
  const { window, writes } = setup(html, { clipboard: false });

  window.eval(componentScript(html));

  const doc = window.document;
  doc
    .querySelector("#copyPrompt")
    .dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  await new Promise((done) => setTimeout(done, 0));

  assert.equal(writes.length, 0, "nothing was written to a missing clipboard");

  const message = doc.querySelector("#copyMessage").textContent;
  assert.match(message, /Ctrl\+C|Cmd\+C/, "the visitor is told how to copy");
  assert.equal(
    doc.querySelector("#copyMessage").dataset.state,
    "error",
    "the failure is announced as a failure",
  );

  // The prompt is left selected so the manual copy is one keystroke away.
  assert.ok(
    window.getSelection().toString().length > 1000,
    "the prompt text is selected for manual copying",
  );
});

}
