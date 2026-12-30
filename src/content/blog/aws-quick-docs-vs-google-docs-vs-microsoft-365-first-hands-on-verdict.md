---
title: "AWS Quick Docs vs Google Docs vs Microsoft 365: First Hands-On Verdict"
description: "AWS Quick Docs puts an AI agent in the document with its own cursor. We compared the December preview, real per-seat pricing, and agent-hour metering against Google Workspace with Gemini and Microsoft 365 with Copilot — including what a 1, 5, and 20-person team actually pays."
pubDate: 2026-12-11
category: "AI Tools"
tags: ["aws-quick", "google-workspace", "microsoft-365", "ai-tools"]
draft: false
---

Amazon has entered the office-suite fight. AWS Quick Docs — announced with Quick Sheets and Quick Slides at the end of November — is not another chatbot bolted onto a word processor. The pitch is different: an AI agent works *inside* the same file as you, with its own visible cursor, and every change it proposes is attributed so you can accept or reject it.

That is a genuinely interesting idea. It is also, as of this writing on 11 December 2026, a gated preview — so this verdict is built the honest way: from AWS's published preview terms, the live pricing pages for all three suites, and the arithmetic of what each one costs a real team. Where something is unproven because nobody outside the preview can test it yet, we say so, and we give you the exact test to run the day your access lands.

## What AWS actually announced

Three apps inside the AWS Quick workspace: **Quick Docs** for documents, **Quick Sheets** for spreadsheets, and **Quick Slides** for presentations. The rollout is staggered:

| App | Status |
| --- | --- |
| Quick Docs | Preview in December 2026 — an administrator registers, and accepted accounts get access during December |
| Quick Sheets | Preview in January 2027 |
| Quick Slides | Preview in January 2027 |

The Docs preview runs on web and desktop in five AWS Regions: US East (N. Virginia), US West (Oregon), Europe (Ireland), Europe (London), and Asia Pacific (Sydney). If your organisation's data has to live somewhere else, that list is your first filter.

The defining feature is the co-editing model. In Google Docs and Word, AI mostly lives in a side panel: you prompt, it drafts, you paste or insert. In Quick Docs, the agent is a collaborator in the document itself — you can see where it is working, and its edits arrive as attributable changes rather than silent rewrites. For anyone who has ever had an AI "helpfully" reformat a whole proposal, attribution is the feature that matters.

## The pricing, without the headline trick

Headlines have quoted everything from "$3 a month" to "$20 per user" for Quick, and both numbers are real — they just describe different doors into the same building. Quick is sold two ways:

**Individual and team plans (no AWS account needed):**

| Plan | Price per user/month |
| --- | --- |
| Free | $0, one user |
| Plus | $20 billed annually ($25 monthly), teams up to 300 |
| Max | $100 billed annually ($125 monthly), higher usage |

**Organisation plans (AWS account required):**

| Plan | Price per user/month | Agent hours included |
| --- | --- | --- |
| Essentials | $3 + $250 per account | 1 per user (3 until 31 January 2027) |
| Professional | $20 + $250 per account | 8 per user |
| Enterprise | $40 + $250 per account | 18 per user |

Docs, Sheets, and Slides are included in the Quick subscription rather than billed as separate line items. But the meter still runs: agent work is measured in **agent hours**, metered per second across AI features, with overage at $3 per agent hour on the organisation plans. That $3 Essentials seat looks cheap until you notice it buys one agent hour a month — roughly two minutes of agent work per working day. The seat is not the product; the agent time is.

Now the incumbents, at published list prices checked this week:

**Google Workspace** folded Gemini into every tier in January 2025 instead of selling it as an add-on. Business Starter is $7 per user/month (annual billing) with Gemini mainly in Gmail and chat. **Business Standard at $14** is the first tier with the full Gemini side panel across Docs, Sheets, Slides, Meet, and Drive, plus 2 TB of storage per user. Business Plus is $22.

**Microsoft 365** still sells its AI as an add-on. Microsoft 365 Copilot Business is $21 per user/month for organisations up to 300 users; the enterprise Copilot licence is $30 per user/month — in both cases *on top of* a qualifying Microsoft 365 base plan. A Business Standard seat ($14/month at current list) with Copilot Business therefore lands around $35 per user/month before any bundle discounts.

