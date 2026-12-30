import { promptLibrary, type PromptLibraryItem } from "./promptLibrary";

/* =========================================================================
 * KRIYANO prompt discovery data
 *
 * This module is the single source of truth for the visual-first prompt
 * surfaces: the homepage, the /prompts/ library, category hubs and the
 * related-prompt blocks on individual prompt pages.
 *
 * Everything here is derived from the existing `promptLibrary` records so the
 * library stays the one place prompts are defined. Nothing in this file claims
 * popularity, ratings, view counts or engagement - curated groups are labelled
 * "Editor's picks" or "Featured" because no usage data source exists.
 *
 * This module also holds two review registries that opt a route into extra
 * presentation, both keyed by route so a page and its data can never drift:
 * `promptArtwork` (a real photograph instead of the generated artwork) and
 * `promptDisplays` (the result-first layout, its optional inputs, its example
 * configuration and its frame ratio). Neither changes the master prompt.
 * ========================================================================= */

/**
 * Optional artwork override for a prompt.
 *
 * When `image` points at a real file committed under `public/`, the card and
 * the prompt-page preview render that image instead of the generated CSS
 * artwork. Leaving it undefined keeps the deterministic artwork, so real
 * photography can be added one prompt at a time with no code change.
 *
 * Adding a real example is a data change and nothing else:
 *
 *   "/prompts/product-photography/": {
 *     image: "/prompts/product-photography/example.jpg",
 *     imageAlt: "Matte black coffee bag on a dark counter in warm studio light.",
 *   },
 *
 * The entry above is documentation, not a shipped override, which is why it
 * lives in this comment rather than in the map: it names a file that does not
 * exist yet, and the guard in tests/prompt-artwork.test.mjs fails for any
 * entry in `promptArtwork` whose file is missing from `public/`.
 *
 * `npm run validate` does NOT catch that on its own, and cannot: its link
 * walker only resolves URLs found in the built HTML, and an override pointing
 * at a file nobody committed is still a well-formed URL. The test is the
 * guard. Run the tests before merging an override.
 */
export interface PromptArtworkOverride {
  image?: string;
  imageAlt?: string;
}

export const promptArtwork: Record<string, PromptArtworkOverride> = {
  /*
   * No prompt has a real example image yet.
   *
   * Photos taken by a stock service are deliberately not used here. The brief
   * for these pages is that the image must be the actual output of the prompt
   * on that page, so an unrelated photo would misrepresent what the prompt
   * produces. Every prompt therefore renders the generated artwork for now.
   *
   * Add an entry in the shape documented on `PromptArtworkOverride` above.
   */
};

/* =========================================================================
 * VISUAL PROMPT DISPLAY
 *
 * The extra presentation a prompt detail page can opt into: the result-first
 * layout, and the small number of inputs a context-dependent prompt needs.
 *
 * This is deliberately a small registry rather than a field on every record.
 * Only prompts that have been reviewed for this treatment appear here, so the
 * remaining routes keep the layout they already had and nothing changes for
 * them. Adding a prompt is one entry.
 * ========================================================================= */

/** One optional input a context-dependent prompt needs, e.g. a brand name. */
export interface PromptInput {
  /** Stable id used for the input, its label and its stored value. */
  id: string;
  label: string;
  /** One short line explaining what to type, not how the prompt works. */
  hint: string;
  placeholder: string;
  /** Hard character ceiling, enforced by `maxlength` and by the script. */
  max: number;
  /** Pre-filled value used when the visitor changes nothing. */
  defaultValue: string;
}

export interface PromptDisplay {
  /** "personal" recreates a photo; "custom" needs a small amount of input. */
  kind: "personal" | "custom";
  /** Short promise shown under the h1 - what the visitor gets. */
  summary: string;
  /** The instruction steps, identical shape to the existing `steps` prop. */
  steps: { title: string; description: string }[];
  /** Heading for the prompt panel, e.g. "Copy the full prompt". */
  panelTitle: string;
  /** One line telling the visitor what the panel below contains. */
  panelNote: string;
  /**
   * Inputs for a "custom" prompt. Empty for "personal" prompts, which work
   * from the uploaded photo and need nothing typed.
   */
  inputs?: PromptInput[];
  /**
   * The frame ratio for this prompt's example, as a CSS ratio, e.g. "4 / 5".
   *
   * Optional and per-prompt: a vertical food photograph framed 16/9 would be
   * cropped in half by `object-fit: cover`, so the ratio has to be declared
   * next to the example it describes. Defaults to "16 / 9", which is what the
   * layout used before this field existed, so every route without an entry
   * keeps the frame it already had.
   */
  exampleRatio?: string;
  /**
   * The configuration the example image illustrates. Required for the pilot
   * prompts; see `PromptExample`.
   */
  example?: PromptExample;
  /**
   * A second, verified configuration for the same prompt, documented but not
   * rendered.
   *
   * Held here so a regional worked case can stay in the library without
   * becoming the default. `example` is the configuration that maps to the
   * displayed sample and to the pre-filled `inputs`; `secondaryExample` is an
   * alternative that must be applied deliberately. Food photography uses it to
   * keep one Sri Lankan dish available while the primary example stays
   * globally familiar.
   */
  secondaryExample?: PromptExample;
}

/* =========================================================================
 * EXAMPLE CONFIGURATIONS
 *
 * Two facts shape this data, and both matter before anyone generates an asset.
 *
 * 1. THE MASTER PROMPTS ARE META-PROMPTS.
 *    Each one instructs a text model to WRITE an image prompt. It does not
 *    produce an image itself. The real workflow is therefore three steps:
 *
 *      a. copy the Kriyano master prompt
 *      b. run it to get a written image-generation prompt
 *      c. send that written prompt to an image model
 *
 *    The configuration below describes step (b) - what gets filled into the
 *    master prompt's bracketed fields - so anyone can reproduce steps (b) and
 *    (c) and land on the same image. The example must never be presented as if
 *    the master prompt output it directly. That is why `renders` carries the
 *    extra step (b) to (c) input, and `note` spells the chain out on the page.
 *
 * 2. VALUES COME FROM TWO DIFFERENT PLACES.
 *    `source: "registry"` records a value read out of the `promptDisplays`
 *    entry for that route - what the visitor can see for themselves in the
 *    inputs panel, and what the page's own `example` object is deliberately
 *    kept separate from. `source: "proposed"` is a value this repository
 *    proposes so the sample has a defined subject instead of an ambiguous one.
 *    The distinction is surfaced on the page, so the sample never hides which
 *    details were already shipped and which were chosen for the example.
 * ========================================================================= */

/** What a configuration value is, and where it came from. */
export interface PromptExampleField {
  /** The master prompt's bracketed label this value fills, without brackets. */
  field: string;
  /** The exact text that goes into that field. */
  value: string;
  /**
   * "registry" - already pre-filled in this route's `promptDisplays` inputs.
   * "proposed" - added by this repository for the example; the visitor may see
   * an empty or bracketed field in the prompt itself.
   */
  source: "registry" | "proposed";
  /** Optional one-line reason, used where a choice needs justifying. */
  note?: string;
}

export interface PromptExample {
  /** One line naming what the sample depicts. */
  subject: string;
  /** The values that make the subject reproducible. */
  fields: PromptExampleField[];
  /**
   * Step (c) input: what is sent to the image model once step (b) has produced
   * a written prompt from the fields above. For prompts that work from an
   * uploaded photo, this says which reference is used and what must not change.
   */
  renders: string;
  /** The framing the fields already specify, stated for the asset brief. */
  format: string;
  /** Where the facts in a data-led example come from. Required for those. */
  sources?: string[];
  /** Optional honesty caveat shown with the configuration on the page. */
  note?: string;
}

type PromptStep = { title: string; description: string };

const PERSONAL_STEPS: PromptStep[] = [
  {
    title: "Copy the prompt",
    description:
      "The prompt already contains the composition, lighting, styling, background, quality and aspect ratio. There is nothing to edit.",
  },
  {
    title: "Open ChatGPT or another image AI",
    description:
      "Any tool that accepts an uploaded photo plus a written instruction works, including Gemini and other image-generation assistants.",
  },
  {
    title: "Upload your own photo",
    description:
      "Choose the photo you want restyled. A clear, well-lit photo of the person gives the most faithful result.",
  },
  {
    title: "Paste the prompt and generate",
    description:
      "Send the photo and the prompt together. The prompt tells the model to use your photo as the identity reference and keep the person recognisable.",
  },
];

const CUSTOM_STEPS: PromptStep[] = [
  {
    title: "Copy the prompt",
    description:
      "Copy the full prompt, then replace only the small number of details listed on this page. Everything else is already written.",
  },
  {
    title: "Open ChatGPT or another image AI",
    description:
      "Any assistant that can generate images works, including Gemini and other text-to-image tools.",
  },
  {
    title: "Fill in your own details",
    description:
      "Swap in your product, brand or topic. The defaults shown here are real examples you can start from or replace.",
  },
  {
    title: "Paste the prompt and generate",
    description:
      "Send the finished prompt. Keep the composition, lighting and formatting instructions exactly as written.",
  },
];

