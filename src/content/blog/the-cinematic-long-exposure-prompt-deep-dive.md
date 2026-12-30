---
title: "The Cinematic Long-Exposure Prompt, Deep-Dive"
description: "The viral /longexposure code turns an ordinary photo into a cinematic night shot: you stay sharp while city traffic smears into red and white light trails. Here is the exact prompt, three variations for city, portrait and product shots, and the fixes for face drift and blur."
pubDate: 2026-12-05
category: "AI Prompts"
tags: ["ai-prompts", "chatgpt", "image-generation", "photography"]
relatedPrompt: "/prompts/image-generation/"
draft: false
---

Type `/longexposure` under a photo in ChatGPT and the person in it stays perfectly sharp while the city behind them dissolves into streaks of red and white light. It is one of the most shared image prompts of the last two weeks, and the result genuinely looks like a photograph that took a tripod, a slow shutter and a busy street to make. No tripod required.

There is one thing to get straight before the prompt itself: `/longexposure` is not a secret ChatGPT command. There is no hidden button inside ChatGPT labelled "long exposure". The slash-code is community shorthand for a style, and it works because the image model understands the words behind it. Type the code alone and you get a lucky guess. Paste the full description behind the code and you get the same look every time. That is the whole trick, and it is why this guide gives you the full prompt instead of the two-word shortcut.

## The exact prompt

