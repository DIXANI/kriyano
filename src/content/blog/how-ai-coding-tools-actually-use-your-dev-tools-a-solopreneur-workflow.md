---
title: "How AI Coding Tools Actually Use Your Dev Tools: A Solopreneur Workflow"
description: "An AI coding agent is only as reliable as the checks around it. A practical one-person workflow: spec first, a rules file, small slices, and free dev tools to verify JWTs, cron, SQL, JSON, YAML and timestamps before you ship."
pubDate: 2026-12-19
category: "AI Tools"
tags: ["ai-coding", "solopreneur", "developer-tools", "workflow", "agents"]
relatedTool: "/tools/"
draft: false
---

When you work alone, an AI coding tool feels like hiring a very fast junior developer. It reads your repository, edits files, runs commands and proposes fixes in minutes. It also has no memory of yesterday's decisions, no idea which business rule matters most, and a talent for producing code that *looks* right while being subtly wrong.

The fix is not a better prompt. It is a workflow around the agent — and a small set of boring, deterministic dev tools that check its work. The agent generates; the tools verify. This is the loop that makes that division of labour work for a one-person business, using the free [Kriyano dev tools](/tools/) as the verification layer.

## How an AI coding tool actually "uses" tools

It helps to know what is happening under the hood, because it explains both the power and the failure modes.

A modern coding agent is a language model wrapped in a harness. The harness gives the model a list of callable tools — read a file, search the codebase, edit a file, run a shell command, call an API — each described with a name and a JSON schema for its inputs. The model decides which tool to call and with what arguments; the harness executes it and feeds the result back. Repeat that loop and you get something that can explore a repo and change it, rather than just chatting about it.

The Model Context Protocol (MCP) standardises how those tools reach the model. An MCP server wraps one system — GitHub, a database, an issue tracker — and exposes tools (actions the model can call), resources (read-only data it can pull in as context) and prompts (reusable templates). Any MCP-aware host can then use that server without custom glue code. That is why the same agent can suddenly read your pull requests or query your database: someone plugged in a server.

Two consequences matter for a solopreneur:

1. **The model only knows what is in its context.** The files it read, the instructions you gave, the tool results it saw. Everything else — why prices are stored as integer cents, which folder is generated, which migration already shipped — is invisible until you write it down where it will be read.
2. **Tool output is ground truth; model text is not.** When the agent runs your test suite and it passes, that is evidence. When it *says* the code should work, that is a prediction. Your workflow should force the first and discount the second.

## Step 1: Write the spec before the prompt

The most common solo failure is asking for a feature in one sentence and then reviewing a 2,000-line diff you cannot reason about. Spend three minutes writing down four things first:

- **Outcome:** what the user will see or be able to do.
- **What must not change:** existing behaviour, data formats, public URLs.
- **Pattern to follow:** the existing file or feature this should resemble.
- **Proof:** the command or check that shows it works — a test, a build, a specific page loading.

Save it as a file in the repo (for example `docs/specs/reminder-email.md`) and point the agent at it. Agents read files more reliably than they remember chat, and you get a record of what you actually asked for when you review the diff later.

## Step 2: Teach the repo once, in a rules file

Every mainstream assistant reads a Markdown instructions file at the repository root — `AGENTS.md` is the closest thing to a cross-tool standard, and tools such as Claude Code read `CLAUDE.md`. This is the highest-leverage hour in AI-assisted development, because every correction you type twice belongs there permanently.

Keep it short, factual and specific. Include what the agent cannot discover by reading code:

```markdown
# Project notes for coding agents

- Stack: Astro, TypeScript strict mode, deployed on Cloudflare.
- Build: `npm run build` · Test: `npm test` · Lint: `npm run lint`
- Money is stored as integer cents. Never use floats for prices.
- Never edit `src/gen/` — run `npm run gen` instead.
- Ask before adding a dependency.
- Never read or commit `.env` files or production secrets.
```

Leave out directory tours and style rules a linter already enforces. And write it yourself: an agent-generated rules file tends to restate the obvious, and the agent will obey every line, including the useless ones.

## Step 3: Plan, then execute in slices you can revert

For anything bigger than one file, ask for a plan first and read it. Most tools have a read-only planning mode for exactly this. Rejecting a plan costs a minute; unpicking a wrong abstraction across forty files costs an afternoon. The plan is also where you spot the tell-tale signs of a misread task: a new dependency you did not ask for, a file it wants to rewrite instead of extend.

Then execute in slices: one reviewable unit at a time, each ending in a commit you could revert on its own. After each slice, read the diff as if a stranger wrote it. Files outside the expected scope are the first red flag.

## Step 4: Verify the fiddly bits with deterministic tools

This is where a free dev-tools tab earns its place. Agents are weakest exactly where small, exact formats are involved — tokens, schedules, encodings, timestamps — because those are easy to produce plausibly and hard to eyeball. Check them with tools that cannot hallucinate:

