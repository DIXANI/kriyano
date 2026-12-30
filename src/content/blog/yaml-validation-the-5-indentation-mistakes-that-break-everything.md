---
title: "YAML Validation: The 5 Indentation Mistakes That Break Everything"
description: "Tabs, misaligned list items, a colon in the wrong place — five YAML indentation mistakes, the exact parser errors they produce, and the fixes. Plus the silent ones that parse fine and still change your data."
pubDate: 2026-12-16
category: "Developer Tools"
tags: ["yaml", "validator", "config", "indentation", "developer-tools"]
relatedTool: "/tools/yaml-validator/"
draft: false
---

YAML has no braces and no closing tags. Indentation *is* the structure — which is why a file can look perfectly aligned in your editor and still fail the moment a parser reads it, and why a different file can parse without a single error while quietly turning Norway into `false`.

This article walks through the five indentation mistakes that break YAML most often, with the exact error messages they produce (tested against PyYAML 6.0.1, the parser behind a lot of Python tooling), plus the silent data-changing traps that validation alone will not catch. You can paste any of these examples into the free [Kriyano YAML Validator](/tools/yaml-validator/) to see the failure — and the fix — for yourself.

## The one rule underneath all five

In block style, structure is determined by indentation: a run of **space** characters at the start of a line. Lines at the same indentation are siblings in the same mapping or sequence. A line indented further is a child of the nearest line above it with less indentation. A line indented less closes the nested blocks back to the level it matches.

Two consequences explain almost every YAML error you will ever see:

- The width of one level is not fixed. Two spaces is the convention (Kubernetes, Docker Compose, GitHub Actions), but three or four also work — as long as siblings share exactly the same column.
- A key that already has a scalar value cannot have children. Indenting something under `host: localhost` does not nest it; it breaks the parse.

## Mistake 1: A tab hiding in the indentation

```yaml
user:
	name: Alice
```

That second line starts with a tab, not spaces. The YAML specification is explicit: "To maintain portability, tab characters must not be used in indentation, since different systems treat tabs differently." A tab has no fixed width — one editor shows it as two columns, another as eight — so the parser refuses to guess.

PyYAML reports it as:

```text
found character '\t' that cannot start any token
  in "<unicode string>", line 2, column 1
```

Tabs usually sneak in from a paste — a browser window, a chat message, a Makefile-minded editor. The fix is to replace leading tabs with spaces and stop them coming back: turn on "render whitespace" in your editor so tabs show as arrows, set YAML files to indent with spaces, and add an `.editorconfig` with `indent_style = space` and `indent_size = 2` so every editor on the team agrees. On an existing file, `grep -nP '\t' config.yaml` finds every offending line.

Note the scope of the rule: tabs inside a quoted string or inside block-scalar content are data and stay legal. Only tabs doing structural work — at the start of a line, defining nesting — are forbidden.

## Mistake 2: List items whose keys line up with the dash

```yaml
steps:
  - name: Build
  run: make
```

This is the classic GitHub Actions / CI failure. In a sequence of mappings, the first key starts after `- `, and every following key in the same item must align with that first key — not with the dash. Here `run` lines up with the dash, so the parser reads it as something outside the list item and gives up:

```text
expected <block end>, but found '?'
  in "<unicode string>", line 3, column 3
    run: make
    ^
```

The fix is two more spaces, so `run` sits under `name`:

```yaml
steps:
  - name: Build
    run: make
  - name: Test
    run: make test
```

That parses to a list of two mappings, each with `name` and `run` keys. A useful mental image: the `- ` occupies the first two columns of the item, so the item's content effectively starts two columns to the right of the dash. The specification says the same thing more formally — the `-`, `?` and `:` indicators are "perceived by people to be part of the indentation."

## Mistake 3: Indenting under a key that already has a value

```yaml
host: localhost
 port: 8080
```

One stray space. `host` already has the scalar value `localhost`, so `port` cannot be its child — and at one space of indentation it matches no sibling level either. PyYAML's message for this is the most searched YAML error on the internet:

```text
mapping values are not allowed here
  in "<unicode string>", line 2, column 6
   port: 8080
       ^
```

The caret points at the colon after `port`, which is rarely where the actual mistake is. Read this error as: "the parser was in the middle of a scalar when it met a `key:` it could not place." The fix is to make the siblings share a column:

```yaml
host: localhost
port: 8080
```

The same message appears for its close cousin, a colon-space inside an unquoted value:

```yaml
message: deploy: production
```

The second `: ` looks like a nested mapping value inside a plain scalar, and you get `mapping values are not allowed here` at that colon. Quote the value — `message: "deploy: production"` — and it parses. Any value containing `: ` or starting with a special character like `*`, `&`, `#`, `{` or `[` deserves quotes.

