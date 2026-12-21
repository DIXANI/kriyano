---
title: "URL Parser Deep-Dive: What Each Part of a URL Really Does"
description: "Scheme, host, port, path, query and fragment each have a job — and a few traps. A worked deep-dive with real parsed examples, percent-encoding rules, and the mistakes that break links, redirects and API calls."
pubDate: 2026-12-21
category: "Developer Tools"
tags: ["url", "url-parser", "percent-encoding", "web-development", "developer-tools"]
relatedTool: "/tools/url-parser/"
draft: false
---

A URL looks like one string, but it is really six smaller decisions glued together. When a link breaks, a redirect loops, or an API call returns data for the wrong filter, the bug is almost never "the URL" as a whole — it is one part being read differently than you expected.

This deep-dive takes a URL apart piece by piece, shows what a real parser does with each part (the examples below were run through the WHATWG `URL` parser that browsers and Node.js share), and flags the traps worth checking before you ship a link. When you want to inspect one of your own, paste it into the free [Kriyano URL Parser](/tools/url-parser/) and compare each field against this guide.

## The anatomy, in one line

```text
https://shop.example.com:443/products/blue%20shoes?color=red&size=42#reviews
└─┬─┘   └───────┬──────┘└┬┘└──────────┬─────────┘└────────┬────────┘└───┬───┘
scheme        host      port          path               query       fragment
```

The generic shape comes from RFC 3986: `scheme://authority/path?query#fragment`, where the authority is `[userinfo@]host[:port]`. Browsers parse with the WHATWG URL Standard instead, which agrees on the parts but is more forgiving about messy input — it strips stray spaces and tabs, lowercases the scheme and host, and normalises some things you might not expect. That difference between "what I typed" and "what the parser kept" is where most URL bugs live.

Here is what the parser actually kept from the example above:

| Part | You typed | Parser kept | Why |
|---|---|---|---|
| Scheme | `https` | `https:` | Lowercased, colon included in the API |
| Host | `shop.example.com` | `shop.example.com` | Lowercased |
| Port | `443` | *(empty)* | 443 is the default for HTTPS, so it is dropped |
| Path | `/products/blue%20shoes` | `/products/blue%20shoes` | Case and encoding preserved |
| Query | `?color=red&size=42` | `?color=red&size=42` | Kept as-is; parsed separately into pairs |
| Fragment | `#reviews` | `#reviews` | Kept client-side only |

## Scheme: how to talk, not where

