import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, writeFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { execFile } from "node:child_process";
import { JSDOM } from "jsdom";

/*
 * Artwork override contract.
 *
 * A prompt may point at a real photograph through `promptArtwork` in
 * src/data/promptDiscovery.ts. Two things must hold:
 *
 *   1. A prompt WITH an override renders that photograph.
 *   2. A prompt WITHOUT one keeps the deterministic CSS artwork, which must
 *      still be a complete composition - not an empty frame.
 *
 * Both are asserted against the real build. The override case writes a
 * temporary entry into the data file, rebuilds, measures, then restores the
 * file exactly, so the test proves the documented "add an image later"
 * workflow rather than a copy of it.
 *
 * The other built-output tests also expect `npm run build` to have run.
 * This file rebuilds for itself because it mutates source mid-run.
 */

const DATA = resolve("src", "data", "promptDiscovery.ts");
const TARGET_HREF = "/prompts/product-photography/";
const IMAGE = "/og-default.png";

/**
 * Rebuild so the built output matches the current source.
 *
 * `npm` resolves to a `.cmd` shim on Windows, which Node will only spawn
 * through a shell. The command is a single fixed literal with nothing
 * interpolated, so no caller-supplied value can reach the shell - which is the
 * reason `shell: true` is safe here and why it is passed as one string rather
 * than as `shell: true` plus an argument array.
 */
function rebuild() {
  return new Promise((done, fail) => {
    execFile(
      "npm run build",
      { shell: true, windowsHide: true, maxBuffer: 32 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          fail(new Error(`build failed: ${stderr || stdout || error.message}`));
          return;
        }
        done(stdout);
      },
    );
  });
}

/** Wrap the map body so the temporary entry is trivial to splice out again. */
function withOverride(source, entry) {
  const anchor =
    "export const promptArtwork: Record<string, PromptArtworkOverride> = {";
  assert.ok(source.includes(anchor), "promptArtwork anchor present");
  return source.replace(anchor, `${anchor}${entry}`);
}

/** Read a built page as a DOM document. */
async function load(...parts) {
  const html = await readFile(resolve("dist", ...parts), "utf8");
  return new JSDOM(html).window.document;
}


test("artwork: a prompt with an image override renders that photograph", async () => {
  const original = await readFile(DATA, "utf8");

  try {
    await writeFile(
      DATA,
      withOverride(
        original,
        `\n  "${TARGET_HREF}": {\n    image: "${IMAGE}",\n` +
          `    imageAlt: "Temporary override for the artwork test.",\n  },`,
      ),
    );

    await rebuild();

    // The card in the library grid must use the photograph, not the artwork.
    const library = await load("prompts", "index.html");
    const photo = library.querySelector(
      `[data-prompt-cell] a[href="${TARGET_HREF}"] img.prompt-art--photo`,
    );
    assert.ok(photo, "overridden prompt renders an img.prompt-art--photo");
    assert.equal(photo.getAttribute("src"), IMAGE);
    assert.equal(
      photo.getAttribute("alt"),
      "Temporary override for the artwork test.",
      "imageAlt is used verbatim as the alt text",
    );
    assert.equal(photo.getAttribute("loading"), "lazy");

    // The generated layers must be gone from that card, not merely covered.
    const cell = [...library.querySelectorAll("[data-prompt-cell]")].find(
      (node) => node.querySelector(`a[href="${TARGET_HREF}"]`),
    );
    assert.ok(cell, "overridden card found in the grid");
    assert.equal(
      cell.querySelectorAll("div.prompt-art").length,
      0,
      "no generated artwork alongside the photograph",
    );
    assert.equal(cell.querySelectorAll(".prompt-art__caption").length, 0);

    // The override reaches the category hub too, through PromptCategoryPage.
    const hub = await load("prompts", "image-generation", "index.html");
    assert.ok(
      hub.querySelector(`a[href="${TARGET_HREF}"] img.prompt-art--photo`),
      "hub renders the overridden photograph",
    );
  } finally {
    // Restore the data file byte-for-byte even if an assertion failed.
    await writeFile(DATA, original);
  }

  assert.equal(
    await readFile(DATA, "utf8"),
    original,
    "data file restored exactly",
  );
});