/*
 * Reviewed prompts, keyed by route. Each entry has been checked against its own
 * master prompt, so the page and the prompt agree about what the visitor has to
 * do - the emphasis below is the same emphasis the prompt itself uses.
 */
export const promptDisplays: Record<string, PromptDisplay> = {
  "/prompts/product-photography/": {
    kind: "custom",
    summary:
      "A commercial product shot with the lighting, composition and framing already specified. Add your product and generate.",
    steps: CUSTOM_STEPS,
    panelTitle: "Copy the full product prompt",
    panelNote:
      "Add your product and a short description of it. The lighting, composition, background and format instructions are already written.",
    exampleRatio: "4 / 5",
    example: {
      subject:
        "Matte black coffee bag, vertical commercial pack shot with room for copy.",
      fields: [
        {
          field: "PRODUCT",
          value: "a matte black 250 g dark-roast coffee bag",
          source: "registry",
          note: "Pre-filled in the Product field above.",
        },
        {
          field: "PRODUCT DETAILS TO PRESERVE",
          value:
            "matte black stand-up pouch, subtle debossed texture, flat bottom gusset, true product proportions",
          source: "registry",
          note: "Pre-filled in the Details to preserve field above.",
        },
        {
          field: "IMAGE PURPOSE",
          value: "advertising creative for paid social placements",
          source: "proposed",
        },
        {
          field: "TARGET AUDIENCE",
          value:
            "shoppers looking for freshly roasted specialty coffee beans",
          source: "proposed",
        },
        {
          field: "VISUAL STYLE",
          value: "premium commercial product photography",
          source: "proposed",
        },
        {
          field: "SCENE / ENVIRONMENT",
          value:
            "a dark wooden café counter with a few roasted coffee beans beside the bag, nothing else in frame",
          source: "proposed",
        },
        {
          field: "BACKGROUND",
          value:
            "deep walnut brown surface falling into soft shadow, no props, no packaging, no invented branding",
          source: "proposed",
        },
        {
          field: "COMPOSITION",
          value:
            "the bag upright and slightly right of centre, occupying roughly two thirds of the frame height, with clean empty space in the upper left for advertising copy and a shallow contact shadow beneath it",
          source: "proposed",
        },
        {
          field: "LIGHTING",
          value:
            "warm directional studio light from the upper right, single soft key, controlled highlights on the matte surface and a natural shadow falling to the lower left",
          source: "proposed",
        },
        {
          field: "CAMERA / LENS FEEL",
          value:
            "front three-quarter view from slightly below the label line, 85mm commercial perspective, shallow depth of field, front panel fully sharp",
          source: "proposed",
        },
        {
          field: "COLOUR DIRECTION",
          value:
            "matte black, deep brown and warm cream with restrained warm highlights and no competing accent colour",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO / FORMAT",
          value: "vertical 4:5",
          source: "proposed",
          note: "The frame ratio this page renders is 4 / 5, so the asset is not cropped.",
        },
        {
          field: "TEXT SPACE",
          value:
            "reserve clean negative space in the upper left for headline and pricing copy, and generate no text",
          source: "proposed",
        },
        {
          field: "SPECIAL REQUIREMENTS",
          value:
            "no reference image is supplied, so preserve the label panel as plain unreadable product styling and do not invent brand names or claims",
          source: "proposed",
        },
        {
          field: "AVOID",
          value:
            "invented logos, readable label text, duplicate bags, extra props, harsh shadows, glossy plastic-looking packaging, watermark, distorted pouch perspective",
          source: "proposed",
        },
      ],
      renders:
        "The master prompt returns a written image prompt. Send that text to an image model with no image input.",
      format:
        "Vertical 4:5. Bag upright slightly right of centre, front panel facing camera." +
        " Clean copy space in the upper left for a headline.",
      sources: [
        "Own configuration. The product and its preservation details are the values already pre-filled in this page's inputs.",
      ],
    },
    inputs: [
      {
        id: "product",
        label: "Product",
        hint: "What are you photographing? One or two words is enough.",
        placeholder: "e.g. matte black coffee bag",
        max: 80,
        defaultValue: "a matte black 250 g dark-roast coffee bag",
      },
      {
        id: "details",
        label: "Details to preserve",
        hint: "Colour, material, label or shape that must stay accurate.",
        placeholder: "e.g. matte black pouch, debossed texture",
        max: 160,
        defaultValue:
          "matte black stand-up pouch, subtle debossed texture, flat bottom gusset, true product proportions",
      },
    ],
  },

  "/prompts/food-photography/": {
    kind: "custom",
    summary:
      "An appetising food photograph with the camera, lighting, styling and texture direction already written. Name the dish and generate.",
    steps: CUSTOM_STEPS,
    panelTitle: "Copy the full food prompt",
    panelNote:
      "Name the dish and describe what makes it look appetising. The camera angle, lighting, styling and freshness cues are already written.",
    exampleRatio: "4 / 5",
    example: {
      subject:
        "Café-style butter croissant and flat white on a light table, warm daylight, tight hero framing.",
      fields: [
        {
          field: "DISH / FOOD",
          value: "a butter croissant with a flat white coffee",
          source: "registry",
          note: "Pre-filled in the Dish field above.",
        },
        {
          field: "KEY FOOD DETAILS TO PRESERVE",
          value:
            "a deep golden-brown laminated croissant with visible flaky layers and a slightly darker curled edge, beside a flat white with a thin even microfoam and a clean unbroken crema",
          source: "registry",
          note:
            "Pre-filled in the Food details field above. The croissant is crescent-shaped with distinct layers - not a filled or glazed pastry.",
        },
        {
          field: "CUISINE / STYLE",
          value: "everyday café-style baking, served the way it is handed over a counter",
          source: "proposed",
        },
        {
          field: "SERVING STYLE",
          value:
            "the croissant resting whole on a small off-white ceramic plate and the flat white in a plain cup beside it",
          source: "proposed",
        },
        {
          field: "SCENE / ENVIRONMENT",
          value:
            "a light oak café table beside the saucer, with nothing else competing for attention",
          source: "proposed",
        },
        {
          field: "MOOD",
          value: "warm, unhurried and appetising without looking staged",
          source: "proposed",
        },
        {
          field: "CAMERA ANGLE",
          value:
            "45-degree three-quarter angle, close enough that the flaky croissant layers and the microfoam surface are clearly readable",
          source: "proposed",
        },
        {
          field: "FRAMING",
          value:
            "tight hero shot with the plate filling most of the frame and a narrow band of table visible around it",
          source: "proposed",
        },
        {
          field: "LIGHTING",
          value:
            "soft warm window light from the left with gentle fill, natural falloff and no studio flash look",
          source: "proposed",
        },
        {
          field: "BACKGROUND",
          value:
            "light oak grain, softly out of focus, with one folded linen napkin at the frame edge",
          source: "proposed",
        },
        {
          field: "FOOD STYLING",
          value:
            "the croissant left whole with one flake loosened beside it, a few pastry crumbs on the plate, the cup handle turned to the right, no icing sugar dusting and no added garnish",
          source: "proposed",
        },
        {
          field: "TEXTURE EMPHASIS",
          value:
            "the crisp shattering outer layers of the croissant, its soft open interior showing at the loosened flake, and the fine even bubbles in the microfoam",
          source: "proposed",
        },
        {
          field: "FRESHNESS CUES",
          value: "a fresh flake fallen from the croissant and a fine sheen on the coffee crema",
          source: "proposed",
        },
        {
          field: "COLOUR DIRECTION",
          value:
            "golden brown, warm cream and soft white against light oak, warm overall with no cool cast",
          source: "proposed",
        },
        {
          field: "DEPTH OF FIELD",
          value:
            "shallow, with the croissant and the cup rim fully sharp and the table falling away quickly",
          source: "proposed",
        },
        {
          field: "LENS / PHOTOGRAPHIC FEEL",
          value: "50mm food photography, eye-level with the plate, handheld naturalism",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "vertical 4:5",
          source: "proposed",
          note: "The frame ratio this page renders is 4 / 5, so the asset is not cropped.",
        },
        {
          field: "IMAGE PURPOSE",
          value: "Instagram feed post and café menu image",
          source: "proposed",
        },
        {
          field: "TEXT / LOGO REQUIREMENTS",
          value: "no text, no logo, no watermark",
          source: "proposed",
        },
        {
          field: "REFERENCE REQUIREMENTS",
          value:
            "no reference image is supplied, so the written shape and texture details above are the only source of truth for the pastry",
          source: "proposed",
        },
        {
          field: "NEGATIVE CONSTRAINTS",
          value:
            "no filled pastry, no icing sugar snow, no chocolate drizzle, no glaze, no invented text, no plastic-looking surfaces, no extra cutlery",
          source: "proposed",
        },
      ],
      renders:
        "The master prompt returns a written image prompt. Send that text to an image model with no image input.",
      format:
        "Vertical 4:5. Plate centred, 45-degree angle, croissant sharp in" +
        " front and the cup falling gently out of focus behind it.",
      sources: [
        "Own configuration. The dish and its preservation details are the values already pre-filled in this page's inputs.",
      ],
      note:
        "The preservation details describe a crescent-shaped laminated pastry, so a filled or glazed pastry would misrepresent the pre-filled configuration.",
    },
    /*
     * SECONDARY EXAMPLE - regional diversity, not the default.
     */
    secondaryExample: {
      /*
       * The brief asks that regional examples remain part of a diverse library
       * without dominating it. This entry is documentation of a second, verified
       * configuration for the same prompt, kept in the data so the Sri Lankan
       * subject is retained as a known-good worked case. It is deliberately NOT
       * wired to `example` above, and the registry defaults below describe the
       * global croissant configuration - so the primary, pre-filled example a
       * visitor sees is international, and this regional case remains available
       * on request rather than as the default.
       */
      subject:
        "Sri Lankan pol cake cut into low rectangular squares, warm daylight, tight hero framing.",
      fields: [
        {
          field: "DISH / FOOD",
          value: "traditional Sri Lankan pol cake (coconut cake)",
          source: "proposed",
        },
        {
          field: "KEY FOOD DETAILS TO PRESERVE",
          value:
            "low rectangular squares with a dense moist golden-brown coconut crumb, lightly glazed with kithul treacle, topped with visible grated coconut, chopped dates and cashew pieces",
          source: "proposed",
        },
        {
          field: "CUISINE / STYLE",
          value: "Sri Lankan home baking, served the way it is sold in a bakery",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "vertical 4:5",
          source: "proposed",
        },
        {
          field: "NEGATIVE CONSTRAINTS",
          value:
            "no round cake, no cake tin, no sponge layers, no frosting, no chocolate, no icing sugar snow, no invented text",
          source: "proposed",
          note:
            "The preservation details describe low rectangular squares, so a round cake would misrepresent this configuration.",
        },
      ],
      renders:
        "The master prompt returns a written image prompt. Send that text to an image model with no image input.",
      format:
        "Vertical 4:5. Plate centred, 45-degree angle, front square sharp and back" +
        " squares falling out of focus.",
      sources: [
        "Regional secondary example, retained for library diversity. Not the pre-filled default: the inputs above ship the global croissant configuration.",
      ],
      note:
        "Kept as a secondary regional example rather than the default, so the primary example stays internationally familiar while this configuration remains documented and reproducible.",
    },
    inputs: [
      {
        id: "dish",
        label: "Dish",
        hint: "The food or drink to photograph.",
        placeholder: "e.g. butter croissant and flat white",
        max: 80,
        defaultValue: "a butter croissant with a flat white coffee",
      },
      {
        id: "details",
        label: "Food details to preserve",
        hint: "Shape, texture, layers or garnish that must stay accurate.",
        placeholder: "e.g. flaky golden layers, even microfoam",
        max: 160,
        defaultValue:
          "a deep golden-brown laminated croissant with visible flaky layers and a slightly darker curled edge, beside a flat white with a thin even microfoam and a clean unbroken crema",
      },
    ],
  },

  "/prompts/thumbnail-design/": {
    kind: "custom",
    summary:
      "A high-impact video thumbnail with the focal hierarchy, safe area and mobile readability already specified. Add your topic and generate.",
    steps: CUSTOM_STEPS,
    panelTitle: "Copy the full thumbnail prompt",
    panelNote:
      "Add your video topic and the short text that should appear on the thumbnail. The composition, safe area and readability rules are already written.",
    exampleRatio: "16 / 9",
    example: {
      subject:
        "Pre-wedding portrait thumbnail with no on-image text, readable at feed size.",
      fields: [
        {
          field: "PLATFORM",
          value: "YouTube",
          source: "proposed",
        },
        {
          field: "CONTENT TYPE",
          value: "Video thumbnail",
          source: "proposed",
        },
        {
          field: "TOPIC",
          value: "a pre-wedding couple portrait session filmed outdoors",
          source: "registry",
          note: "Pre-filled in the Video topic field above.",
        },
        {
          field: "TARGET AUDIENCE",
          value:
            "couples planning a pre-wedding shoot who want to see the style before booking anything",
          source: "proposed",
        },
        {
          field: "PRIMARY PROMISE",
          value:
            "a pre-wedding portrait session captured outdoors in warm natural light",
          source: "proposed",
        },
        {
          field: "MAIN SUBJECT",
          value: "couple",
          source: "proposed",
          note:
            "One dominant pair only, shown as a single unit so nothing competes at thumbnail size.",
        },
        {
          field: "SUBJECT DETAILS",
          value:
            "two fictional adults in their late twenties in coordinated elegant Indian festive clothing with no visible brands, standing close together in a relaxed, unworn pose, with a plain draped fabric backdrop behind them",
          source: "proposed",
          note:
            "The setting and styling name the promise of the video, so the visual matches the actual content.",
        },
        {
          field: "CHARACTER REFERENCE",
          value:
            "none - no specific person is supplied, so no real individual's identity is generated or reproduced",
          source: "proposed",
          note:
            "Stated as an explicit absence so the model does not add a recognisable public figure.",
        },
        {
          field: "EXPRESSION",
          value:
            "warm and natural, one looking toward the camera and one looking at their partner, both unposed",
          source: "proposed",
        },
        {
          field: "KEY OBJECT",
          value:
            "the couple themselves in the foreground, with the draped backdrop as the only other element",
          source: "proposed",
        },
        {
          field: "BRAND NAME",
          value: "none - the clothing and setting are shown plain, with no brand name",
          source: "proposed",
        },
        {
          field: "BRAND COLOURS",
          value: "warm celebratory tones with soft neutrals in the background",
          source: "proposed",
        },
        {
          field: "VISIBLE TEXT",
          value: "No visible text",
          source: "registry",
          note:
            "Kept exactly as pre-filled. The default thumbnail carries no headline, so the image must work without any on-image copy.",
        },
        {
          field: "VISUAL STYLE",
          value: "premium pre-wedding portrait photography with a clean editorial finish",
          source: "proposed",
        },
        {
          field: "BACKGROUND",
          value:
            "a softly blurred plain draped fabric backdrop behind the couple, uncluttered and clearly separated from them",
          source: "proposed",
        },
        {
          field: "COMPOSITION",
          value:
            "the couple centred and filling the middle and lower right of the frame, scaled large enough to read at 320 pixels wide, with a simple unbroken background in the upper left and all key elements inside the central safe area",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "16:9",
          source: "proposed",
          note: "Matches the 16 / 9 frame this page renders.",
        },
        {
          field: "SAFE AREA",
          value:
            "keep every important element within the central 80 percent of the frame, clear of the bottom-right duration overlay",
          source: "proposed",
        },
        {
          field: "CAMERA",
          value:
            "eye-level medium shot, framed close enough to show both people and their expressions",
          source: "proposed",
        },
        {
          field: "LIGHTING",
          value:
            "warm soft daylight from the upper left with gentle fill on both faces, strong separation between the couple and the backdrop, and naturally rendered skin tones for both people",
          source: "proposed",
          note:
            "Even fill on both faces keeps a two-person thumbnail readable, and natural skin rendering prevents one subject's tone drifting toward the other's.",
        },
        {
          field: "REFERENCE IMAGE REQUIREMENTS",
          value:
            "no reference image is supplied, so the scene described above is the only source of truth and both people must be shown as ordinary, non-identifiable adults",
          source: "proposed",
        },
        {
          field: "ELEMENTS TO AVOID",
          value:
            "no text of any kind, no arrows, no circles, no explosions, no shocked faces, no confetti or glitter burst, no logos, no watermarks, no invented results or numbers, no recognisable real person",
          source: "proposed",
        },
        {
          field: "SPECIAL REQUIREMENTS",
          value:
            "one primary idea only, both people fully visible and clearly separate, strong contrast between the couple and the background, and no invented claim about the shoot",
          source: "proposed",
        },
      ],
      renders:
        "The master prompt returns a written image prompt. Send that text to an image model with no image input. If you do have photos of the two people, attach them as references and require the same two faces, skin tones and hairstyles - phrase that as an instruction to the model, not a guarantee.",
      format:
        "16:9 landscape. Couple large in the centre and lower right, key" +
        " elements inside the central safe area, no on-image text.",
      sources: [
        "Own configuration. The topic and the visible-text default are the values already pre-filled in this page's inputs.",
      ],
      note:
        "The couple replaces this page's earlier single-subject workout example so the demonstrated case matches the site's couple-first focus. Both people are fictional, and no text is generated into the image.",
    },
    inputs: [
      {
        id: "topic",
        label: "Video topic",
        hint: "What is the video about? This decides the visual hook.",
        placeholder: "e.g. a pre-wedding couple portrait session",
        max: 120,
        defaultValue: "a pre-wedding couple portrait session filmed outdoors",
      },
      {
        id: "text",
        label: "Visible text",
        hint: "Short on-image text, or keep the default for no text.",
        placeholder: "e.g. 5 MIN BREAKFAST",
        max: 40,
        defaultValue: "No visible text",
      },
    ],
  },
  /*
   * Personal-photo pilots. Each of these master prompts is itself an
   * identity-preservation framework - character consistency locks a character
   * across a set, and the other three all take a reference image and require
   * the person or product to stay recognisable - so the photo instructions
   * below restate what the prompt already asks for rather than adding a
   * requirement the visitor would have to satisfy themselves.
   */
  "/prompts/character-consistency/": {
    kind: "personal",
    summary:
      "Restyle your photo in a chosen look while keeping both people's faces, hair, skin tones and features consistent across every image. Upload a photo, paste the prompt, generate.",
    steps: PERSONAL_STEPS,
    panelTitle: "Copy the full consistency prompt",
    panelNote:
      "This prompt already works from your uploaded photo. Copy it exactly as it is and paste it together with the photo.",
    exampleRatio: "4 / 5",
    example: {
      subject:
        "Consistency demonstration: one fictional adult Indian couple, three scenes, both identities matched in every frame.",
      fields: [
        {
          field: "CHARACTER REFERENCE",
          value:
            "the same two fictional adults shown in the reference frames of this example - one woman and one man with the identities defined below, unchanged in every frame",
          source: "proposed",
          note:
            "Both people are fictional adults, not real people and not a visitor's photo. The example includes the reference frames because the workflow requires them. Two subjects are described because the couple case has two identities to preserve, not one.",
        },
        {
          field: "CHARACTER A - FACE SHAPE",
          value:
            "an oval face with a defined jawline, no heavy contouring, natural asymmetry",
          source: "proposed",
        },
        {
          field: "CHARACTER B - FACE SHAPE",
          value:
            "a longer rectangular face with a strong jaw and a straight profile, natural asymmetry",
          source: "proposed",
          note:
            "The two face shapes are described as different from each other so a mix-up between the two people is visible rather than hidden.",
        },
        {
          field: "SKIN TONES",
          value:
            "character A has a warm medium skin tone, character B has a warm light-to-medium skin tone, both with natural texture and visible pores",
          source: "proposed",
          note:
            "Two distinct tones are stated explicitly. Each one must stay with the correct person in every frame, rather than drifting or being merged into one.",
        },
        {
          field: "CHARACTER A - EYES",
          value: "dark brown almond-shaped eyes, relaxed open expression",
          source: "proposed",
        },
        {
          field: "CHARACTER B - EYES",
          value: "dark brown deep-set eyes with a calm, level gaze",
          source: "proposed",
        },
        {
          field: "EYEBROWS",
          value:
            "character A has a straight brow with a shallow arch, character B has a fuller brow with a natural straight shape",
          source: "proposed",
        },
        {
          field: "NOSE",
          value:
            "character A has a softly rounded nose with a straight bridge, character B has a straight nose with a slightly wider base",
          source: "proposed",
        },
        {
          field: "LIPS",
          value:
            "character A has full lips with a defined cupid's bow, character B has medium lips with a straight upper edge, natural colour on both",
          source: "proposed",
        },
        {
          field: "HAIR",
          value:
            "character A has long dark wavy hair worn the same way in every frame, character B has short dark hair with a clean side part worn the same way in every frame",
          source: "proposed",
          note:
            "The two hairstyles are deliberately different lengths and shapes, so each person stays identifiable across the changing scenes.",
        },
        {
          field: "CHARACTER ROLES",
          value: "a couple, shown together as partners in every frame",
          source: "proposed",
        },
        {
          field: "AGE APPEARANCE",
          value:
            "both in their late twenties to early thirties, unchanged across the frames",
          source: "proposed",
        },
        {
          field: "DEFAULT OUTFIT",
          value:
            "frame 1 casual modern clothing for both, frame 2 traditional Indian festive clothing for both, frame 3 simple modern evening clothing for both - within a frame the two outfits are coordinated but clearly distinct",
          source: "proposed",
          note:
            "Wardrobe changes between frames because the three scenes call for it, while each person's own styling stays recognisable.",
        },
        {
          field: "DISTINCTIVE FEATURES",
          value:
            "character A wears small gold stud earrings in every frame, character B wears a plain metal-banded watch on the left wrist in every frame",
          source: "proposed",
          note:
            "One small, stable identifier per person, so the identity match can be checked frame to frame for both subjects independently.",
        },
        {
          field: "CURRENT SCENE",
          value:
            "frame 1 a modern cafe with a window table, frame 2 a traditional Indian garden portrait with greenery behind, frame 3 an open landscape at sunset in cinematic light",
          source: "proposed",
          note:
            "Three genuinely different environments and light conditions make the consistency test meaningful instead of three copies of one frame.",
        },
        {
          field: "POSE / ACTION",
          value:
            "frame 1 seated opposite each other at the table, one mid-conversation and one laughing, frame 2 standing close together side by side facing the camera, frame 3 walking together in profile against the sunset",
          source: "proposed",
        },
        {
          field: "EXPRESSION",
          value:
            "frame 1 relaxed and unposed, frame 2 warm and composed, frame 3 quiet and natural - both people clearly themselves in all three",
          source: "proposed",
        },
        {
          field: "CAMERA ANGLE",
          value:
            "frame 1 front, frame 2 three-quarter, frame 3 near-profile across the three frames, the same for both people",
          source: "proposed",
        },
        {
          field: "SHOT TYPE",
          value:
            "waist-up framing that keeps both people in shot in every frame, consistent across all three frames",
          source: "proposed",
          note:
            "Both subjects stay fully in frame so a mismatched face cannot be hidden by a crop, and neither person is cut out of the composition.",
        },
        {
          field: "LENS / CAMERA FEEL",
          value:
            "85mm portrait lens, shallow depth of field, natural skin rendering that preserves both skin tones accurately",
          source: "proposed",
          note:
            "Natural skin rendering is specified because aggressive colour grading is the most common way two different skin tones drift apart between frames.",
        },
        {
          field: "LIGHTING",
          value:
            "frame 1 soft window daylight, frame 2 open shade for even skin tones, frame 3 low warm sunset backlight with a fill on both faces",
          source: "proposed",
        },
        {
          field: "IMAGE STYLE",
          value: "photorealistic commercial photography",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "4:5",
          source: "proposed",
          note: "Matches the 4 / 5 frame this page renders.",
        },
        {
          field: "QUALITY LEVEL",
          value:
            "high realism with natural skin texture and no beauty retouching, and no skin-tone lightening or smoothing on either person",
          source: "proposed",
          note:
            "Explicitly rules out the habitual skin-lightening and heavy smoothing that would alter both people's actual appearance.",
        },
      ],
      renders:
        "Reference: the three example frames of the same fictional couple, used as the identity reference. Send them together with the written prompt and require the same two faces, skin tones, hairstyles, jewellery and age appearance in every output, with each identity staying attached to the same person.",
      format:
        "4:5 portrait, waist-up. Three frames side by side with identical framing" +
        " so both identity matches are the only thing that reads.",
      sources: [
        "Own configuration. This prompt has no pre-filled inputs - every field is bracketed in the master prompt - so all values here are proposed.",
        "The couple replaces this page's earlier single-subject example so the page's demonstrated case matches the site's couple-first focus. Both people remain entirely fictional and are defined in the text of this configuration.",
      ],
      note:
        "Both people are fictional and defined in the text of this configuration. The example is not built from any real person's photograph, and it does not imply that a visitor's photo is already included. Keeping both identities consistent is an instruction to the image model, not a guarantee that any given model will reproduce a face exactly.",
    },
  },

  "/prompts/social-media-visual/": {
    kind: "personal",
    summary:
      "Turn your photo into a clean branded social visual with the layout, lighting and text space already decided. Upload a photo, paste the prompt, generate.",
    steps: PERSONAL_STEPS,
    panelTitle: "Copy the full social visual prompt",
    panelNote:
      "This prompt already works from your uploaded photo. Copy it exactly as it is and paste it together with the photo.",
    exampleRatio: "4 / 5",
    example: {
      subject:
        "Instagram post for an Indian couple: a contemporary outdoor portrait with a caption left to the negative space, no added text.",
      fields: [
        {
          field: "SOCIAL PLATFORM",
          value: "Instagram",
          source: "proposed",
        },
        {
          field: "CONTENT TYPE",
          value: "Feed post",
          source: "proposed",
          note:
            "Changed from Story to a Feed post so the example matches the vertical 4:5 frame this page renders and shows the couple case at its most common.",
        },
        {
          field: "PRIMARY GOAL",
          value: "engagement",
          source: "proposed",
        },
        {
          field: "TOPIC",
          value:
            "a couple's everyday life together and the small moments worth posting",
          source: "proposed",
        },
        {
          field: "TARGET AUDIENCE",
          value:
            "people who share couple photos and everyday moments on Instagram",
          source: "proposed",
        },
        {
          field: "MAIN MESSAGE",
          value: "the ordinary moments together are the ones worth keeping",
          source: "proposed",
        },
        {
          field: "HEADLINE TEXT",
          value: "No visible text",
          source: "proposed",
          note:
            "No typography is generated. The message is carried by the arrangement and the reserved space instead, so no invented or broken lettering can appear.",
        },
        {
          field: "SECONDARY TEXT",
          value: "none",
          source: "proposed",
        },
        {
          field: "CTA TEXT",
          value: "none - this is an everyday couple post, not a conversion ad",
          source: "proposed",
        },
        {
          field: "BRAND NAME",
          value: "left blank - no clothing, location or object in the frame carries a name or logo",
          source: "proposed",
        },
        {
          field: "VISUAL STYLE",
          value: "warm contemporary lifestyle photography",
          source: "proposed",
        },
        {
          field: "MAIN SUBJECT",
          value: "an adult Indian couple",
          source: "proposed",
          note:
            "Two fictional adults, not real people. Both stay in frame together, since the point of the example is the pair rather than one person.",
        },
        {
          field: "SUBJECT DESCRIPTION",
          value:
            "two fictional adults in their late twenties to early thirties, in coordinated modern clothing with no visible brands or logos, standing close together and relaxed",
          source: "proposed",
          note:
            "No brand or logo is described because one would have to be invented to appear.",
        },
        {
          field: "SCENE",
          value:
            "an outdoor urban setting in soft late-afternoon light, with a plain lit wall or foliage behind them kept simple enough not to compete with the couple",
          source: "proposed",
        },
        {
          field: "COMPOSITION",
          value:
            "medium shot from just above eye level, the couple in the lower two thirds of the frame and unposed, with natural space between them",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "vertical 4:5",
          source: "proposed",
          note: "Matches the 4 / 5 frame this page renders.",
        },
        {
          field: "CAMERA / VIEW",
          value: "medium shot, 50mm, eye-level, natural perspective with no distortion",
          source: "proposed",
        },
        {
          field: "LIGHTING",
          value:
            "soft late-afternoon daylight from the left, with gentle fill on both faces so neither person falls into shadow",
          source: "proposed",
          note:
            "Even fill on both faces is specified so one subject is not lost in shadow while the other is correctly exposed.",
        },
        {
          field: "BACKGROUND",
          value:
            "a softly blurred plain wall or foliage, clean and uncluttered, with no signage, poster or printed text",
          source: "proposed",
        },
        {
          field: "TEXT POSITION",
          value: "no text on the image",
          source: "proposed",
        },
        {
          field: "NEGATIVE SPACE",
          value:
            "keep the upper third of the frame free of faces and clutter, so a caption can be added later without covering the couple",
          source: "proposed",
        },
        {
          field: "BRAND COLOURS",
          value: "warm neutral tones with soft greenery and natural daylight",
          source: "proposed",
        },
        {
          field: "LOGO",
          value: "none - no clothing, wall or object in the frame carries a mark",
          source: "proposed",
        },
        {
          field: "SPECIAL REQUIREMENTS",
          value:
            "no reference image is supplied, so the written scene and composition above are the only source of truth; both people must stay fully in frame and readable on a phone",
          source: "proposed",
        },
      ],
      renders:
        "Reference: none supplied for this example, so the written scene is the only source of truth. If you do have a photo of your own, send it as the reference and require the same two faces, skin tones and hairstyles in the output - phrase that as an instruction to the model, not a guarantee.",
      format:
        "4:5 vertical. Medium shot with the couple in the lower area, upper third" +
        " reserved as empty negative space for a caption.",
      sources: [
        "Own configuration. This prompt has no pre-filled inputs - every field is bracketed in the master prompt - so all values here are proposed.",
      ],
      note:
        "The couple replaces this page's earlier single-subject flat-lay example so the demonstrated case matches the site's couple-first focus. Both people are fictional. The platform and content type are stated explicitly so the example does not depend on an undocumented choice, and no text is generated into the image.",
    },
  },

  "/prompts/advertising-creative/": {
    kind: "personal",
    summary:
      "Place yourself or your own product in a polished advertisement with the campaign composition, lighting and text space already set. Upload a photo, paste the prompt, generate.",
    steps: PERSONAL_STEPS,
    panelTitle: "Copy the full advertising prompt",
    panelNote:
      "This prompt already works from your uploaded photo. Copy it exactly as it is and paste it together with the photo.",
    exampleRatio: "4 / 5",
    example: {
      subject:
        "Indian-couple jewellery campaign: an unbranded gold-toned necklace set worn by two adults, no claims, no price.",
      fields: [
        {
          field: "PRODUCT / SERVICE",
          value: "a plain unbranded gold-toned necklace and matching earring set, with no hallmark text, no stone grading and no printed card",
          source: "proposed",
        },
        {
          field: "BRAND",
          value:
            "left unbranded - the jewellery carries no name, no hallmark and no logo, and none is generated",
          source: "proposed",
          note:
            "Not naming a brand is deliberate: inventing one would mean inventing an identity and claims that do not exist.",
        },
        {
          field: "TARGET AUDIENCE",
          value:
            "couples choosing celebratory or wedding jewellery for themselves",
          source: "proposed",
        },
        {
          field: "AUDIENCE PROBLEM",
          value:
            "jewellery is usually shown alone on a surface, so it is hard to tell how it actually looks when it is worn by two people together",
          source: "proposed",
        },
        {
          field: "PRIMARY BENEFIT",
          value:
            "the set is shown worn by two people in the setting it belongs to, so the couple can judge how it reads on a person rather than on a surface",
          source: "proposed",
          note:
            "Stated as a direct consequence of how the jewellery is presented. No material, purity, karat, weight or investment claim is made, and no scrap value is implied.",
        },
        {
          field: "SECONDARY BENEFITS",
          value: "a plain design that is easy to pair with different outfits, and a clean silhouette that stays readable in the photograph",
          source: "proposed",
        },
        {
          field: "OFFER",
          value:
            "left blank - the example advertisement carries no price, discount, trial or promotion",
          source: "proposed",
          note:
            "An empty offer is the only honest one here, because no real offer exists to advertise.",
        },
        {
          field: "PRIMARY MESSAGE",
          value:
            "you can see how the set sits on two people before you decide",
          source: "proposed",
        },
        {
          field: "HEADLINE",
          value: "WORN FOR THE MOMENT",
          source: "proposed",
          note:
            "The only text in the example. It names the occasion the piece is worn for and promises nothing beyond what the photograph itself shows.",
        },
        {
          field: "SUPPORTING TEXT",
          value:
            "left blank - one line of headline is enough, and a second line would compete with it",
          source: "proposed",
          note:
            "The master prompt treats supporting text as optional, so the example exercises the empty case.",
        },
        {
          field: "CTA TEXT",
          value: "See the set",
          source: "proposed",
        },
        {
          field: "PLATFORM",
          value: "Instagram",
          source: "proposed",
        },
        {
          field: "PLACEMENT",
          value: "Feed",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "vertical 4:5",
          source: "proposed",
          note: "Matches the 4 / 5 frame this page renders.",
        },
        {
          field: "MAIN SUBJECT",
          value: "person",
          source: "proposed",
          note:
            "Changed from `product` so the couple wearing the set is the subject, which is what this page's new jewellery-campaign direction requires.",
        },
        {
          field: "PRODUCT DETAILS",
          value:
            "a plain gold-toned necklace with a simple pendant and matching earrings, no hallmark, no karat stamp, no stone grading and no printed card",
          source: "proposed",
          note:
            "The absence of any label is described, so the model cannot invent one.",
        },
        {
          field: "VISUAL STYLE",
          value: "clean premium fashion portrait photography",
          source: "proposed",
        },
        {
          field: "SCENE",
          value:
            "two fictional adults in their late twenties standing close together against a plain warm neutral studio backdrop, one wearing the necklace and both showing the earrings, with no props",
          source: "proposed",
          note:
            "The two people are shown together because the campaign is for a couple. No prop, diagram or second product is used, so nothing has to be invented to fill the frame.",
        },
        {
          field: "COMPOSITION",
          value:
            "the two people centred in the lower two thirds, framed close enough for the necklace and earrings to read clearly, with the headline set above them and generous empty space around it",
          source: "proposed",
        },
        {
          field: "LIGHTING",
          value:
            "warm soft studio lighting from the upper left with a gentle fill on both faces, so the metal reads as warm and clean and both skin tones stay naturally rendered",
          source: "proposed",
        },
        {
          field: "REFERENCE MATERIAL",
          value:
            "photographs of two adults, used as the identity reference for both people, containing no brand, label or logo",
          source: "proposed",
          note:
            "The example includes the reference photo because the workflow needs one.",
        },
        {
          field: "MANDATORY ELEMENTS",
          value:
            "the two unbranded adults, the plain studio backdrop, the unbranded necklace and earrings, and the single headline WORN FOR THE MOMENT",
          source: "proposed",
        },
        {
          field: "ELEMENTS TO AVOID",
          value:
            "no invented brand name or logo, no hallmark or karat stamp, no gemstone grading or certificate, no fabricated testimonial or review, no star rating, no percentage or statistic, no price or discount, no countdown, no limited-stock wording, no guarantee badge, no investment or resale-value claim, no before-and-after claim, no health, medical or air-quality claim, no recognisable real person, no extra text beyond the headline, no watermark",
          source: "proposed",
        },
        {
          field: "SPECIAL REQUIREMENTS",
          value:
            "the headline is the only wording in the image and must be spelled exactly as written, with no extra text added",
          source: "proposed",
        },
      ],
      renders:
        "Reference: photographs of the two adults, used as the identity reference so neither person is redesigned. The master prompt returns a written image prompt; send that text with the reference images and require the same two faces, skin tones and hairstyles.",
      format:
        "4:5 vertical. Couple centred below the headline, plain studio background," +
        " generous margins around the text.",
      sources: [
        "Own configuration. This prompt has no pre-filled inputs - every field is bracketed in the master prompt - so all values here are proposed.",
        "The campaign moved from an unbranded scented candle to an unbranded jewellery set worn by a couple, so the page's product subject, displayed example and headline agree with each other and with the site's couple-first focus. The product stays unbranded and every avoid condition from the earlier example is retained.",
      ],
      note:
        "The example carries no offer, price, testimonial, rating, statistic or urgency wording, because no real ones exist to advertise. The jewellery is described as unbranded and without a hallmark, karat stamp or stone grading, so no material, purity, weight or investment claim is made. The two adults are fictional and no recognisable real person is generated.",
    },
  },

  "/prompts/infographic-image/": {
    kind: "personal",
    summary:
      "Turn a reference image into a structured infographic visual with the hierarchy, layout and palette already specified. Upload an image, paste the prompt, generate.",
    steps: PERSONAL_STEPS,
    panelTitle: "Copy the full infographic prompt",
    panelNote:
      "This prompt already works from your uploaded image. Copy it exactly as it is and paste it together with the image.",
    exampleRatio: "4 / 5",
    example: {
      subject:
        "How to store fresh produce so it lasts, as a five-step vertical process with a layout illustration.",
      fields: [
        {
          field: "INFOGRAPHIC TOPIC",
          value: "how to store fresh produce at home so it keeps longer",
          source: "proposed",
        },
        {
          field: "PRIMARY PURPOSE",
          value: "explain a process",
          source: "proposed",
          note:
            "A process is shown as a sequence of steps rather than as numbers, so no figure has to be invented on the page.",
        },
        {
          field: "TARGET AUDIENCE",
          value: "people who cook at home and want to waste less food",
          source: "proposed",
        },
        {
          field: "PLATFORM / USE",
          value: "a Facebook or Instagram post, read on a phone",
          source: "proposed",
        },
        {
          field: "FORMAT",
          value: "vertical process graphic",
          source: "proposed",
        },
        {
          field: "ASPECT RATIO",
          value: "4:5",
          source: "proposed",
          note: "Matches the 4 / 5 frame this page renders.",
        },
        {
          field: "TITLE",
          value: "MAKE FRESH PRODUCE LAST LONGER",
          source: "proposed",
        },
        {
          field: "SUBTITLE",
          value: "five storage habits that use what you already have",
          source: "proposed",
        },
        {
          field: "SOURCE INFORMATION",
          value:
            "step 1: keep fruit and vegetables apart, because some fruits release a ripening gas that speeds up spoilage in nearby produce; step 2: refrigerate the items that spoil fastest, such as leafy greens and berries; step 3: keep the items that prefer room temperature, such as onions, potatoes and tomatoes, out of the fridge and away from direct light; step 4: keep leafy greens dry and wrap them loosely, since trapped moisture is what turns them soft; step 5: check stored produce regularly and use what is ripest first; anything that has already spoiled should be removed so it does not affect the rest",
          source: "proposed",
          note:
            "No quantities, temperatures, durations, yields or units appear anywhere in this example, because inventing any of them would be fabricating information.",
        },
        {
          field: "KEY TAKEAWAY",
          value:
            "produce lasts longer when what ripens quickly is kept apart, stored at the temperature it prefers, and used in the order it ripens",
          source: "proposed",
        },
        {
          field: "BRAND",
          value: "left blank - no brand is shown or invented",
          source: "proposed",
        },
        {
          field: "BRAND COLOURS",
          value: "fresh green, warm cream and slate, matching the subject itself",
          source: "proposed",
        },
        {
          field: "VISUAL STYLE",
          value: "modern editorial lifestyle diagram",
          source: "proposed",
        },
        {
          field: "LANGUAGE",
          value: "English only",
          source: "proposed",
          note:
            "The master prompt offers other languages as an option; this example keeps to English so the wording stays checkable for a global audience.",
        },
        {
          field: "MANDATORY TEXT",
          value:
            "the exact title MAKE FRESH PRODUCE LAST LONGER and the exact subtitle five storage habits that use what you already have, plus the five step labels",
          source: "proposed",
          note:
            "The master prompt treats mandatory wording as exact, so the example names every string that must survive word for word.",
        },
        {
          field: "MANDATORY NUMBERS",
          value:
            "none - the graphic contains no numbers at all, and no count such as a quantity or a duration may be added",
          source: "proposed",
          note:
            "The five steps are steps, not metrics. Recording the value as 'none' is what stops the model from adding a number that was never provided.",
        },
        {
          field: "ELEMENTS TO AVOID",
          value:
            "no invented percentages, temperatures, durations, yields, prices or dates, no invented brand or certification, no stock-photo people, no decorative clutter, no random or broken lettering, no watermark",
          source: "proposed",
        },
      ],
      renders:
        "Reference: a layout illustration in the site's palette, used only to set the format and hierarchy. The master prompt returns a written image prompt; send that text with the illustration and repeat the exact title, subtitle and five step labels so the wording is preserved.",
      format:
        "4:5 vertical. Title at the top, a five-step vertical sequence down the" +
        " middle, source note at the foot.",
      sources: [
        "Own configuration. This prompt has no pre-filled inputs - every field is bracketed in the master prompt - so all values here are proposed.",
        "Storage process described in general terms only. Keeping ripening fruit away from other produce, refrigerating quick-to-spoil items such as leafy greens and berries, and keeping onions, potatoes and tomatoes out of the fridge are standard, widely published home-storage practices.",
        "Reference images are shown as a layout illustration in the site's own palette rather than as a photograph. This avoids presenting a generated photograph as evidence, and no particular real kitchen or person is depicted.",
      ],
      note:
        "No number appears anywhere in this example. The graphic is a process sequence, so no quantity, temperature, duration or yield had to be invented to complete it.",
    },
  },
};

