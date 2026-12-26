---
title: "The Free Dev-Tools Stack for a One-Person Business: 12 Tools, One Workflow"
description: "Twelve free, browser-based dev tools that cover the checks a one-person business actually runs: IDs, JWTs, JSON, YAML, XML, Base64, SQL, cron, URLs, timestamps and SHA-256 — organised into one repeatable workflow."
pubDate: 2026-12-26
category: "Developer Tools"
tags: ["developer-tools", "solopreneur", "workflow", "free-tools", "productivity"]
relatedTool: "/tools/"
draft: false
---

A one-person business does not need a bigger toolbox. It needs a small one that is always within reach, costs nothing, and answers the exact questions that come up between writing code and shipping it: Is this token expired? Why did that config fail to parse? What time does this cron job actually run? Which parameter in this URL is breaking the redirect?

This is the core stack of twelve free [Kriyano dev tools](/tools/), organised not as a catalogue but as one workflow. Each tool runs in your browser with no sign-up, which matters for two practical reasons: there is no account friction when you need an answer in thirty seconds, and the input you paste stays on your machine rather than being uploaded to a server. The [tools index](/tools/) also carries newer business utilities, but these twelve are the developer core — the ones that check exact formats before they reach production.

## The stack at a glance

| Job | Tool | The question it answers |
| --- | --- | --- |
| Identity | [UUID Generator](/tools/uuid-generator/) | "I need a unique ID for this record, order or test fixture." |
| Auth | [JWT Decoder](/tools/jwt-decoder/) | "What is actually inside this token, and has it expired?" |
| Data | [JSON Minifier](/tools/json-minifier/) | "Is this JSON valid, and how small can it get?" |
| Data | [YAML Validator](/tools/yaml-validator/) | "Why won't this config parse?" |
| Data | [XML Formatter](/tools/xml-formatter/) | "What does this feed or config actually contain?" |
| Encoding | [Base64 Encoder & Decoder](/tools/base64-encoder/) | "What does this encoded string say — or how do I encode this?" |
| Database | [SQL Formatter](/tools/sql-formatter/) | "Can I read this query before I run or review it?" |
| Scheduling | [Cron Expression Generator](/tools/cron-expression-generator/) | "When will this job really run next?" |
| Web | [URL Parser](/tools/url-parser/) | "Which part of this URL is which?" |
| Web | [Query String Parser](/tools/query-string-parser/) | "What parameters is this link actually carrying?" |
| Time | [Unix Timestamp Converter](/tools/timestamp-converter/) | "What date is this number — seconds or milliseconds?" |
| Integrity | [SHA-256 Generator](/tools/sha-256-generator/) | "Does this text hash to the value I was given?" |

## 1. Identity and auth: UUIDs and JWTs

Every solo product eventually needs identifiers that do not collide: database rows, order numbers, upload keys, test fixtures, idempotency keys for payment webhooks. The [UUID Generator](/tools/uuid-generator/) produces secure UUID v4 identifiers in the browser, one at a time or in bulk — handy when you are seeding a test database and need fifty plausible IDs without writing a script. If you are choosing between versions for a real schema, our [UUID v4 vs v7 comparison](/blog/uuid-v4-vs-v7-which-one-should-you-actually-use/) covers the sortability trade-off.

Auth debugging is the other daily chore. When a login "mysteriously" fails, the token usually knows why: an expired `exp` claim, the wrong audience, a role that never made it into the payload. The [JWT Decoder](/tools/jwt-decoder/) decodes the header and payload locally and surfaces the common time claims, so you can inspect a token without sending it to a third-party site. Decoding is not verifying — anyone can read a JWT's contents, which is exactly why secrets never belong inside one. The full safety rules are in [How to Decode a JWT Safely](/blog/how-to-decode-a-jwt-safely/).

## 2. Data formats: JSON, YAML, XML and Base64

Most solo-business bugs are format bugs wearing a disguise. Four tools cover the formats you will actually meet:

- **[JSON Minifier](/tools/json-minifier/)** validates JSON and strips the whitespace. Use it in both directions of thought: validate a webhook payload or API response before you blame your code, and measure what minifying actually saves before adding a build step for it — we measured real payloads in [JSON Minifier vs Formatter](/blog/json-minifier-vs-formatter-what-minifying-actually-saves/).
- **[YAML Validator](/tools/yaml-validator/)** catches the indentation and structure errors that break CI configs, Docker Compose files and frontmatter. YAML fails silently in ways JSON does not — a tab, a misaligned dash, a value that quietly became a boolean. [The 5 indentation mistakes](/blog/yaml-validation-the-5-indentation-mistakes-that-break-everything/) are worth knowing by sight.
- **[XML Formatter](/tools/xml-formatter/)** validates and pretty-prints feeds, sitemaps and legacy configs so you can read the structure instead of a single 40 KB line. See [XML Formatting for Real Feeds and Configs](/blog/xml-formatting-for-real-feeds-and-configs/) for the failure modes that matter.
- **[Base64 Encoder & Decoder](/tools/base64-encoder/)** handles UTF-8 text in both directions, including Base64URL values. It is the tool you reach for when an API key, a data URI or an email header arrives encoded and you need to know what it says. Remember that Base64 is an encoding, not encryption — [Base64, Explained With Real Examples](/blog/base64-explained-with-real-examples-when-to-encode-when-not-to/) covers when it helps and when it is the wrong tool entirely.

## 3. Queries and schedules: SQL and cron

Two tools protect the parts of a solo business that run while you sleep.