## Mistake 4: Inconsistent levels inside one mapping

```yaml
database:
  host: localhost
   port: 5432
  name: app
```

`port` is indented three spaces while its siblings use two. YAML does not require a particular width, but within one mapping every entry must share the same column. A line that is one space off either starts a block the parser cannot attach, or silently becomes part of the previous value. This one is especially common after a merge conflict or a copy-paste from a file that used four-space indentation.

The defence is mechanical: pick two spaces, let a formatter enforce it, and validate before you commit rather than after the deploy fails. If you are pasting YAML from somewhere else — documentation, an AI assistant, a teammate's snippet — run it through the [Kriyano YAML Validator](/tools/yaml-validator/) first; a ten-second check beats a failed pipeline.

## Mistake 5: The indentless sequence that looks wrong (but is not)

```yaml
tags:
- yaml
- config
```

This looks like a mistake and parses perfectly. A sequence nested under a mapping key is allowed to sit at the same indentation as the key itself — an "indentless sequence" — because the `- ` markers make the structure unambiguous. Both styles are valid:

```yaml
tags:
  - yaml
  - config
```

The trap is mixing them, or "fixing" one into the other halfway through a file. Pick the indented style — it is what most formatters and linters (yamllint included) expect by default — and use it everywhere, so the next person does not have to wonder which lines are nested.

## The ones that parse fine and still break everything

Indentation errors at least have the decency to fail loudly. The dangerous YAML bugs are the ones where the file is valid and the *data* is not what you wrote. We tested this file with PyYAML:

```yaml
country: NO
version: 3.10
mode: 0755
on_flag: on
```

It loads as:

```python
{'country': False, 'version': 3.1, 'mode': 493, 'on_flag': True}
```

Four silent changes in four lines:

- **`country: NO` becomes `False`.** This is the famous "Norway problem." YAML 1.1 — which PyYAML and several other widely used parsers still implement — treats `y`, `yes`, `n`, `no`, `on` and `off` (in various capitalisations) as booleans. YAML 1.2 narrowed booleans to `true` and `false` only, but which rules apply depends on the parser that reads your file, not the one you validated with.
- **`version: 3.10` becomes `3.1`.** Unquoted, it is a floating-point number, and the trailing zero is not significant. Quote anything that is a version, an image tag or an ID.
- **`mode: 0755` becomes `493`.** A leading zero means octal in YAML 1.1. File permissions, ZIP codes and phone numbers all need quotes.
- **`on_flag: on` becomes `True`.** Same boolean family as the Norway problem. Write `true` and `false` for actual booleans — they mean the same thing in both YAML versions.

Two more silent traps worth a linter rule each:

- **Duplicate keys.** `port: 8080` followed later by `port: 9090` in the same mapping: the specification says keys must be unique, but PyYAML silently keeps the last value. Some parsers (js-yaml, for one) raise an error instead. Either way, one of the two values you reviewed is not the one that runs.
- **Unquoted dates.** `released: 2026-12-16` can load as a date object rather than a string, depending on the parser — handy until your code expects text and gets a `datetime.date`.

The one-line defence against all of these: **quote any scalar that must stay text.** Quotes are never wrong for strings, and they make the file mean the same thing to every parser.

## A 60-second validation routine

1. **Validate the syntax** before committing — paste the file into the [Kriyano YAML Validator](/tools/yaml-validator/) or run your stack's parser locally. Fix tabs and alignment first; they mask everything after them.
2. **Read the parsed output, not just the error.** If it parses, check the values: are country codes, versions and modes still strings? Did a duplicate key swallow a value?
3. **Quote defensively.** Versions, codes, `yes`/`no`/`on`/`off`, anything with a leading zero, anything containing `: `.
4. **Let the editor help.** Spaces not tabs for YAML, visible whitespace, indentation guides, and an `.editorconfig` the whole repo shares.
5. **Lint in CI.** yamllint or your platform's equivalent catches duplicate keys and indentation drift on every pull request, not just the files you remembered to check.

If your config workflow also involves JSON — converting between the two, or trimming payloads — our measurements in [JSON Minifier vs Formatter: What Minifying Actually Saves](/blog/json-minifier-vs-formatter-what-minifying-actually-saves/) cover the other half of that pipeline, and [Cron Expressions, Explained Once and For All](/blog/cron-expressions-explained-once-and-for-all/) does the same job for the schedules that so often live inside these YAML files.

## The short version

YAML indentation is structure: spaces only, siblings in the same column, list-item keys aligned with the first key after the dash, and nothing nested under a key that already has a value. Get those four right and the loud errors disappear. Then quote anything that must stay text — `NO`, `3.10`, `0755` — because the quiet errors are the ones that reach production.
