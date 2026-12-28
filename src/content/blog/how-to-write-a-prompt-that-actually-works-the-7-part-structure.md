---
title: "How to Write a Prompt That Actually Works: The 7-Part Structure"
description: "Most weak AI answers start as weak prompts. A practical 7-part structure — task, role, audience, context, format, tone and constraints — with before-and-after examples you can copy, plus a free builder that assembles it for you."
pubDate: 2026-12-28
category: "AI Tools"
tags: ["ai-prompts", "prompt-engineering", "chatgpt", "productivity", "ai-for-work"]
relatedTool: "/tools/prompt-builder/"
draft: false
---

"Write an email about the delay." "Summarise this report." "Give me a marketing plan."

If your prompts look like that, the answer you get back is mostly guesswork — the AI has to invent the audience, the length, the tone and half the facts. Then you spend three follow-up messages fixing what a better first prompt would have prevented.

The fix is not a magic phrase. It is structure. The major AI labs give the same advice in different words: be specific about the outcome, give the context the model cannot guess, and say what shape the answer should take. OpenAI's own [prompt engineering guidance](https://platform.openai.com/docs/guides/gpt-best-practices) puts it plainly — clear instructions, relevant context, and a defined output format consistently beat a vague one-liner.

This article turns that advice into a repeatable 7-part structure, shows it on three real tasks, and ends with a copy-paste template. If you would rather fill in a form than memorise a template, the free [AI Prompt Builder](/tools/prompt-builder/) assembles exactly these seven parts into a ready-to-paste prompt in your browser.

## The 7 parts

| # | Part | The question it answers | Weak version | Strong version |
| --- | --- | --- | --- | --- |
| 1 | Task | What exactly should the AI produce? | "Help with inventory" | "Write a stock discrepancy investigation procedure" |
| 2 | Role | Whose expertise should it use? | *(missing)* | "Act as an inventory management expert" |
| 3 | Audience | Who will read or use the result? | *(missing)* | "For warehouse supervisors on night shift" |
| 4 | Context | What facts can it not guess? | *(missing)* | "We run two counts a week; variances over 2% escalate to the manager" |
| 5 | Output format | What shape should the answer take? | *(missing)* | "A numbered SOP with a checklist at the end" |
| 6 | Tone & detail | How should it sound, and how deep? | *(missing)* | "Clear and practical, detailed enough for a new hire" |
| 7 | Constraints | What are the limits and must-haves? | *(missing)* | "Under 600 words, no jargon, include an example variance report" |

You do not need all seven every time. A quick question needs only a clear task. But the moment the output matters — an email to a client, a procedure your team will follow, a summary you will act on — each missing part becomes a decision the AI makes for you, silently.

## Worked example 1: the client email

**Weak prompt**

> Write an email about the project delay.

The AI does not know who delayed what, by how long, or whether you are apologising, informing or negotiating. Expect a polite, generic, unusable draft.

**Structured prompt**

> You are a project manager writing to a client. Write an email explaining that the website launch moves from 5 January to 12 January because the payment gateway approval is still pending. The client is non-technical and already frustrated by one earlier delay, so acknowledge that directly. Offer a 15-minute call this week and confirm that the price does not change. Professional and calm tone, under 150 words, subject line included.

Every sentence removes a guess: role, facts, audience, emotional context, the offer, the constraint. The draft that comes back usually needs a light edit instead of a rewrite.

## Worked example 2: the procedure your team will actually follow

This is the example built into the [AI Prompt Builder](/tools/prompt-builder/) itself, and it shows why context is the part people skip.

**Weak prompt**

> Create a stock discrepancy procedure.

**Structured prompt**

> Act as an inventory management expert. Create a professional stock discrepancy investigation procedure for warehouse supervisors. Context: we count high-value items twice a week, and any variance above 2% must be escalated to the warehouse manager the same day. Output: an SOP with numbered steps, a short escalation table, and a final checklist. Tone: clear and practical. Detail: detailed. Requirements: define who approves a write-off, include what evidence to collect before adjusting stock, and avoid jargon a new supervisor would not know.

Notice what the context does: the 2% threshold and the same-day escalation rule are *your* business rules. No model can invent them correctly, and a procedure without them is decoration. This is the single highest-value habit in prompting — paste in the facts only you know.

## Worked example 3: the summary you will act on

**Weak prompt**

> Summarise this article.

**Structured prompt**

> Summarise the text below for a busy shop owner deciding whether to change suppliers. Give me: (1) the three claims that matter for that decision, (2) any numbers with their sources, and (3) what the article does not prove. Bullet points, under 200 words. If a claim has no evidence in the text, say so instead of repeating it confidently.
>
> Text: """[paste the article here]"""

Two extra techniques appear here. First, the output is specified as three named parts, so nothing important gets buried in a paragraph. Second, the source text is fenced off with triple quotes and a label, so the model treats it as material to work on rather than instructions to follow. That separation matters whenever you paste emails, reviews, code or documents into a prompt.

## The part the template cannot do for you: examples

Structure gets you most of the way, but one technique reliably beats describing what you want: showing it. If you need product descriptions in a particular voice, paste one good example and say "match this style and length." If you need data extracted in a fixed shape, show one row done correctly. A single example often communicates format, tone and detail level faster than three sentences of description — which is why both OpenAI and Anthropic recommend examples for tasks where consistency matters.

A practical rule: describe the task with the 7 parts, then add one example whenever the *style* or *shape* of the output is the hard part.

## Iterate in one direction at a time

Even a structured prompt rarely lands perfectly first try, and that is normal. The mistake is changing everything at once. Instead, fix one part per round:

- **Too generic?** Your context is thin. Add the facts, numbers and rules only you know.
- **Wrong shape?** Your format part is missing. Ask for a table, checklist, or named sections.
- **Wrong voice?** Name the tone, or paste an example of the voice you want.
- **Too long or too shallow?** State a word limit or a detail level — "under 150 words" works; "keep it short" mostly does not.
- **Confidently wrong?** Add a constraint: "use only the text below" or "flag anything you are unsure about."

Each round, you are really just filling in whichever of the seven parts was missing.

## Copy-paste template

```text
Act as a [role]. [Task: exactly what to produce].

Audience: [who will read or use this].
Context: [the facts, numbers and rules the AI cannot guess].
Output format: [SOP / table / checklist / email / step-by-step guide…].
Tone: [professional / friendly / concise…]. Detail level: [brief / detailed…].
Requirements: [length limit, must-include items, things to avoid].

[Optional: paste source material or an example of good output here,
fenced with triple quotes.]
```

If filling that in by hand feels like homework, that is what the [AI Prompt Builder](/tools/prompt-builder/) is for: the same seven fields as a form — task, role, audience, context, output format, tone, detail level, language and requirements — with a copy button at the end. It runs in your browser, and the prompt it builds works in ChatGPT, Gemini, Claude or any other assistant.

## Where to go next

- For ready-made prompts instead of building your own, browse the [Kriyano prompt library](/prompts/) — including image prompts like the one in our [cinematic long-exposure deep-dive](/blog/the-cinematic-long-exposure-prompt-deep-dive/).
- If you use AI to write code, the same structure-first habit applies to whole projects; see [How AI Coding Tools Actually Use Your Dev Tools](/blog/how-ai-coding-tools-actually-use-your-dev-tools-a-solopreneur-workflow/).
- And if you want the broader picture of where AI fits a working day, start with [AI for work](/ai-for-work/).

A good prompt is not longer for its own sake. It is longer exactly where guessing would cost you a rewrite — and silent everywhere else.