The [SQL Formatter](/tools/sql-formatter/) turns a one-line query from a log file, an ORM dump or an AI assistant into something you can actually review — joins, conditions and subqueries laid out where your eye can check them. Formatting is a review habit, not cosmetics: a readable query is how you spot the missing `WHERE` clause before it updates every row. [SQL Formatting: How to Make Messy Queries Readable](/blog/sql-formatting-how-to-make-messy-queries-readable/) also covers what not to auto-format.

The [Cron Expression Generator](/tools/cron-expression-generator/) builds standard five-field cron expressions and previews the next run times. That preview is the point. Cron's day-of-month/day-of-week interaction and server timezone assumptions are responsible for a large share of "the backup ran at the wrong time" incidents. Build the expression, read the next five runs, and only then paste it into your scheduler. [Cron Expressions, Explained Once and For All](/blog/cron-expressions-explained-once-and-for-all/) builds five real schedules step by step.

## 4. Web debugging: URLs, query strings and timestamps

When a customer sends you a broken link, you need to take it apart without guessing.

The [URL Parser](/tools/url-parser/) splits a URL into protocol, host, port, path, query string, fragment and origin — the fastest way to see that a redirect is dropping the port, or that the fragment your app needed never reaches the server. [URL Parser Deep-Dive](/blog/url-parser-deep-dive-what-each-part-of-a-url-really-does/) explains what each part does.

The [Query String Parser](/tools/query-string-parser/) goes one level deeper: it turns the parameter string into readable key–value pairs and preserves repeated keys, which is how you catch duplicated tracking parameters, a `utm_source` that appears twice with different values, or an array parameter your framework reads differently than you expect. [Query Strings, Decoded](/blog/query-strings-decoded-repeated-keys-encoding-and-tracking-params/) covers the encoding traps.

The [Unix Timestamp Converter](/tools/timestamp-converter/) converts between epoch numbers and readable dates in both directions, in seconds or milliseconds. The seconds-versus-milliseconds mix-up — the off-by-1000 bug — is one of the most common time bugs in solo-built software, and it is invisible until a date lands in 1970 or the year 5138. [Unix Timestamps: Seconds vs Milliseconds](/blog/unix-timestamps-seconds-vs-milliseconds-and-the-off-by-1000-bug/) shows how to recognise each at a glance.

## 5. Integrity: SHA-256

The [SHA-256 Generator](/tools/sha-256-generator/) hashes text in the browser using the Web Crypto API. Reach for it when a webhook signature, a file fingerprint or a published checksum needs a quick comparison against a known value. For verifying downloaded files, the terminal commands in [SHA-256 in Practice](/blog/sha-256-in-practice-verifying-a-download-in-30-seconds/) are the right route — hash the file where it sits, and never paste a real secret into any online tool, including this one, just to see its digest.

## One workflow: shipping a small feature solo

Here is the stack doing its job on an ordinary afternoon. You are adding a weekly digest email to your product:

1. **Schedule it.** Build `0 9 * * 1` (09:00 on Mondays) in the [Cron Expression Generator](/tools/cron-expression-generator/) and read the previewed run times before committing — confirming the server's timezone matches your intention.
2. **Write the query.** Draft the subscriber query, run it through the [SQL Formatter](/tools/sql-formatter/), and check the joins and the unsubscribe filter with fresh eyes.
3. **Check the config.** Your email provider's settings live in YAML; validate the edited file in the [YAML Validator](/tools/yaml-validator/) before deploy, not after the first failed send.
4. **Debug the test send.** The tracking link looks wrong, so split it with the [URL Parser](/tools/url-parser/), then inspect its parameters in the [Query String Parser](/tools/query-string-parser/) to find the duplicated `utm_campaign`.
5. **Verify the webhook.** The provider's delivery webhook arrives with a JWT; decode it in the [JWT Decoder](/tools/jwt-decoder/) to confirm the claims, and compare the payload hash with the [SHA-256 Generator](/tools/sha-256-generator/).
6. **Seed and timestamp.** Generate fixture IDs with the [UUID Generator](/tools/uuid-generator/), and convert the `sent_at` value in the log with the [Unix Timestamp Converter](/tools/timestamp-converter/) to confirm it is milliseconds, not seconds.

Six tools, one feature, no accounts, no uploads, and every exact format verified by something deterministic instead of eyeballed. That is the whole philosophy: you (or your AI assistant) generate, the tools verify. If you work with AI coding tools, [How AI Coding Tools Actually Use Your Dev Tools](/blog/how-ai-coding-tools-actually-use-your-dev-tools-a-solopreneur-workflow/) turns this into a full review loop with a copy-paste checklist.

## The rules that keep a free stack safe

- **Local does not mean careless.** These tools run in your browser, but the habit to keep is universal: never paste production secrets, private keys or live customer tokens into any web page. Decode structure, not secrets; use test tokens wherever you can.
- **Verify, then trust.** A formatter making something readable is not proof it is correct. The cron preview, the YAML parse, the hash comparison — the verification step is the value.
- **Bookmark the index, not twelve tabs.** Keep the [Kriyano tools index](/tools/) as the single entry point; the stack is one click deep from there, including the newer business utilities as the toolkit grows.

A one-person business runs on leverage: your judgement, applied where it matters, and boring reliable checks everywhere else. These twelve free tools are that checking layer. Start at the [tools index](/tools/), run the workflow above on your next small feature, and notice how many "mystery bugs" turn out to be format bugs you caught in thirty seconds.
