---
title: "Query Strings, Decoded: Repeated Keys, Encoding, and Tracking Params"
description: "A query string is not a simple key-value map. Worked examples of repeated keys, + vs %20, percent-encoding traps, empty values, and how to read (and strip) UTM tracking parameters safely."
pubDate: 2026-12-23
category: "Developer Tools"
tags: ["query-string", "url", "utm", "percent-encoding", "web-development", "developer-tools"]
relatedTool: "/tools/query-string-parser/"
draft: false
---

Paste a long link into a chat and the part after the `?` is usually the part nobody reads — until a filter silently drops a value, a search term loses half its text, or a shared link carries tracking parameters you never meant to pass on. Query strings look like a simple list of `key=value` pairs. They are not quite that, and the gaps between "looks like" and "parses as" are where the bugs live.

Every example below was run through `URLSearchParams`, the WHATWG parser built into browsers and Node.js, so the outputs are what a real parser does — not what the string appears to say. To check a link of your own, drop it into the free [Kriyano Query String Parser](/tools/query-string-parser/) and compare each pair against this guide. If you want the rest of the URL first, our [URL Parser Deep-Dive](/blog/url-parser-deep-dive-what-each-part-of-a-url-really-does/) takes the whole address apart.

## How a query string is actually parsed

The familiar `key=value&key=value` shape comes from HTML forms, formalised as `application/x-www-form-urlencoded`. Parsing is mechanical:

1. Take everything after the first `?` and before any `#`. A second `?` later on is just data. Everything after `#` is the fragment and is never sent to the server.
2. Split on `&`, then split each piece at its **first** `=`. So `a=1=2` is key `a`, value `1=2` — not an error.
3. In each key and value, turn `+` into a space, then percent-decode the rest as UTF-8.

That third step's order matters, as the encoding section below shows. First, the cases that surprise people most.

## Repeated keys: legal, and easy to lose

Nothing says a key may appear only once. Multi-select filters rely on it:

```text
?tag=red&tag=blue&tag=green
```

A proper parser keeps all three, in order: `[["tag","red"],["tag","blue"],["tag","green"]]`. The trap is how you read them back:

```js
const p = new URLSearchParams("?tag=red&tag=blue");
p.get("tag");    // "red" — first value only
p.getAll("tag"); // ["red", "blue"] — every value
```

`get()` returns only the first match. Code that reads a multi-value filter with `get()` works in testing with one tag selected and silently ignores the rest in production. Converting to a plain object is worse: `Object.fromEntries(p)` collapses repeated keys to the *last* value, so you lose data at the opposite end.

And that is just JavaScript. Frameworks disagree with each other: PHP keeps only the last value unless the key ends in `[]` (`tag[]=red&tag[]=blue`), Django's `request.GET["tag"]` returns the last value while `getlist()` returns all of them, and Go's `url.Values` collects repeats into a slice. The same URL can therefore mean three different things on three servers. When you design an API, pick one convention — repeated keys or a comma-joined list — document it, and read it back with the matching accessor (`getAll`, `getlist`, and friends), never the single-value one.

## Encoding: `+`, `%20`, and the delimiters that must hide

Three characters do most of the damage: space, `+`, and `&`.

**Space has two spellings.** In a query string, `q=hello+world` and `q=hello%20world` both decode to `hello world`. The `+` form comes from form encoding; `%20` is plain percent-encoding. `URLSearchParams` writes spaces as `+` when it serialises, while `encodeURIComponent("hello world")` gives `hello%20world`. Both are fine to *read*; just do not be surprised when a round-trip changes which one you see.

**A literal plus must be encoded.** Because `+` means space, a real plus sign has to travel as `%2B`:

```text
?q=a+b%2Bc   →   q = "a b+c"
```

The first `+` became a space; `%2B` decoded to a genuine `+`. This is why hand-built URLs corrupt things like `C++`, email aliases (`me+test@example.com`), and Base64 blobs, which use `+` as a data character. If a value can contain a plus, it must be percent-encoded before it goes into a query string — no exceptions.

**Delimiters inside values must be encoded too.** A search for `a&b=c` has to travel as:

```text
?filter=a%26b%3Dc   →   filter = "a&b=c"
```

Left raw, `?filter=a&b=c` parses as two parameters — `filter=a` and `b=c` — and your search silently loses half its text. The same applies to `%` itself: a literal percent sign is `%25`, so `?q=100%25` decodes to `100%`. A malformed escape like `%ZZ` is not an error either; the parser leaves it as the literal text `%ZZ`, which then re-encodes to `%25ZZ` if you serialise it again.