export type ArtMotif =
  | "arc"
  | "grid"
  | "orbit"
  | "beam"
  | "frame"
  | "wave"
  | "prism"
  | "stack";

/** A prompt record enriched with its visual presentation metadata. */
export interface VisualPrompt extends PromptLibraryItem {
  /** Route-safe key derived from `href`, used for artwork and overrides. */
  slug: string;
  /** Short label shown on the artwork when no real image is available. */
  artLabel: string;
  /** Deterministic artwork variant: 0-7. */
  artVariant: number;
  /** Deterministic motif drawn by the artwork layer. */
  artMotif: ArtMotif;
  /** Hue seed used by the artwork gradient. */
  artHue: number;
  /** Real image path, when one has been supplied. */
  image?: string;
  imageAlt?: string;
}

const MOTIFS: ArtMotif[] = [
  "arc",
  "grid",
  "orbit",
  "beam",
  "frame",
  "wave",
  "prism",
  "stack",
];

/**
 * Category accent hues (degrees). Chosen to stay within a restrained,
 * editorial range around the site's cyan accent rather than a rainbow.
 */
const categoryHue: Record<string, number> = {
  "Image Generation": 196,
  "Video Generation": 214,
  Creators: 172,
  Marketing: 188,
  Business: 226,
  Research: 204,
  Writing: 208,
  "Work & Productivity": 198,
  "Operations & Logistics": 182,
};

