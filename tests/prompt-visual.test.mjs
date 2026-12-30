import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

/*
 * The result-first prompt detail pages.
 *
 * These assertions cover the contract the layout promises a visitor:
 *
 *   1. The example frame comes first and is captioned honestly - a real
 *      example image if one exists, otherwise generated artwork that is
 *      explicitly labelled as a placeholder rather than as prompt output.
 *   2. The complete prompt and the copy control are present.
 *   3. The instruction steps match the prompt type, without inventing a step
 *      that asks the visitor to edit placeholders on a personal-photo prompt.
 *   4. A prompt that was not opted in keeps the page it already had, so the
 *      registry and the routes cannot drift apart.
 */

const PILOT = {
  personal: [
    "character-consistency",
    "social-media-visual",
    "advertising-creative",
    "infographic-image",
  ],
  custom: ["product-photography", "food-photography", "thumbnail-design"],
};

/** A prompt deliberately left on the original layout. */
const UNCHANGED = "email-marketing-campaign";

const ALL = [...PILOT.personal, ...PILOT.custom, UNCHANGED];

/**
 * Read the built pages, waiting out any concurrent rebuild.
 *
 * `tests/prompt-artwork.test.mjs` temporarily writes an artwork override into
 * src/data/promptDiscovery.ts and runs `npm run build`, which empties and
 * repopulates dist. Node runs test files concurrently, so a read can land
 * inside that window and see a half-written dist. The whole set is therefore
 * read as one all-or-nothing operation and retried until it succeeds, rather
 * than waiting on a single sentinel file - a rebuild can start again between
 * two reads and remove a page the earlier wait had already seen.
 */