This is the `/longexposure` prompt as published by Tejash Shah on [tejash.me](https://tejash.me/chatgpt-photo-codes-prompts/) (published November 29, 2026, updated November 30, 2026), in his "ChatGPT Photo Codes" collection. Copy it exactly:

```text
Keep the same person, face and outfit from my photo, standing perfectly still and sharp. Behind them, a busy city road at night photographed as a long exposure: red and white car light trails streaking across the frame, tall lit buildings, slight blue hour sky. The person stays crisp, only the traffic is blurred.
```

## How to run it, step by step

1. **Pick a good source photo.** Face visible, decent light, no heavy filter. A full-body or waist-up shot works best — the model needs a body and an outfit to keep.
2. **Open ChatGPT or Gemini** and upload the photo. The prompt is written in plain language about light, setting and motion, so it works in either tool; results differ slightly between them.
3. **Paste the prompt above, unchanged**, under the photo. Keep the first sentence — "Keep the same person, face and outfit from my photo" — because that is what stops the model from redesigning your face.
4. **If the result drifts, correct one thing at a time.** Reply with a single change ("warmer light", "less blur on the face") instead of rewriting the whole prompt. One correction at a time works better than a fresh rewrite.
5. **Use your own photos**, or photos of people who have said yes. Editing someone else's face without permission is not a creative choice.

## The demo: we ran this exact prompt

We ran the prompt above on December 2, 2026, using a photo of a generic fictional young man — not a real person's photo — and the result came back on the first try. He stands in the middle of a city street at blue hour, black quilted jacket, face sharp and lit, while red taillight trails and white headlight trails streak horizontally past him on both sides and lit towers rise behind him. The blue-hour sky, the red-and-white split in the trails and the crisp subject are all straight out of the prompt text.

You can see the demo image in the [AI Trend Wire post where we published it](https://facebook.com/61596949262518/posts/pfbid0rtRK9oRKSsSZMWLdT6Yqyd14Gdw4Ns3EYm2UiMW5rveh8cWqMUYwHtNaQmwuZbLal/). What is worth noticing in it: the trails run *behind* the subject, not across him, and the buildings stay readable instead of melting into blur. Those two details are what make the image read as a photograph rather than a filter.

## Why this prompt works: anatomy of the four sentences

Every line in the prompt does a specific job. Understanding the jobs is what lets you adapt it without breaking it:

- **"Keep the same person, face and outfit from my photo"** — the identity anchor. Without it, the model treats your photo as a rough sketch and invents a new face. With it, the face, hair and clothes are treated as fixed.
- **"standing perfectly still and sharp"** — the contrast instruction. A long exposure blurs everything that moves, so the prompt has to say explicitly that the person does *not* move. This one phrase is the difference between a sharp subject and a ghost.
- **"a busy city road at night photographed as a long exposure: red and white car light trails streaking across the frame, tall lit buildings, slight blue hour sky"** — the scene, written as specifics rather than vibes. Red and white (taillights and headlights), tall lit buildings, blue hour. Specifics are what the model can actually draw; "cinematic night city" is not.
- **"The person stays crisp, only the traffic is blurred."** — the rule restated. Image models weigh the last line heavily, so the prompt repeats the core contrast once more, in the simplest possible words.

The pattern to steal for your own prompts: **anchor the identity, name the one thing that stays still, describe the moving scene in concrete nouns, then restate the contrast.** That structure works for far more than light trails.

## Variation 1: city (the base prompt, as-is)

Use the exact prompt above. It is the tested version — the demo image in this article came from it. Two small upgrades if you want them:

- Add `Vertical 2:3` at the end for a phone-wallpaper or story-shaped crop.
- Add `wet asphalt reflecting the lights` after "tall lit buildings" if you want the street itself to glow.

## Variation 2: portrait on a bridge

Same structure, different stage. Swap the road for a pedestrian bridge over a highway, so the trails run underneath the subject instead of beside them:

```text
Keep the same person, face and outfit from my photo, standing perfectly still and sharp on a pedestrian bridge at night. Below them, a multi-lane highway photographed as a long exposure: long continuous ribbons of red and white car light trails flowing under the bridge, city skyline with lit windows behind, slight blue hour sky. The person stays crisp, only the traffic is blurred. Cinematic portrait, vertical 2:3.
```

What changed and why: the subject's position ("on a pedestrian bridge") gives the model a reason for the trails to sit *below* the person, which reads as a deliberate composition instead of a busy background. "Long continuous ribbons" pushes the trails to connect into unbroken lines rather than short dashes. The vertical framing suits a portrait. Everything else — the identity anchor, the still-vs-motion contrast, the red/white split — is untouched, because those are the load-bearing parts.

## Variation 3: product shot with light trails

The same contrast works for products: the product is the still object, the traffic is the motion. This one is for a watch, a perfume bottle, a pair of sneakers — anything that fits on a ledge:

```text
Keep the same product exactly as in my photo, perfectly sharp and in focus, standing on a stone ledge above a busy city road at night photographed as a long exposure: red and white car light trails streaking across the frame behind it, tall lit buildings, slight blue hour sky. The product stays crisp, only the traffic is blurred. Premium commercial product photography, shallow depth of field, vertical 2:3.
```

What changed and why: "person, face and outfit" becomes "product exactly as in my photo", because a product has no face to anchor — the shape, colour and labelling are what must not drift. "Shallow depth of field" is added because product shots need the background to fall away even more than portraits do. If the product is small in the frame, add `the product fills the lower third of the frame` so the model does not shrink it into the skyline.

If you shoot products often, the [Product Photography Prompt](/prompts/image-generation/) in the KRIYANO prompt library builds the same kind of shot with more control over composition, lighting and styling — and the [AI Image Prompt Builder](/prompts/image-generation/) in the same category structures any image prompt around subject, style, composition, lighting and constraints.

## Common failures and the one-line fix for each

| What goes wrong | Why it happens | Fix (reply with this, one change at a time) |
| --- | --- | --- |
| The face changes | The identity anchor was dropped or the source photo was unclear | `keep my face exactly as in the original` |
| The person is blurred too | The model applied the long exposure to everything | `the person is standing perfectly still and tack-sharp, only the background traffic is motion-blurred` |
| Trails are faint or broken | "Streaking" was not specific enough | `long continuous ribbons of red and white light, unbroken across the whole frame` |
| Trails cross the person's body | No depth separation in the scene | `the light trails pass behind the person, never across them` |
| The image comes out square or wide | No framing instruction | `Vertical 2:3` (or `9:16 vertical` for stories) |
| Everything is too dark | Night scenes drift dark without a light source | `tall lit buildings and glowing street lights keep the scene bright` |

The face-drift fix deserves emphasis, because it is the failure almost everyone hits first. The source guide's own advice: start every prompt with "Keep the same person, face and clothes from my photo", upload a clear front-facing photo, and if the face still drifts, reply with "keep my face exactly as in the original". Do not rewrite the whole prompt when the face drifts — the rewrite usually changes the scene too, and then you are debugging two things at once.

## Stacking it with other codes

The `/longexposure` prompt is one of ten photo codes in the same collection, and the codes chain. The source collection's own examples of combinations:

- **`/longexposure` + `/flashphoto`** — a sharp, flash-lit subject with the city streaking into light behind them. Add the flashphoto sentence — "recreate it as a night street portrait shot with a direct on-camera flash: bright, slightly harsh light on the face, sharp shadows behind" — before the long-exposure sentence.
- **`/longexposure` + `/motionblur`** — for a walking shot: the person mid-stride and sharp, the world stretched into horizontal blur with streaks of street light. Replace "standing perfectly still" with "walking fast along a city road at dusk" and add "panning shot" — but keep the identity anchor first.
- **`/longexposure` + `/lensflare`** — golden-hour version: sun just behind the shoulder, natural lens flare and soft haze across the frame, trails in the background.

One warning from the source that is worth repeating: a code alone is a label, not an instruction. `/longexposure /flashphoto` typed bare will get you a guess. The full sentences behind each code are what make the combination repeatable.

## Where to go next

- The full source collection — ten photo codes and three logo-reveal video prompts — is Tejash Shah's [ChatGPT Photo Codes](https://tejash.me/chatgpt-photo-codes-prompts/) on tejash.me. The three video prompts (`/liquidchrome`, `/neonsign`, `/lavacrack`) are six-second logo reveals for Sora, Veo or Kling, and they follow the same describe-the-outcome pattern.
- The [KRIYANO prompt library](/prompts/) organises prompts by the job instead of the model. For images, the [Image Generation category](/prompts/image-generation/) has eight prompts, including the Product Photography Prompt, the Character Consistency Prompt for keeping the same person across images, and the Social Media Visual Prompt for post-ready images.
- If the exact prompt you need does not exist yet, the Prompt Builder in the library turns a task, context and requirements into a structured prompt — the same subject, style, composition, lighting and constraints structure this guide uses.

The long-exposure look went viral because it is a real photographic effect with a real recipe: something still, something moving, and a slow shutter. The AI version just lets you write the recipe in a sentence. Keep the identity anchor, name what stays still, describe the motion in concrete nouns, and the model does the rest.
