---
title: "JSON to YAML (and Back): The 7 Values That Change Type on the Way"
description: "Converting JSON to YAML looks like a formatting job — until NO becomes false, 1.10 becomes 1.1, and your comments vanish. The seven values that silently change type in a round trip, with worked examples and a quoting checklist."
pubDate: 2026-12-30
category: "Developer Tools"
tags: ["json", "yaml", "config-files", "data-formats", "developer-tools"]
relatedTool: "/tools/json-yaml-converter/"
draft: false
---

Converting JSON to YAML feels like a formatting job. The same objects, arrays and strings, just with the braces and quotes taken away:

```json
{"service": {"name": "api", "port": 8080, "debug": false}}
```

```yaml
service:
  name: api
  port: 8080
  debug: false
```

Same data, friendlier file. That is exactly why the failures hurt: nothing looks broken. The file parses, the deploy runs, and somewhere a country code has quietly become `false`.

The root cause is simple. In JSON, every value announces its type — strings wear quotes, numbers do not. In YAML, an unquoted value (a *plain scalar*) gets its type guessed from what it looks like. Most of the time the guess is right. The seven cases below are where it is not, and they are the ones worth checking every time you convert. You can run any of these examples through the free [JSON ↔ YAML Converter](/tools/json-yaml-converter/) — it converts both ways in your browser, so config files with real values never leave your machine.

## 1. `NO` becomes `false` — the Norway problem

The most famous conversion bug in config files. Under YAML 1.1 rules — still followed by widely used parsers such as PyYAML — the unquoted words `yes`, `no`, `on` and `off` (in several capitalisations) are booleans, not strings. So this perfectly reasonable list:

```yaml
countries: [GB, FR, NO, SE]
```

comes back from a YAML 1.1 parser as `["GB", "FR", false, "SE"]`. Norway's country code disappears. The same trap catches the Canadian province code `ON` (becomes `true`), menu positions like `off`, and any `y`/`n` answers. YAML 1.2, published in 2009, narrowed booleans to just `true` and `false`, but you do not control which parser reads your file — your app, your CI service and your deployment tool may each use a different one.

**Fix:** quote any string that could be mistaken for a boolean: `"NO"`, `"on"`, `"yes"`. A quoted scalar is a string in every parser and every YAML version.

## 2. Version numbers lose their trailing zero

`1.10` is a valid number, so an unquoted version is read as the float `1.1` — a different release. This bites in Docker tags, `apiVersion` fields, and anywhere a version is really an identifier that happens to contain a dot:

```yaml
version: 1.10   # parsed as the number 1.1
version: "1.10" # parsed as the string you meant
```

The same applies to values like `3.0` (becomes `3.0` the float, which some tools then print as `3`) and scientific-notation lookalikes such as `1e3`, which is the number 1000, not a product code.

## 3. Leading zeros turn into octal (or vanish)

Under YAML 1.1, a number with a leading zero is octal: `0777` is read as 511, not 777. Under YAML 1.2 the same text is the decimal 777 — so the identical file means two different things depending on the parser. Postcodes, phone extensions, file permissions and zero-padded IDs like `0042` all live in this blast radius; even when they survive as numbers, the padding that made them readable is gone.

**Fix:** if the zeros carry meaning, it is a string. Quote it: `"0777"`, `"0042"`.

## 4. Dates and times stop being text

An unquoted `2026-12-30` looks like a date, and many YAML parsers will hand you a date object instead of the string you wrote. Convert that back to JSON and you may get a full timestamp — `2026-12-30T00:00:00.000Z` — where a plain date used to be, which then fails a strict schema check downstream. YAML 1.1 goes further: `22:30` can be read as a base-60 number (1350), a leftover from when the format tried to be clever about times and angles.

**Fix:** quote dates and times unless the receiving system genuinely wants a date type: `release: "2026-12-30"`.

## 5. `null`, `~` and empty all mean the same thing

YAML has three spellings of nothing: `null`, `~`, and an empty value after the colon. All three parse to null. That matters when "empty" and "missing" mean different things in your system — an intentionally blank field converted to JSON comes back as `"field": null`, and a consumer that distinguishes `""` from `null` will behave differently. The word `null` as actual text (a surname, a status label) needs quotes for the same reason.

## 6. Comments, anchors and tags do not survive

This one is structural, not a type guess. JSON has no comments, so converting YAML → JSON → YAML deletes every comment in the file — including the one explaining why that timeout is 45 seconds. YAML anchors (`&defaults` / `*defaults`, the reuse mechanism) get expanded into plain copies, and custom tags have no JSON equivalent at all. The data survives; the *intent* documented around it does not.

**Fix:** treat conversion as a one-way export, not an editing round trip. Keep the commented YAML as the source of truth, and generate JSON from it — never the reverse. Note that lightweight converters, including [ours](/tools/json-yaml-converter/), do not expand advanced tags and anchors, so check the output before trusting it with anchor-heavy files.

## 7. Keys are scalars too

Everything above applies to keys, not just values. In YAML 1.1, this mapping:

```yaml
on: push
yes: 1
true: 2
```

has the boolean keys `true`, `true` and `true` — the last entry silently overwrites the first two. This is not hypothetical: `on:` is the trigger key in every GitHub Actions workflow, and tools that parse workflows with YAML 1.1 rules famously read it as the boolean `true`. If a key must stay text, quote the key: `"on": push`.

## The 30-second quoting checklist

Before you trust a conversion, scan the YAML for unquoted values that are secretly identifiers, and quote them:

| If the value looks like… | Example | Quote it because… |
| --- | --- | --- |
| A boolean word | `NO`, `on`, `yes`, `off` | YAML 1.1 parsers read it as `false`/`true` |
| A version | `1.10`, `3.0` | It parses as a float and loses digits |
| A padded number | `0777`, `0042` | Octal in YAML 1.1, padding lost either way |
| A date or time | `2026-12-30`, `22:30` | It becomes a date object or a base-60 number |
| Nothing | `null`, `~`, *(empty)* | All three collapse to JSON `null` |
| A plain number that is really an ID | `8080` as a room code | Arithmetic-able is not the same as numeric |

Then do the round-trip test: convert JSON → YAML → JSON and diff the result against the original. Any value that changed type shows up immediately. The [JSON Minifier](/tools/json-minifier/) helps here — minify both JSON versions and the diff shrinks to exactly the values that moved. And if the YAML itself will not parse at all, that is usually indentation, which our [YAML Validator](/tools/yaml-validator/) and the earlier guide to [the 5 indentation mistakes that break everything](/blog/yaml-validation-the-5-indentation-mistakes-that-break-everything/) cover in detail.

## Which format should be the source of truth?

Use JSON where machines exchange data — APIs, generated files, anything a program writes — because its types are explicit and unambiguous. Use YAML where humans edit configuration, because it is genuinely easier to read and comment. Just remember the asymmetry: JSON → YAML is safe for the data but invites humans to unquote things later; YAML → JSON is where silent type changes and lost comments happen. Quote the seven troublemakers, round-trip before you commit, and the conversion stays the boring formatting job it looks like.