async function readBuiltPages() {
  const lastError = { value: null };

  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const pages = new Map();

      for (const slug of ALL) {
        pages.set(
          slug,
          await readFile(resolve("dist", "prompts", slug, "index.html"), "utf8"),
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

let pages = await readBuiltPages();

/** Page HTML for a slug, from the snapshot. */
function pageHtml(slug) {
  return pages.get(slug);
}

async function load(slug) {
  return { html: pageHtml(slug), doc: new JSDOM(pageHtml(slug)).window.document };
}

/** Attribute-safe selector for the ids this test generates. */

test("visual prompt pages: every pilot renders the result-first layout", async () => {
  for (const slug of [...PILOT.personal, ...PILOT.custom]) {
    const { doc } = await load(slug);

    // Exactly one h1 and one main, as the site-wide validator requires.
    assert.equal(doc.querySelectorAll("h1").length, 1, `${slug}: one h1`);
    assert.equal(doc.querySelectorAll("main").length, 1, `${slug}: one main`);

    // The example frame, the prompt panel and the copy control all exist.
    assert.ok(doc.querySelector(".pv-figure"), `${slug}: example frame`);
    assert.ok(doc.querySelector("#promptText"), `${slug}: prompt panel`);
    assert.ok(doc.querySelector("#copyPrompt"), `${slug}: copy button`);
    assert.ok(doc.querySelector("#copyMessage"), `${slug}: copy status`);

    // The frame is captioned for what it actually shows.
    const badge = doc.querySelector(".pv-figure__badge");
    assert.ok(badge, `${slug}: example frame is labelled`);
    assert.match(
      badge.textContent.trim(),
      /Example result|Example image coming soon/,
    );

    const caption = doc.querySelector(".pv-figure__caption").textContent;
    assert.ok(caption.trim().length > 40, `${slug}: caption explains the frame`);

    // The image frame sits before the prompt panel: see it, then copy it.
    const html = doc.body.innerHTML;
    assert.ok(
      html.indexOf("pv-figure") < html.indexOf("pv-prompt__panel"),
      `${slug}: example image precedes the prompt`,
    );

    // Instructions and related prompts are present and populated.
    assert.equal(
      doc.querySelectorAll(".pv-step").length,
      4,
      `${slug}: four instruction steps`,
    );
    assert.ok(
      doc.querySelectorAll(".pv-related__grid .prompt-card").length > 0,
      `${slug}: related prompts rendered`,
    );

    // Steps are mirrored in HowTo structured data.
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => node.textContent)
      .join(" ");
    assert.match(ld, /"@type":"HowTo"/, `${slug}: HowTo structured data`);
    assert.match(ld, /"@type":"BreadcrumbList"/, `${slug}: breadcrumbs`);

    // The complete prompt is in the markup, not just a preview line.
    const prompt = doc.querySelector("#promptText").textContent;
    assert.ok(prompt.length > 500, `${slug}: full prompt is present`);
  }

test("visual prompt pages: personal-photo prompts need nothing typed", async () => {
  for (const slug of PILOT.personal) {
    const { doc } = await load(slug);

    // No input fields at all: uploading a photo is the only extra step.
    assert.equal(
      doc.querySelectorAll("[data-pv-input]").length,
      0,
      `${slug}: no input fields`,
    );
    assert.equal(doc.querySelectorAll("input[type=text]").length, 0);

    // The panel says it is ready to use, and no step asks for an edit.
    assert.match(
      doc.querySelector(".pv-prompt__tag").textContent,
      /No edits needed/,
    );

    const steps = [...doc.querySelectorAll(".pv-step")].map((step) =>
      step.textContent.toLowerCase(),
    );
    assert.ok(
      steps.some((step) => step.includes("upload your own photo")),
      `${slug}: upload step present`,
    );
    assert.ok(
      steps.some((step) => step.includes("paste")),
      `${slug}: paste step present`,
    );
    for (const step of steps) {
      assert.doesNotMatch(
        step,
        /replace the placeholder|fill in the placeholder/,
        `${slug}: a personal prompt never asks the visitor to edit the prompt`,
      );
    }
  }
});

test("visual prompt pages: context prompts ask for the minimum needed", async () => {
  for (const slug of PILOT.custom) {
    const { doc } = await load(slug);

    const fields = [...doc.querySelectorAll("[data-pv-input]")];

    // A small, bounded number of fields - not a prompt editor.
    assert.ok(fields.length > 0, `${slug}: has the fields it genuinely needs`);
    assert.ok(
      fields.length <= 2,
      `${slug}: at most two fields (found ${fields.length})`,
    );

    for (const field of fields) {
      const id = field.getAttribute("id");

      // Every field is labelled, bounded and pre-filled with a working default.
      assert.ok(
        doc.querySelector(`label[for="${id}"]`),
        `${slug}: ${id} has a label`,
      );
      assert.ok(
        Number(field.getAttribute("maxlength")) > 0,
        `${slug}: ${id} has a maxlength`,
      );
      assert.ok(field.value.trim().length > 0, `${slug}: ${id} has a default`);

      // The hint explains the field in one short line.
      const hint = doc.querySelector(`.pv-field__hint`);

test("visual prompt pages: prompts that were not opted in are unchanged", async () => {
  /*
   * The layout is opt-in through `promptDisplays`. A prompt left out of the
   * registry must still render the original page, so this asserts the other
   * route keeps its original shell and gains none of the new one.
   */
  const { doc } = await load(UNCHANGED);

  assert.equal(doc.querySelectorAll("h1").length, 1);
  assert.equal(doc.querySelectorAll("main").length, 1);
  assert.ok(doc.querySelector("#promptText"), "original prompt panel kept");
  assert.equal(
    doc.querySelectorAll(".pv-figure").length,
    0,
    "no visual frame added",
  );
});
      assert.ok(hint, `${slug}: ${id} has a hint`);
      assert.ok(hint.textContent.trim().length > 10);
    }

    // The placeholder each field fills must really exist in the prompt text.
    const prompt = doc.querySelector("#promptText").textContent;
    assert.match(
      prompt,
      /\[[^\]]+\]/,
      `${slug}: prompt still contains the bracketed details to replace`,
    );
  }
});

});

test("visual prompt pages: every pilot declares an example configuration", async () => {
  /*
   * The example image has to be reproducible. A brief nobody can repeat is not
   * an example, so each pilot page states the values that go into the master
   * prompt's bracketed fields, names which values were already pre-filled and
   * which this repository added, and records the extra step that turns the
   * master prompt's written output into an actual image.
   */
  for (const slug of [...PILOT.personal, ...PILOT.custom]) {
    const { doc } = await load(slug);

    const config = doc.querySelector(".pv-config");
    assert.ok(config, `${slug}: example configuration block present`);

    // The chain from master prompt to image is stated on the page, so nobody
    // can read the sample as the direct output of the master prompt.
    const chain = config.querySelector(".pv-config__chain").textContent;
    assert.match(
      chain,
      /written.{0,30}image prompt/i,
      `${slug}: the page explains the master prompt returns written text`,
    );

    // At least one field, each labelled and each attributed.
    const rows = [...config.querySelectorAll(".pv-config__row")];
    assert.ok(rows.length > 0, `${slug}: configuration lists fields`);

    for (const row of rows) {
      const field = row.querySelector(".pv-config__field").textContent.trim();
      const value = row.querySelector(".pv-config__value").textContent.trim();
      const source = row.querySelector(".pv-config__source").textContent.trim();

      assert.ok(field.length > 0, `${slug}: field has a name`);
      assert.ok(value.length > 0, `${slug}: ${field} has a value`);
      assert.match(
        source,
        /^(Pre-filled|Added for this example)$/,
        `${slug}: ${field} states where the value came from`,
      );
    }

    // The configuration names what is sent to the image model, and the framing.
    assert.ok(
      config.querySelector(".pv-config__render p").textContent.trim().length > 20,
      `${slug}: describes what is sent to the image model`,
    );
    assert.ok(
      config.querySelector(".pv-config__format").textContent.trim().length > 0,
      `${slug}: states the framing of the example`,
    );

    // Facts and caveats must be visible wherever they exist.
    assert.ok(
      config.querySelector(".pv-config__sources"),
      `${slug}: sources and notes present`,
    );
  }
});

test("visual prompt pages: the example frame matches the configured ratio", async () => {
  /*
   * A vertical example framed 16/9 is cropped in half by `object-fit: cover`.
   * The ratio has to come from the prompt's own configuration, so this asserts
   * the ratio the page declares for each pilot is the one it renders, and that
   * the ratios are not all identical - which would mean the field was ignored.
   */
  const expected = {
    "product-photography": "4 / 5",
    "food-photography": "4 / 5",
    "thumbnail-design": "16 / 9",
    "character-consistency": "4 / 5",
    "social-media-visual": "4 / 5",
    "advertising-creative": "4 / 5",
    "infographic-image": "4 / 5",
  };

  const ratios = new Set();

  for (const [slug, ratio] of Object.entries(expected)) {
    const { doc } = await load(slug);
    const frame = doc.querySelector(".pv-figure .prompt-art");

    assert.ok(frame, `${slug}: example frame rendered`);
    assert.ok(
      (frame.getAttribute("style") ?? "").includes(ratio),
      `${slug}: frame uses the configured ratio ${ratio}`,
    );

    ratios.add(ratio);
  }

  assert.ok(
    ratios.size > 1,
    "at least one prompt must use a non-default ratio, or the field is decorative",
  );
});

test("visual prompt pages: the thumbnail example keeps No visible text", async () => {
  /*
   * `No visible text` is the registry default for this prompt and must survive
   * into the example: an example that adds a headline would contradict the
   * default the visitor is actually given.
   */
  const { doc } = await load("thumbnail-design");
  const rows = [...doc.querySelectorAll(".pv-config__row")];

  const visibleText = rows.find((row) =>
    row.querySelector(".pv-config__field").textContent.includes("VISIBLE TEXT"),
  );

  assert.ok(visibleText, "thumbnail example states the visible-text field");
  assert.match(
    visibleText.querySelector(".pv-config__value").textContent,
    /No visible text/,
    "the example keeps the pre-filled No visible text default",
  );
});

test("visual prompt pages: the food example keeps the pre-filled croissant details", async () => {
  /*
   * The dish and its appearance are pre-filled registry values, so the example
   * has to reuse them exactly - including the laminated crescent shape, which a
   * filled or glazed pastry would contradict. This also confirms the realignment
   * to a globally familiar café subject, so the primary example a visitor sees
   * is no longer the regional default the page previously shipped.
   */
  const { doc } = await load("food-photography");
  const rows = [...doc.querySelectorAll(".pv-config__row")];

  const dish = rows.find((row) =>
    row.querySelector(".pv-config__field").textContent.includes("DISH"),
  );
  const details = rows.find((row) =>
    row
      .querySelector(".pv-config__field")
      .textContent.includes("KEY FOOD DETAILS"),
  );

  assert.ok(dish && details, "food example states dish and details");

  const dishText = dish.querySelector(".pv-config__value").textContent;
  assert.match(dishText, /a butter croissant with a flat white coffee/);
  assert.equal(
    dish.querySelector(".pv-config__source").textContent.trim(),
    "Pre-filled",
    "the dish is a pre-filled registry value",
  );

  const detailText = details.querySelector(".pv-config__value").textContent;
  for (const fragment of [
    "golden-brown laminated croissant",
    "visible flaky layers",
    "flat white",
    "microfoam",
  ]) {
    assert.ok(
      detailText.includes(fragment),
      `food example preserves "${fragment}"`,
    );
  }

  /*
   * The pre-filled value itself must describe the laminated pastry and never a
   * filled or glazed one. The field's note is checked separately below, because
   * that note legitimately names the wrong shape as an explicit guard against
   * the substitution - matching it here would flag the guard as the mistake.
   */
  const detailValue = details.querySelector(".pv-config__value").childNodes[0]
    .textContent;

  assert.doesNotMatch(
    detailValue,
    /filled or glazed pastry/i,
    "the pre-filled value must not substitute a filled or glazed pastry",
  );

  // The guard itself must be present, so the constraint is stated on the page.
  assert.match(
    details.querySelector(".pv-config__note").textContent,
    /not a filled or glazed pastry/i,
    "the example states that a filled or glazed pastry is wrong",
  );
});

test("visual prompt pages: the regional secondary example is retained in the data", async () => {
  /*
   * The brief asks that a regional example stay in the library without
   * dominating it. The Sri Lankan pol cake case is kept as `secondaryExample`
   * on the food route: documented and reproducible, but deliberately not the
   * rendered `example`, so the visible default stays internationally familiar.
   *
   * `secondaryExample` is not rendered anywhere, so there is no HTML to read.
   * The registry source is read as text instead of imported, because the module
   * uses an extensionless TypeScript import that Node's ESM resolver does not
   * follow - the same reason `prompt-library.test.mjs` reads built output
   * rather than importing the data.
   */
  const source = await readFile(
    resolve("src", "data", "promptDiscovery.ts"),
    "utf8",
  );

  const food = source.slice(
    source.indexOf('"/prompts/food-photography/"'),
    source.indexOf('"/prompts/thumbnail-design/"'),
  );

  assert.ok(food.length > 0, "the food route block is present");

  const secondary = food.slice(food.indexOf("secondaryExample:"));
  assert.ok(
    secondary.length > 0 && secondary.startsWith("secondaryExample:"),
    "the food route keeps a secondary example",
  );

  assert.match(
    secondary,
    /subject:\s*\n?\s*"Sri Lankan pol cake cut into low rectangular squares/,
    "the secondary example is the regional pol cake case",
  );
  assert.match(
    secondary,
    /traditional Sri Lankan pol cake \(coconut cake\)/,
    "the secondary example keeps its reproducible dish value",
  );
  assert.match(
    secondary,
    /low rectangular squares with a dense moist golden-brown coconut crumb/,
    "the secondary example keeps its preserving detail",
  );

  /*
   * The rendered primary example must not be the regional one, so the two are
   * checked to be genuinely different subjects.
   */
  const primary = food.slice(0, food.indexOf("secondaryExample:"));
  assert.match(
    primary,
    /a butter croissant with a flat white coffee/,
    "the rendered primary example is the global croissant case",
  );
  assert.doesNotMatch(
    primary,
    /Sri Lankan|kithul/i,
    "the rendered primary example stays internationally familiar",
  );
});

test("visual prompt pages: the infographic example invents no numbers", async () => {
  /*
   * The brief forbids inventing numbers or factual claims. The example states
   * a process as steps, so no quantity, temperature, duration or yield is
   * needed - and none may appear.
   */
  const { doc } = await load("infographic-image");
  const config = doc.querySelector(".pv-config");
  const rows = [...config.querySelectorAll(".pv-config__row")];

  const numbers = rows.find((row) =>
    row
      .querySelector(".pv-config__field")
      .textContent.includes("MANDATORY NUMBERS"),
  );
  assert.ok(numbers, "infographic example states the mandatory-numbers field");
  assert.match(
    numbers.querySelector(".pv-config__value").textContent,
    /none/i,
    "the mandatory-numbers value is explicitly none",
  );

  /*
   * No field may recite a measurement. Percentages, temperatures, durations
   * and yields are the specific shapes the brief calls out, and the process
   * text is written without any of them.
   */
  const allValues = rows
    .map((row) => row.querySelector(".pv-config__value").textContent)
    .join(" ");

  assert.doesNotMatch(
    allValues,
    /\d+\s*(?:%|percent|degrees?|°|hours?|minutes?|days?|weeks?)/i,
    "no measurement is invented for the infographic",
  );

  // The verification notes are shown, so a reader can check the claims.
  assert.ok(
    config.querySelector(".pv-config__sources"),
    "infographic example lists its sources",
  );
  assert.ok(
    config.querySelectorAll(".pv-config__sources li").length >= 2,
    "infographic example cites more than one source note",
  );
});

function byId(doc, id) {
  return doc.querySelector(`[id="${id}"]`);
}