**Non-ASCII text is UTF-8 bytes, percent-encoded.** `?name=J%C3%BCrgen&city=S%C3%A3o+Paulo` decodes to `Jürgen` and `São Paulo` — each `%XX` is one byte, and the bytes together form the character. This is also why truncating an encoded string by character count can slice a character in half.

The safe way to build a query string is to never concatenate raw values. Let the parser encode for you:

```js
const p = new URLSearchParams();
p.append("q", "a&b=c");
p.append("tag", "red");
p.append("tag", "blue");
p.toString(); // "q=a%26b%3Dc&tag=red&tag=blue"
```

`append()` (not `set()`, which deletes earlier values of the same key) plus `toString()` handles every case above. `encodeURIComponent` works for a single value — `encodeURIComponent("a&b=c+d e")` gives `a%26b%3Dc%2Bd%20e` — but building the whole string with `URLSearchParams` is harder to get wrong.

## Empty, missing, and flag parameters are three different things

```text
?flag&empty=&x=1
```

parses to `[["flag",""],["empty",""],["x","1"]]`. A key with no `=` at all (`flag`) and a key with an empty value (`empty=`) both give you the empty string — indistinguishable after parsing, and both different from a missing key, where `p.get("missing")` returns `null`. If your code treats "absent", "present but empty", and "present as a flag" as the same state, decide that deliberately; the parser will not decide it for you. Note also that serialising turns `flag` into `flag=`, so a round-trip is not byte-for-byte identical.

Two more shapes worth recognising: `?a=1&&b=2` has an empty piece between the ampersands, which parsers skip, and `?=orphan` is a pair with an empty *key* — legal to parse, almost certainly a bug in whatever generated the link. And a semicolon is not a separator in modern parsing: `?semi=a;b=2` is one pair, `semi` = `a;b=2`, whatever older conventions suggested.

## Tracking parameters: reading UTM tags, and stripping them

The parameters you did not put there are usually tracking tags. The UTM family is the standard example:

```text
?utm_source=facebook&utm_medium=social&utm_campaign=ai-trend-wire&color=red
```

`utm_source` says where the click came from, `utm_medium` the channel type, `utm_campaign` which push it belonged to; `utm_term` and `utm_content` exist for finer detail. They are ordinary parameters — your page works identically without them — which is exactly why they accumulate: every share, redirect, and newsletter tool adds its own, alongside click IDs like `gclid` and `fbclid`.

Two practical rules:

- **Read them once, then clean the URL.** If you use UTM values for analytics, capture them on landing and then remove them from the address bar (for example with `history.replaceState`) so a copied link does not credit the wrong campaign and your own parameters stay readable. Deleting is surgical: `p.delete("utm_source")` removes that key and leaves `color=red` untouched.
- **Strip before you share or store.** A link you paste into a doc, a ticket, or a database should usually be the canonical one — scheme, host, path, and only the parameters that change what the page shows. Tracking parameters make identical pages look different to caches, deduplication, and anyone reading the link. When in doubt, parse the link, keep the keys you recognise as functional, and drop the rest.

The [Kriyano Query String Parser](/tools/query-string-parser/) is built for exactly this inspection: paste the full URL and it lists every pair decoded, in order, so repeated keys and tracking tags are visible instead of buried in one long string. For the parts outside the query — scheme, host, path, fragment — the companion [Kriyano URL Parser](/tools/url-parser/) shows the full breakdown.

## A 60-second debugging checklist

When a link behaves strangely, check in this order:

1. **Split it.** Parse the URL and list the pairs. Count them — an unexpected extra pair usually means an unencoded `&` or `=` inside a value.
2. **Look for repeats.** Any key appearing twice needs a `getAll`-style read on the receiving end, in whatever framework that is.
3. **Hunt the plus signs.** A `+` where a space does not belong means a literal plus was not encoded as `%2B`.
4. **Check empty vs missing.** `""` and `null` are different answers; make sure the code handles the one it will actually get.
5. **Separate function from tracking.** Identify which parameters change the page and which are `utm_*` or click IDs riding along — then decide whether the tracking ones should be there at all.

Query strings are a small format with sharp edges, but every edge above is mechanical once you have seen it. Parse, do not eyeball — and let `URLSearchParams` do the encoding when you build the next link.