The scheme (`https`, `http`, `mailto`, `tel`, `data`, your app's custom scheme) tells the client *how* to handle the address. It ends at the first colon. The `//` that follows in web URLs introduces the authority — which is why `mailto:someone@example.com` has no slashes: there is no host to talk to.

Two practical consequences:

- **Scheme decides the default port** — 80 for HTTP, 443 for HTTPS — and whether the connection is encrypted.
- **Scheme is half of your origin.** `http://example.com` and `https://example.com` are different origins for cookies, CORS and storage, even though they look like "the same site". A page that works over HTTPS and breaks over HTTP is often an origin mismatch, not a server bug.

A URL that starts with `//` and no scheme is protocol-relative: it inherits the current page's scheme. `//cdn.example.com/app.js` on an HTTPS page loads over HTTPS. Handy in templates, surprising when you paste one into a context with no base page.

## Authority: userinfo, host and port

The authority is everything between `//` and the next `/`, `?` or `#`.

**Host** is the part people read right-to-left: top-level domain, then domain, then subdomains. `shop.example.com` and `example.com` are different hosts, and `example.com.evil.com` is a subdomain of `evil.com`, not of `example.com` — the classic phishing shape. Hosts are case-insensitive and get lowercased. International names are converted to Punycode: `https://münchen.example/` is stored and sent as `https://xn--mnchen-3ya.example/`, which is why a copied link sometimes looks nothing like what was in the address bar.

**Port** only appears when it is not the scheme's default. `https://api.example.com:8443/` keeps `:8443`; writing `:443` on an HTTPS URL is harmless but pointless, since the parser drops it. Port is the third piece of the origin, so `example.com:8443` cannot read cookies or storage set by `example.com`.

**Userinfo** — the `user:password@` before the host — still parses, but treat it as a red flag. Credentials in URLs leak into logs, browser history and referrer headers, and browsers restrict subresource loads that carry them. If you are debugging a link with an `@` in it, check which side of the `@` the real host is on before you trust it.

## Path: the part the server routes on

The path identifies the resource on that host: `/products/blue%20shoes`. Three rules cause most surprises:

1. **Paths are case-sensitive.** `/Path` and `/path` are two different URLs. Hosts forgive capital letters; paths do not.
2. **Dot segments are resolved, not sent.** `/a/b/../c` becomes `/a/c`, and even the encoded form counts: parsing `HTTPS://EXAMPLE.com/Path/%2e%2e/admin` gives you `https://example.com/admin` — scheme and host lowercased, and the `..` segment walked back up. If you build paths by concatenating user input, this is how directory-traversal bugs are born.
3. **A slash inside a value must be encoded.** If a product name or filename legitimately contains `/`, it has to travel as `%2F`, or the server will read it as an extra path segment and route somewhere else entirely.

## Query: pairs by convention, not by law

Everything after the first `?` and before any `#` is the query. RFC 3986 only calls it non-hierarchical data; the familiar `key=value&key=value` shape is a convention from HTML forms, formalised as `application/x-www-form-urlencoded`. That convention has specifics worth knowing:

- **Keys can repeat.** `?tag=a&tag=b` is legal, and a proper parser returns both values. Code that reads only the first (or last) one is a common source of "my filter ignores the second tag" bugs.
- **`+` means space here — and only here.** In a query, `q=hello+world` decodes to `hello world`. In a path, `+` is a literal plus sign: `/a+b` stays `/a+b`. Mixing these up corrupts search terms and filenames in opposite directions.
- **Delimiters inside values must be encoded.** A search for `a&b=c` has to travel as `?q=a%26b%3Dc`. Left raw, `?q=a&b=c` parses as two parameters, `q=a` and `b=c`, and your search silently loses half its text.

When the query is the part you are debugging — repeated keys, tracking parameters, encoding — the [Kriyano Query String Parser](/tools/query-string-parser/) breaks it into individual pairs so you can see exactly what the server will receive.

## Fragment: the part that never leaves the browser

Everything after `#` is the fragment. It is **never sent to the server** — not in the request line, not in logs, not to your analytics backend. It exists for the client: jumping to a section (`#reviews`), driving a single-page app's router, or, in older OAuth flows, carrying a token that deliberately stays off the wire.

So if a value "works in the browser but the server never sees it", check whether it is sitting after a `#`. And remember the flip side for sharing links: everything after `#` can be stripped by whoever copies the URL, so never put anything essential there.

## Percent-encoding: the glue rules

URLs are ASCII. Anything else — spaces, emoji, accented letters, or a reserved character used as data — is percent-encoded: each UTF-8 byte becomes `%` plus two hex digits. `é` is two bytes, so `café` travels as `caf%C3%A9`. The characters that never need encoding are the unreserved set: `A–Z a–z 0–9 - . _ ~`.

The practical rule is to encode *values*, not whole URLs:

```js
encodeURIComponent("a&b=c d/e?f#g");
// "a%26b%3Dc%20d%2Fe%3Ff%23g"

new URLSearchParams({ q: "hello world", next: "/a?b=c&d=e" }).toString();
// "q=hello+world&next=%2Fa%3Fb%3Dc%26d%3De"
```

Encoding a whole assembled URL double-encodes the delimiters you meant to keep (`%3F` instead of `?`), which produces links that look almost right and route nowhere. This is the same family of mistake as treating Base64 as encryption — the encoding layer is doing exactly what you asked, just not what you meant; our [Base64 guide](/blog/base64-explained-with-real-examples-when-to-encode-when-not-to/) covers that side of it.

## Parse with a parser, not with string splitting

Every modern runtime ships the WHATWG parser. Use it instead of `split("/")` or a regex:

```js
const u = new URL("https://user:pass@api.example.com:8443/v1/orders?tag=a&tag=b&q=hello+world");

u.protocol;              // "https:"
u.hostname;              // "api.example.com"
u.port;                  // "8443"
u.pathname;              // "/v1/orders"
u.origin;                // "https://api.example.com:8443"
[...u.searchParams];     // [["tag","a"],["tag","b"],["q","hello world"]]
```

Note what is *not* in the origin: no userinfo, no path, no query, no fragment. Origin is scheme + host + port, full stop — which is why moving a page to a new path never breaks CORS, but moving it to a new subdomain or port does.

Relative URLs resolve against a base, and each form behaves differently: `/tools/url-parser/` starts from the host root, `../` walks up one segment, `?page=2` keeps the path and replaces the query, and `#top` changes only the fragment. If a link works on one page and breaks on another, it is usually a relative URL resolving against a different base than you pictured.

## A 60-second URL debugging checklist

1. Paste the URL into the [URL Parser](/tools/url-parser/) and read each field — do not eyeball the raw string.
2. Check the host from the right: is the real domain what you think it is, with no surprise `@` or extra subdomain?
3. Confirm scheme and port match the environment you meant (staging vs production hides here).
4. Look for unencoded `&`, `=`, `#`, `?` or spaces inside query values.
5. Check whether anything important sits after `#`, where the server will never see it.
6. If a value contains `+`, decide whether it means space (query) or a literal plus (path).
7. Rebuild the URL with `URL` / `URLSearchParams` instead of string concatenation, and compare.

URLs reward precision and punish guessing. Once you can name which part does what — and which parts the parser quietly rewrites — most "broken link" mysteries solve themselves in about a minute.