test("artwork: image-less prompts keep a complete generated composition", async () => {
  /*
   * The shipped library has no overrides, so rebuild from the restored source
   * and assert the generated artwork is intact for every prompt.
   */
  await rebuild();

  const library = await load("prompts", "index.html");
  const cells = [...library.querySelectorAll("[data-prompt-cell]")];
  assert.ok(cells.length > 0, "library rendered cards");

  let overridden = 0;

  for (const cell of cells) {
    const photo = cell.querySelector("img.prompt-art--photo");
    const art = cell.querySelector("div.prompt-art");

    if (photo) {
      // Only a prompt that really has an override may show a photograph.
      overridden += 1;
      assert.ok(photo.getAttribute("src"), "photo has a src");
      assert.ok(
        (photo.getAttribute("alt") ?? "").length > 0,
        "photo has alt text",
      );
      continue;
    }

    // Every other prompt must keep the CSS artwork.
    assert.ok(art, "image-less prompt keeps generated artwork");
    assert.equal(art.getAttribute("role"), "img");
    assert.ok(
      (art.getAttribute("aria-label") ?? "").length > 0,
      "generated artwork is labelled for assistive tech",
    );

    // A complete composition: motif shapes, wash, grain and caption.
    const motif = art.querySelector(".prompt-art__motif");
    assert.ok(motif, "motif layer present");
    assert.ok(
      motif.children.length > 0,
      `motif has shapes (data-art=${art.getAttribute("data-art")})`,
    );
    assert.ok(art.querySelector(".prompt-art__wash"), "wash layer present");
    assert.ok(art.querySelector(".prompt-art__grain"), "grain layer present");
    assert.ok(art.querySelector(".prompt-art__caption"), "caption present");

    // Colour and composition are seeded from the prompt, never empty.
    assert.match(art.getAttribute("style") ?? "", /--art-hue:\s*\d+/);
    assert.ok(art.getAttribute("data-art"), "composition named");
  }

  assert.equal(overridden, 0, "no prompt is overridden in the shipped library");
});

test("artwork: the override stylesheet frames a photograph like the artwork", async () => {
  // The build emits several stylesheets; find the one holding the global
  // bundle and read the override rule out of it.
  const dir = resolve("dist", "_astro");
  const files = (await readdir(dir)).filter((name) => name.endsWith(".css"));
  assert.ok(files.length > 0, "stylesheets built");

  let body = null;
  for (const name of files) {
    const css = await readFile(resolve(dir, name), "utf8");
    const start = css.indexOf(".prompt-art--photo");
    if (start === -1) continue;
    body = css.slice(start, css.indexOf("}", start));
    break;
  }

  assert.ok(body, ".prompt-art--photo rule built");

  // Without these the <img> would render at its intrinsic size instead of
  // filling the frame the generated artwork occupies.
  assert.match(body, /display:\s*block/);
  assert.match(body, /object-fit:\s*cover/);
});

/*
 * The missing-asset guard.
 *
 * The comment above `promptArtwork` in src/data/promptDiscovery.ts used to
 * claim that `npm run validate` fails for an entry whose file is missing from
 * public/. It does not, and it cannot: the validator's link walker inspects
 * URLs found in the built HTML, and a URL that points at a file nobody ever
 * committed is still perfectly well-formed. A configured override would ship
 * as a broken image and the whole suite would stay green.
 *
 * This test is the guard that claim was describing. It reads the registry out
 * of the source, so it also runs when the map is empty - which is the case
 * today. A regression is only possible once someone adds an entry, and this
 * fails the build at exactly that moment.
 */

/** Every `image:` value in the promptArtwork map, in source order. */
function configuredImages(source) {
  const start = source.indexOf(
    "export const promptArtwork: Record<string, PromptArtworkOverride> = {",
  );
  assert.ok(start !== -1, "promptArtwork map found");

  // The map body ends at the first line that closes it at column zero.
  const body = source.slice(start);
  const end = body.search(/\n\};/);
  assert.ok(end !== -1, "promptArtwork map terminator found");

  const images = [];

  /*
   * Only the map body is scanned, so the commented-out example above the map
   * cannot be mistaken for a real entry. `image:` is matched wherever it
   * appears in the body - indented over several lines, or written inline on
   * one line - because both are valid ways to declare an override and both
   * must be checked.
   */
  for (const match of body.slice(0, end).matchAll(/\bimage:\s*"([^"]+)"/g)) {
    images.push(match[1]);
  }

  return images;
}

test("artwork: every configured override points at a file that exists", async () => {
  const source = await readFile(DATA, "utf8");
  const images = configuredImages(source);

  for (const url of images) {
    // The registry stores public URLs, so the file it names is under public/.
    assert.match(
      url,
      /^\//,
      `override image must be a root-relative public URL: ${url}`,
    );

    const file = resolve("public", url.replace(/^\//, ""));
    let size = null;
    try {
      size = (await stat(file)).size;
    } catch {
      size = null;
    }

    assert.ok(
      size !== null && size > 0,
      `promptArtwork points at ${url}, but ${file} is missing or empty. ` +
        `A configured override must resolve to a committed file under public/.`,
    );
  }

  // The guard must be capable of failing, not merely vacuous. Prove it by
  // running the same check against a path that is certain not to exist.
  let caught = false;
  try {
    await stat(resolve("public", "__kriyano-missing-asset-guard-probe__.jpg"));
  } catch {
    caught = true;
  }
  assert.ok(
    caught,
    "the missing-file check must actually throw, or the guard proves nothing",
  );
});