| The agent produced… | Check it with… | What you are verifying |
| --- | --- | --- |
| A JWT auth flow or a sample token | [JWT Decoder](/tools/jwt-decoder/) | Header algorithm, `exp`/`iat` claims, issuer — decode a *test* token, never paste a live production token anywhere |
| IDs for a new table or seed data | [UUID Generator](/tools/uuid-generator/) | Version and format; v7 sorts by time, v4 is fully random — see [UUID v4 vs v7](/blog/uuid-v4-vs-v7-which-one-should-you-actually-use/) |
| A cron schedule for a job or reminder | [Cron Expression Generator](/tools/cron-expression-generator/) | The next few run times, in the timezone you actually mean |
| A long SQL query or migration | [SQL Formatter](/tools/sql-formatter/) | Structure you can actually review — joins, filters, and what is *not* there |
| A JSON payload, fixture or API response | [JSON Minifier](/tools/json-minifier/) | Valid JSON first, then what minifying really saves |
| A CI or deployment config | [YAML Validator](/tools/yaml-validator/) | Indentation errors that break parsers before your code even runs |
| Epoch values in logs or a database | [Unix Timestamp Converter](/tools/timestamp-converter/) | Seconds vs milliseconds — the classic off-by-1000 bug |
| A callback, webhook or tracking URL | [URL Parser](/tools/url-parser/) and [Query String Parser](/tools/query-string-parser/) | Host, path, and every parameter, including repeated keys |
| A checksum for a download or release file | [SHA-256 Generator](/tools/sha-256-generator/) | The hash matches what you published |

The pattern is always the same: the agent writes it, a deterministic tool shows you what it actually is, and you decide.

## A worked example: adding a scheduled reminder

Say your one-person SaaS needs a daily reminder email at 09:00. Here is the loop end to end:

1. **Spec:** "Send one reminder per active account at 09:00 Europe/London. Must not double-send if the job retries. Follow the existing `welcome-email` job pattern. Proof: unit test for the schedule, and a dry-run log line per account."
2. **Plan:** the agent proposes a cron entry, a job file and a `last_reminded_on` column. You catch that it planned UTC, not London time, and fix the spec before any code exists.
3. **Slice 1 — schedule:** the agent writes `0 9 * * *`. You paste it into the [Cron Expression Generator](/tools/cron-expression-generator/) and confirm the next run times — remembering that most schedulers run in UTC, so 09:00 London is 08:00 UTC in summer. That one check prevents the classic "reminders at the wrong hour for half the year" bug.
4. **Slice 2 — IDs and timestamps:** seed data gets UUIDs from the [UUID Generator](/tools/uuid-generator/), and you sanity-check the `created_at` epoch values in the [Unix Timestamp Converter](/tools/timestamp-converter/) to make sure they are seconds, not milliseconds.
5. **Slice 3 — config:** the new job is wired into your YAML config; the [YAML Validator](/tools/yaml-validator/) confirms it parses before you push and discover it in CI.
6. **Verify:** tests pass, you read the full diff, and only then merge. The agent never touches production secrets, and the deploy is yours to trigger.

Total extra time over "just ask the agent": maybe fifteen minutes. What it buys is that every exact, easy-to-fudge detail was checked by something that cannot improvise.

## The copy-paste checklist

Save this as `docs/ai-workflow-checklist.md` in your repo, or print it next to your monitor. It is the whole article on one screen:

```markdown
# AI coding checklist (solo edition)

## Before prompting
- [ ] Spec written: outcome, what must not change, pattern to follow, proof
- [ ] Rules file (AGENTS.md / CLAUDE.md) is current — last correction added
- [ ] Task is one reviewable slice, not a whole feature

## While the agent works
- [ ] Plan reviewed before edits (anything bigger than one file)
- [ ] No new dependency without my approval
- [ ] No .env, secrets or production access involved

## Before merging
- [ ] Diff read line by line; no files outside the expected scope
- [ ] Tests, types, lint and build actually run — output seen, not claimed
- [ ] Exact formats verified with a tool: JWT / UUID / cron / SQL /
      JSON / YAML / timestamp / URL / SHA-256
- [ ] Commit is small enough to revert on its own

## After merging
- [ ] Anything the agent got wrong twice is now a line in the rules file
- [ ] Spec file updated or deleted — no stale instructions left behind
```

## What never to hand over

Three things stay yours, however good the agent gets. **Secrets:** production keys and customer data do not belong in prompts, context files or the agent's shell. **Irreversible actions:** deploys, deletions, payments and sending email to real users get a human click, every time. **Judgement:** pricing, positioning, and whether a feature should exist at all. The agent is a fast pair of hands; the business is still yours.

Used this way, an AI coding tool stops being a slot machine and becomes what a solopreneur actually needs: leverage with a paper trail. Spec first, rules file always, small slices, and a deterministic tool checking every exact format before it ships. Start with the [Kriyano tools index](/tools/), keep the checklist in your repo, and let the agent do the typing while you do the deciding.