function slugFromHref(href: string): string {
  return href.replace(/^\/prompts\//, "").replace(/\/$/, "");
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/** Deterministic 0-7 variant so a prompt always looks the same. */
function variantFor(slug: string): number {
  return hashString(slug) % MOTIFS.length;
}

function hueFor(slug: string, category: string): number {
  const base = categoryHue[category] ?? 200;
  // +/- 12 degrees keeps each card distinguishable without breaking the
  // category's visual family.
  return base + (hashString(`${slug}-hue`) % 25) - 12;
}

/** Strip a trailing explanation so artwork labels stay compact. */
function labelFor(item: PromptLibraryItem): string {
  return item.title.replace(/\s+Prompt$/i, "").replace(/\s+&.+$/, "").trim();
}

function toVisualPrompt(item: PromptLibraryItem): VisualPrompt {
  const slug = slugFromHref(item.href);
  const override = promptArtwork[item.href];
  const variant = variantFor(slug);
  return {
    ...item,
    slug,
    artLabel: labelFor(item),
    artVariant: variant,
    artMotif: MOTIFS[variant],
    artHue: hueFor(slug, item.category),
    image: override?.image,
    imageAlt: override?.imageAlt,
  };
}

/** Every prompt in the library, with visual metadata attached. */
export const visualPrompts: VisualPrompt[] = promptLibrary.map(toVisualPrompt);

export function promptsByCategory(category: string): VisualPrompt[] {
  return visualPrompts.filter((prompt) => prompt.category === category);
}

export function promptsByHrefs(hrefs: string[]): VisualPrompt[] {
  const lookup = new Map(visualPrompts.map((prompt) => [prompt.href, prompt]));
  return hrefs
    .map((href) => lookup.get(href))
    .filter((prompt): prompt is VisualPrompt => prompt !== undefined);
}

/** Library record for a route, or undefined when the route is not one. */
export function promptByHref(href: string): VisualPrompt | undefined {
  return visualPrompts.find((prompt) => prompt.href === href);
}

/**
 * Reviewed visual treatment for a prompt route, or undefined when the prompt
 * has not been opted in. Returning undefined is the normal case for most of
 * the library and leaves those pages exactly as they were.
 */
export function promptDisplayFor(href: string): PromptDisplay | undefined {
  return promptDisplays[href];
}

/*
 * Related prompts are read from whatever the library already marks as related
 * for this prompt, in preference order:
 *
 *   1. other prompts in the same category, which is the same relationship the
 *      category hubs use;
 *   2. for a prompt that is cross-listed across two hubs, the prompts from the
 *      other hub it belongs to;
 *   3. any remaining prompts, so the block is never empty.
 *
 * Nothing is invented and no prompt is listed twice: the caller only ever
 * receives distinct records that are not the prompt being viewed.
 */
export function relatedPromptsFor(prompt: VisualPrompt, limit = 4): VisualPrompt[] {
  /*
   * The prompts shown must relate to this one, not merely be adjacent in the
   * library, so they are taken from the same category first. A few categories
   * hold only one or two prompts; those fall through to the rest of the
   * library rather than showing a half-empty block. Either way every entry is
   * a real record, is not the prompt being viewed and appears only once.
   */
  const seen = new Set<string>([prompt.href]);
  const related: VisualPrompt[] = [];

  for (const candidate of [
    ...promptsByCategory(prompt.category),
    ...visualPrompts,
  ]) {
    if (seen.has(candidate.href)) continue;
    seen.add(candidate.href);
    related.push(candidate);
    if (related.length === limit) break;
  }

  return related;
}

/* =========================================================================
 * CATEGORY HUBS
 *
 * Only hubs that already exist as routes are listed, so no new thin page is
 * introduced and every link resolves.
 * ========================================================================= */

export interface CategoryHub {
  title: string;
  /** Short label for compact chips and breadcrumb trails. */
  shortTitle: string;
  description: string;
  href: string;
  /** Human-readable count derived from real records. */
  count: number;
  /** Artwork seed for the hub's own visual tile. */
  artHue: number;
  artMotif: ArtMotif;
}

/* =========================================================================
 * COUPLE DISCOVERY CATEGORIES
 *
 * The homepage leads with couple photography, so these tiles are the first
 * thing a visitor can act on. Six intents are listed, but only two of them
 * currently have a destination that genuinely matches the intent:
 *
 *   Romantic Couple Portraits     -> /prompts/character-consistency/
 *   Modern Couple & Instagram     -> /prompts/social-media-visual/
 *
 * Both routes were checked against their own page copy before being linked.
 * Neither page yet ships a finished Indian-couple example, so the tiles
 * describe the intent rather than claiming a finished sample - the wording
 * avoids that implication deliberately.
 *
 * The remaining four are real, planned intents with no route yet. They are
 * declared with `href: null` and render as clearly labelled, non-clickable
 * "Coming soon" cards. `href` is null rather than "#" so there is no chance of
 * producing a dead or self-referencing link, and so the type makes the
 * difference between "linked" and "planned" explicit.
 * ========================================================================= */

export interface CoupleCategory {
  title: string;
  shortTitle: string;
  description: string;
  /**
   * The route this intent resolves to, or null when no page exists yet.
   * null is deliberate: it cannot render as a link, so it cannot 404.
   */
  href: string | null;
  /** Why this intent maps to that route, or why it has none yet. */
  note: string;
  /**
   * true for the four intents the brief asks to carry the strongest visual
   * emphasis. Presentation order only - no popularity claim.
   */
  emphasis: boolean;
  artHue: number;
  artMotif: ArtMotif;
}

export const coupleCategories: CoupleCategory[] = [
  {
    title: "Romantic Couple Portraits",
    shortTitle: "Romantic",
    description:
      "Keep two people recognisable together for romantic portraits, couple photos and posed couple shots.",
    href: "/prompts/character-consistency/",
    note:
      "This route already teaches identity preservation across multiple images, which is the exact problem a couple portrait has with two subjects.",
    emphasis: true,
    artHue: 188,
    artMotif: "orbit",
  },
  {
    title: "Indian Traditional Couple Looks",
    shortTitle: "Traditional",
    description:
      "Prompts for traditional Indian wedding and celebration looks, styled for modern and classic outfits.",
    href: null,
    note:
      "No route exists yet. Listed so the intent is visible and honest rather than linked to a page that does not cover it.",
    emphasis: true,
    artHue: 16,
    artMotif: "frame",
  },
  {
    title: "Pre-Wedding and Wedding Portraits",
    shortTitle: "Pre-Wedding",
    description:
      "Cinematic pre-wedding concepts, engagement portraits and wedding-day photography directions.",
    href: null,
    note: "No route exists yet. Listed as a planned category, not as a link.",
    emphasis: true,
    artHue: 268,
    artMotif: "arc",
  },
  {
    title: "Modern Couple and Instagram Photos",
    shortTitle: "Instagram",
    description:
      "Contemporary couple photos framed for Instagram, stories and everyday social posts.",
    href: "/prompts/social-media-visual/",
    note:
      "This route already produces vertical social visuals with reserved caption space, which is what a couple Instagram photo needs.",
    emphasis: true,
    artHue: 172,
    artMotif: "wave",
  },
  {
    title: "Cinematic and Romantic Scenes",
    shortTitle: "Cinematic",
    description:
      "Camera, lens and lighting direction for romantic scenes with a filmed, cinematic feel.",
    href: "/prompts/cinematic-camera-motion/",
    note:
      "This route supplies the camera and motion direction a cinematic romantic scene is built from. It is a video prompt, so it covers the direction rather than the still image.",
    emphasis: false,
    artHue: 214,
    artMotif: "beam",
  },
  {
    title: "Anniversary and Special Occasions",
    shortTitle: "Anniversaries",
    description:
      "Prompts for anniversaries, birthdays, engagements and other celebrations with two people.",
    href: null,
    note: "No route exists yet. Listed as a planned category, not as a link.",
    emphasis: false,
    artHue: 40,
    artMotif: "prism",
  },
];

/** Only the intents that resolve to a real page. Used where a link is needed. */
export const linkedCoupleCategories: CoupleCategory[] = coupleCategories.filter(
  (category): category is CoupleCategory & { href: string } =>
    category.href !== null,
);

/** Categories that carry the visual-first experience, in brief order. */
export const visualCategories: CategoryHub[] = [
  {
    title: "AI Images",
    shortTitle: "AI Images",
    description:
      "Frameworks for product photography, characters, food, advertising, thumbnails and social visuals.",
    href: "/prompts/image-generation/",
    count: promptsByCategory("Image Generation").length,
    artHue: 196,
    artMotif: "prism",
  },
  {
    title: "AI Videos",
    shortTitle: "AI Videos",
    description:
      "Scene, camera, motion and continuity instructions for text-to-video and image-to-video work.",
    href: "/prompts/video-generation/",
    count: promptsByCategory("Video Generation").length,
    artHue: 214,
    artMotif: "beam",
  },
  {
    title: "Product Photography",
    shortTitle: "Product",
    description:
      "Commercial product prompts with controlled lighting, composition, styling and product accuracy.",
    href: "/prompts/product-photography/",
    count: 1,
    artHue: 202,
    artMotif: "frame",
  },
  {
    title: "Portraits",
    shortTitle: "Portraits",
    description:
      "Keep a character's identity, appearance and wardrobe consistent across a set of images.",
    href: "/prompts/character-consistency/",
    count: 1,
    artHue: 188,
    artMotif: "orbit",
  },
  {
    title: "Advertising",
    shortTitle: "Advertising",
    description:
      "Campaign visuals and commercial concepts built around a product, offer and audience.",
    href: "/prompts/advertising-creative/",
    count: 1,
    artHue: 226,
    artMotif: "arc",
  },
  {
    title: "Creator Prompts",
    shortTitle: "Creators",
    description:
      "Ideas, hooks, scripts, captions and repeatable workflows for people who publish content.",
    href: "/prompts/creators/",
    count: promptsByCategory("Creators").length,
    artHue: 172,
    artMotif: "wave",
  },
];

/** Additional hubs linked from the library page, unchanged and still live. */
export const supportingCategories: CategoryHub[] = [
  {
    title: "Marketing",
    shortTitle: "Marketing",
    description:
      "Strategy, campaigns, positioning, advertising copy and email marketing.",
    href: "/prompts/marketing/",
    count: promptsByCategory("Marketing").length,
    artHue: 188,
    artMotif: "grid",
  },
  {
    title: "Business",
    shortTitle: "Business",
    description:
      "Planning, risk, pricing, competitor analysis and decision frameworks.",
    href: "/prompts/business/",
    count: promptsByCategory("Business").length,
    artHue: 226,
    artMotif: "stack",
  },
  {
    title: "Research",
    shortTitle: "Research",
    description:
      "Structured research plans, comparisons, source evaluation and fact-checking.",
    href: "/prompts/research/",
    count: promptsByCategory("Research").length,
    artHue: 204,
    artMotif: "grid",
  },
  {
    title: "Writing",
    shortTitle: "Writing",
    description: "Drafting, summarising, rewriting, proofreading and adapting tone.",
    href: "/prompts/writing/",
    count: promptsByCategory("Writing").length,
    artHue: 208,
    artMotif: "stack",
  },
  {
    title: "Work & Productivity",
    shortTitle: "Work",
    description: "Email, meetings, planning, updates and everyday professional tasks.",
    href: "/prompts/work-productivity/",
    count: promptsByCategory("Work & Productivity").length,
    artHue: 198,
    artMotif: "frame",
  },
  {
    title: "Operations & Logistics",
    shortTitle: "Operations",
    description:
      "SOPs, inventory investigations, warehouse reporting and process improvement.",
    href: "/prompts/operations-logistics/",
    count: promptsByCategory("Operations & Logistics").length,
    artHue: 182,
    artMotif: "arc",
  },
];

/** All hubs, in display order. */
export const allCategories: CategoryHub[] = [
  ...visualCategories,
  ...supportingCategories,
];

/* =========================================================================
 * CURATED COLLECTIONS
 *
 * Selected by hand from real records. These are editor choices, not
 * engagement data - no view counts, ratings or trending claims.
 * ========================================================================= */

export const featuredImagePrompts: VisualPrompt[] = promptsByHrefs([
  "/prompts/product-photography/",
  "/prompts/food-photography/",
  "/prompts/advertising-creative/",
  "/prompts/character-consistency/",
  "/prompts/thumbnail-design/",
  "/prompts/social-media-visual/",
  "/prompts/infographic-image/",
  "/prompts/ai-image-prompt-builder/",
]);

export const featuredVideoPrompts: VisualPrompt[] = promptsByHrefs([
  "/prompts/cinematic-camera-motion/",
  "/prompts/text-to-video/",
  "/prompts/image-to-video/",
  "/prompts/product-commercial-video/",
  "/prompts/multi-scene-video/",
  "/prompts/character-scene-continuity/",
  "/prompts/short-form-reel-video/",
  "/prompts/ai-video-prompt-builder/",
]);

export const featuredAdvertiserPrompts: VisualPrompt[] = promptsByHrefs([
  "/prompts/advertising-creative/",
  "/prompts/product-commercial-video/",
  "/prompts/thumbnail-design/",
  "/prompts/social-media-visual/",
  "/prompts/campaign-idea-generator/",
  "/prompts/ad-copy-writer/",
]);

export const featuredCreatorPrompts: VisualPrompt[] = promptsByHrefs([
  "/prompts/hook-generator/",
  "/prompts/short-form-video-script/",
  "/prompts/youtube-video-outline/",
  "/prompts/creator-content-pillar-builder/",
]);

/**
 * Recent additions to the library. Sourced from the end of the prompt
 * library file, where newer records are appended, and reversed so the most
 * recently added appear first. Presentation order only - no recency claim.
 */
export const latestPrompts: VisualPrompt[] = visualPrompts.slice(-8).reverse();

/* =========================================================================
 * VISUAL STYLE FACETS
 *
 * Derived from the existing keyword tags on real records. Each style lists the
 * prompts that genuinely match its keywords, so filtering never returns an
 * empty or invented result set.
 * ========================================================================= */

export interface StyleFacet {
  name: string;
  description: string;
  /** Keyword fragments matched against a prompt's `keywords` field. */
  match: string[];
  artMotif: ArtMotif;
  artHue: number;
}

export const styleFacets: StyleFacet[] = [
  {
    name: "Commercial",
    description: "Studio-lit product and advertising visuals.",
    match: ["product", "commercial", "advertis", "packaging"],
    artMotif: "frame",
    artHue: 202,
  },
  {
    name: "Lifestyle",
    description: "Natural, in-context scenes with people and props.",
    match: ["lifestyle", "social media", "creator", "reel"],
    artMotif: "wave",
    artHue: 172,
  },
  {
    name: "Cinematic",
    description: "Camera, lens and motion direction for filmed looks.",
    match: ["cinematic", "camera", "scene", "video"],
    artMotif: "beam",
    artHue: 214,
  },
  {
    name: "Editorial",
    description: "Restrained, magazine-style composition and typography space.",
    match: ["editorial", "article", "blog", "infographic"],
    artMotif: "grid",
    artHue: 208,
  },
  {
    name: "Character",
    description: "Consistent identity, wardrobe and expression across shots.",
    match: ["character", "persona", "consistency", "portrait"],
    artMotif: "orbit",
    artHue: 188,
  },
  {
    name: "Graphic",
    description: "Bold, high-contrast concepts built for small screens.",
    match: ["thumbnail", "infographic", "hook", "caption"],
    artMotif: "prism",
    artHue: 226,
  },
];

/** Lowercase searchable text for a prompt. */
export function promptHaystack(prompt: VisualPrompt): string {
  return `${prompt.title} ${prompt.description} ${
    prompt.keywords ?? ""
  } ${prompt.category}`.toLowerCase();
}

export function promptsForStyle(facet: StyleFacet): VisualPrompt[] {
  return visualPrompts.filter((prompt) =>
    facet.match.some((fragment) => promptHaystack(prompt).includes(fragment)),
  );
}

/** Style facets that actually match at least one prompt, with their counts. */
export const activeStyleFacets = styleFacets
  .map((facet) => ({ facet, prompts: promptsForStyle(facet) }))
  .filter((entry) => entry.prompts.length > 0);

/* =========================================================================
 * SEARCH
 *
 * Shared matcher so the homepage, library page and any future filter all
 * return identical results for the same query.
 * ========================================================================= */

/** True when every word of `query` appears in the prompt's searchable text. */
export function matchesQuery(prompt: VisualPrompt, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = promptHaystack(prompt);
  return words.every((word) => haystack.includes(word));
}

export function searchPrompts(query: string): VisualPrompt[] {
  return visualPrompts.filter((prompt) => matchesQuery(prompt, query));
}

/**
 * Suggested searches, filtered to fragments that genuinely return results so
 * a suggestion can never lead to an empty state.
 */
const SUGGESTED_CANDIDATES = [
  "character consistency",
  "social media visual",
  "cinematic camera",
  "thumbnail",
  "advertising",
  "product photography",
  "food photography",
  "infographic",
  "prompt builder",
  "text to video",
];

export const suggestedSearches: string[] = SUGGESTED_CANDIDATES.filter(
  (candidate) => searchPrompts(candidate).length > 0,
);

/* =========================================================================
 * GUIDES
 *
 * Real guides from the existing /learn/ archive, chosen for prompt work.
 * ========================================================================= */

export interface GuideLink {
  kicker: string;
  title: string;
  description: string;
  href: string;
}

export const promptGuides: GuideLink[] = [
  {
    kicker: "Prompting fundamentals",
    title: "Anatomy of a good prompt",
    description:
      "See how task, context, constraints and output format fit together before you adapt a prompt.",
    href: "/learn/prompting-fundamentals/anatomy-of-a-good-prompt/",
  },
  {
    kicker: "Prompting fundamentals",
    title: "Using roles, constraints and examples",
    description:
      "Why adding a role, a constraint or a single example changes the result you get back.",
    href: "/learn/prompting-fundamentals/using-roles-constraints-and-examples/",
  },
  {
    kicker: "Better AI systems",
    title: "Creating prompt templates",
    description:
      "Turn a prompt you reuse into a consistent template with clear placeholders to fill in.",
    href: "/learn/better-ai-systems/creating-prompt-templates/",
  },
  {
    kicker: "Safe and responsible use",
    title: "Copyright and AI content",
    description:
      "Practical considerations for using AI-generated text and images in published work.",
    href: "/learn/safe-and-responsible-use/copyright-and-ai-content/",
  },
];

/** Honest totals for site copy - derived, never hard-coded. */
export const totalPromptCount = visualPrompts.length;
export const totalCategoryCount = allCategories.length;