## What three real teams pay

List prices are abstract. Here is the same comparison for a solo operator, a five-person team, and a twenty-person company, using the cheapest plan that gives each suite's AI inside documents:

| Team | AWS Quick (Plus) | Google Workspace Standard | Microsoft 365 Standard + Copilot Business |
| --- | --- | --- | --- |
| 1 person | $20/mo | $14/mo | ~$35/mo |
| 5 people | $100/mo | $70/mo | ~$175/mo |
| 20 people | $400/mo | $280/mo | ~$700/mo |

Two caveats keep this table honest. First, the Google and Microsoft figures buy you email, storage, meetings, and a mature app suite; Quick Plus buys an AI workspace whose document apps are in preview. You are not comparing identical baskets. Second, Quick's organisation plans change the maths at scale: twenty people on Professional is $20 × 20 + $250 = $650/month with 8 agent hours each — but five people on the same plan is $350/month, because the flat $250 account fee dominates small teams. Essentials for five is $265/month for one agent hour each, which is the worst value on the page despite the $3 headline.

The pattern: **Google is the cheapest way to get AI inside your documents today, Microsoft is the most expensive and the most embedded, and Quick's price only makes sense if the agent-in-the-document model saves real hours.**

## Where each one wins

**Choose Google Workspace if** you want the lowest bill and the least friction. Gemini in Docs drafts, rewrites, and summarises; Sheets builds formulas and tables from a prompt; and real-time co-editing with humans is still the benchmark everyone else is chasing. The AI is an assistant in a side panel, not a collaborator — but it is available now, to anyone, at $14.

**Choose Microsoft 365 if** your work already lives in Word, Excel, Outlook, and Teams. Copilot's advantage is grounding: it can draft from your actual meetings, emails, and files through Microsoft Graph, inside the desktop apps your team already knows. You pay the most for it, and the per-seat add-on pricing punishes exactly the small teams who feel every line item.

**Watch AWS Quick if** the attributed-agent model is what you have been waiting for. An agent whose edits you review like a colleague's tracked changes is a better trust model than a side panel that rewrites whole sections — *if* it works as described, *if* your region is covered, and *if* the agent-hour meter does not make heavy use unpredictable. None of those three conditions can be verified from outside the preview today.

## The test to run when your preview access lands

Do not evaluate Quick Docs on a blank page. Run the same five tasks you would run on any suite, and time them:

1. **The messy brief.** Paste a rambling voice-note transcript and ask for a structured one-page proposal. Check whether the agent's changes are individually reviewable, and whether it invents facts.
2. **The existing file.** Open a real document with tables, headers, and footnotes. Does formatting survive the round trip?
3. **The meter check.** Note your agent-hour balance before and after one hour of normal editing. That number, not the seat price, is your real monthly cost.
4. **The handoff.** Share the document with someone outside Quick. What do they receive, and can they edit it?
5. **The exit.** Export everything and confirm you can leave. A suite you cannot exit is a hostage situation with good typography.

While you wait for access, the same discipline applies to the tools you already have: measure before you migrate. Our free [Kriyano tools](/tools/) are built for exactly that kind of quick, no-signup check, and the [Base64 guide](/blog/base64-explained-with-real-examples-when-to-encode-when-not-to/) shows the worked-example style we use for every comparison on this blog.

## Verdict

Quick Docs is the most interesting idea in office software this year, and the least proven. The agent-with-a-cursor model directly answers the biggest complaint about AI writing tools — silent, unattributed rewrites — and including the apps in the existing subscription is the right pricing instinct. But a December preview in five regions, a January date for Sheets and Slides, and an agent-hour meter you cannot yet predict make it a **watch-and-test**, not a migration.

For a team deciding today: Google Workspace Standard at $14 per user is the value pick, Microsoft 365 with Copilot is the pick for Microsoft shops that can absorb roughly $35 a seat, and AWS Quick earns a preview registration and a hard look in January when Sheets arrives. We will update this verdict once we can run the five-task test ourselves — an agent that shows its work deserves a review that does the same.
