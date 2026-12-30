---
title: "Base64, Explained With Real Examples: When to Encode, When Not To"
description: "Base64 turns binary into text — and makes it a third bigger. How the encoding actually works, the size math on real examples, when a data URI or a JWT segment is the right call, the btoa Unicode trap, and the cases where encoding is the wrong answer."
pubDate: 2026-12-09
category: "Developer Tools"
tags: ["base64", "encoding", "developer-tools"]
relatedTool: "/tools/base64-encoder/"
draft: false
---

Sooner or later every developer meets a wall of text like this and has to decide what to do with it:

```text
SGVsbG8sIHdvcmxkIQ==
```

It decodes to `Hello, world!`. It is Base64 — the standard way to smuggle binary data through a channel that only accepts text. Email bodies, JSON strings, HTTP headers, URLs: none of these can carry raw bytes, so Base64 repackages those bytes as plain printable characters.

That repackaging has a price, a set of rules, and a few traps that catch people every week. This guide works through all three with real examples you can check yourself — try them in the free [Kriyano Base64 Encoder/Decoder](/tools/base64-encoder/) as you read.

## How Base64 actually works

Base64 is defined in RFC 4648. The idea is simple: take the input three bytes at a time (24 bits), split those 24 bits into four groups of 6 bits, and map each 6-bit group — a number from 0 to 63 — to one character from a 64-character alphabet:

```text
A–Z  a–z  0–9  +  /
```

The classic worked example uses the word `Man`:

```text
M = 01001101    a = 01100001    n = 01101110

010011 010110 000101 101110
  19     22     5      46
   T      W     F      u

Man → TWFu
```

Three bytes in, four characters out. When the input length is not a multiple of three, the encoder pads the final group with zero bits and marks the missing characters with `=`:

```text
Man → TWFu      (3 bytes, no padding)
Ma  → TWE=      (2 bytes, one = )
M   → TQ==      (1 byte, two == )
```

The padding is not decoration. It tells the decoder how many bytes of the final group to throw away again — which is why a decoder that receives a string whose length is not a multiple of four should complain, not guess.

Two things Base64 is not: it is not compression — the output is a third *larger* than the input — and it is not encryption. There is no key, and decoding is a table lookup anyone can perform.

## The size math, measured

Every three bytes become four characters, so the encoded form is 4/3 of the original — about 33% larger, rounded up to a multiple of four characters. Measured on real input:

| Input | Encoded size | Overhead |
| --- | --- | --- |
| 1 byte (`M`) | 4 characters (`TQ==`) | +300% |
| 13 bytes (`Hello, world!`) | 20 characters (`SGVsbG8sIHdvcmxkIQ==`) | +54% |
| 100,000 bytes | 133,336 characters | +33.3% |

Small inputs suffer the worst relative overhead, because the padding dominates. Large inputs converge on exactly one third extra. That number is the whole cost-benefit analysis of Base64: if the data is small and the channel demands text, 33% is cheap. If the data is large, 33% is a tax you pay on every byte, in storage, in bandwidth, and in logs.

## When to encode: five real cases

### 1. Small images as data URIs

The single most common reason anyone encodes anything. A tiny icon or a 1×1 tracking pixel embedded directly in HTML or CSS saves an HTTP request:

```text
data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7
```

That is a 42-byte transparent GIF, all 56 characters of it. The rule of thumb is a few kilobytes at most. A 300 KB photo becomes a 400 KB string inside your HTML: it is not cached separately from the page, and the browser cannot start rendering until it has parsed the whole thing. Above a few KB, serve the file from its own URL — and convert it to WebP while you are at it.

You can also learn to recognise Base64 in the wild. Every PNG file starts with the same eight magic bytes, so every Base64-encoded PNG starts with the same characters:

```text
89 50 4E 47 0D 0A 1A 0A   →   iVBORw0KGgo=
```

If a string in a config file or an API response starts with `iVBORw0KGgo`, it is a PNG.

### 2. Binary data inside JSON

JSON strings cannot hold raw bytes, so APIs that need to carry a small binary blob — a thumbnail, a file hash, a cryptographic signature — Base64 it into a string field. This is legitimate and common. It is also the case where the 33% tax is most often paid without thinking: if the blob is large, the API should return a download URL instead of an inline payload.

### 3. HTTP Basic Auth

The `Authorization: Basic` header is `username:password`, Base64-encoded:

```text
user:password  →  dXNlcjpwYXNzd29yZA==
Authorization: Basic dXNlcjpwYXNzd29yZA==
```

Anyone who intercepts the header decodes it in one step, which is why Basic Auth is only ever acceptable over HTTPS. Encoding is not hiding.

### 4. JWT segments

A JSON Web Token is three Base64URL segments joined by dots — header, payload, signature. That is the URL-safe variant, covered below, and it is the reason you will keep meeting Base64 even if you never encode anything yourself. Our guide to [decoding a JWT safely](/blog/how-to-decode-a-jwt-safely/) walks through the segments and explains why decoding a token is not the same as verifying it; you can inspect any token in the [Kriyano JWT Decoder](/tools/jwt-decoder/).

### 5. PEM files and email

Certificates and keys are binary data wrapped in Base64 text between `-----BEGIN CERTIFICATE-----` markers (PEM, RFC 7468), and email attachments travel as Base64 inside MIME bodies (RFC 2045). MIME wraps the encoded output at 76 characters per line — a detail that matters when you decode it, as the checklist below explains.

## Standard Base64 vs Base64URL

The standard alphabet contains three characters that are hostile inside a URL: `+` means a space in a query string, `/` is a path separator, and `=` separates parameters. RFC 4648 Section 5 defines a URL-safe variant that fixes exactly that:

|  | Standard (RFC 4648 §4) | Base64URL (§5) |
| --- | --- | --- |
| Character 62 | `+` | `-` |
| Character 63 | `/` | `_` |
| Padding | `=` required | Usually omitted |
| Used for | MIME, PEM, data URIs, Basic Auth | JWTs, OAuth PKCE, URLs, filenames |

The decoded bytes are byte-for-byte identical — only the alphabet differs. If you decode a string containing `-` or `_` with a standard decoder, you get garbage or an error. Make sure the encoder and decoder agree on the alphabet, and if you stripped padding on encode, re-add it on decode to bring the length back to a multiple of four.

## When NOT to encode

**Large files.** A 300 KB image becomes 400 KB of text that cannot be cached separately, cannot be streamed, and cannot be processed until fully downloaded. Serve the file; link to it.

**Text that is already text.** JSON already carries Unicode. Encoding a plain-text field into Base64 adds 33% weight, breaks search, breaks readability in logs, and buys nothing. If the data is already text, leave it as text.

**"Hiding" a secret.** `alice:secret123` encodes to `YWxpY2U6c2VjcmV0MTIz`, which decodes with one line of code in any language. A Base64-encoded password or API key in a config file is a plain-text secret with extra steps. If it must be secret, encrypt it — encoding is not a security mechanism.

**Blobs in a database.** Storing files as Base64 text in a database column costs the 33% overhead on every row, makes the data unqueryable as binary, and is slower to read and write than a proper BLOB column or object storage.

**Trying to fix the size with compression afterwards.** Gzip the original bytes first, then encode the compressed result — never encode first and hope compression undoes the overhead. The correct order is compress, then encode.

## Doing it right in code

Base64 encodes *bytes*, and most bugs come from forgetting that strings are not bytes.

### The browser: the `btoa` Unicode trap

`btoa()` is a fossil from the 1990s. It expects a string where every character fits in one byte (Latin-1), and it has no concept of UTF-8. That produces two different failures:

```js
// ❌ Wrong bytes, no error: é is U+00E9, inside Latin-1,
//    so btoa encodes the single byte 0xE9 instead of the UTF-8 bytes 0xC3 0xA9
btoa('café');            // 'Y2Fm6Q==' — wrong. UTF-8 answer is 'Y2Fmw6k='

// ❌ Throws: 🎉 is outside Latin-1 entirely
btoa('🎉');              // InvalidCharacterError
```

The fix is to turn the string into UTF-8 bytes first, then encode those bytes:

```js
// ✅ correct: encode to UTF-8 first
function toBase64(text) {
  const bytes = new TextEncoder().encode(text); // UTF-8 bytes
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

toBase64('café');        // 'Y2Fmw6k='
toBase64('🎉');          // '8J+OiQ=='
```

You will find `unescape(encodeURIComponent(str))` recommended widely for the same job. It works, but `unescape` has been deprecated since ECMAScript 3. Use `TextEncoder`.

### Node.js: `Buffer`, and its silent-garbage gotcha

Node's `Buffer` is UTF-8 aware by default and handles binary cleanly — and since Node 16 it understands `'base64url'` as an encoding name, so you do not need a separate helper for URL-safe output:

```js
const b64 = Buffer.from('café', 'utf8').toString('base64');   // 'Y2Fmw6k='
const text = Buffer.from(b64, 'base64').toString('utf8');      // 'café'
const safe = Buffer.from('café', 'utf8').toString('base64url'); // 'Y2Fmw6k' — no padding
```

But Node's decoder does not validate. It silently skips characters outside the alphabet and decodes whatever remains:

```js
Buffer.from('!!!!', 'base64').toString();       // '' — no error
Buffer.from('aGVsbG8!!!', 'base64').toString(); // 'hello' — junk discarded
```

A corrupted payload therefore decodes to something plausible instead of failing, and the bug surfaces much later as mysterious truncation. If the input comes from outside your system, validate before decoding:

```js
const VALID = /^[A-Za-z0-9+/]*={0,2}$/;
if (!VALID.test(input) || input.length % 4 !== 0) {
  throw new Error('Not valid Base64');
}
```

### Python and the shell

```python
import base64
base64.b64encode('café'.encode('utf-8'))        # b'Y2Fmw6k='
base64.urlsafe_b64encode(b'...')                 # base64url variant
base64.b64decode('Y2Fmw6k=').decode('utf-8')    # 'café'
```

```bash
printf 'Hello, world!' | base64        # SGVsbG8sIHdvcmxkIQ==
printf 'Hello, world!' | base64 -d     # Hello, world!
```

Use `printf` (or `echo -n`) rather than plain `echo`: a trailing newline is a real byte, and it changes the output.

## Decoding problems checklist

When a Base64 string will not decode, work through these in order:

- **Wrong alphabet.** The string contains `-` or `_` — it is Base64URL, not standard Base64. Convert them back (`-` → `+`, `_` → `/`) or use a URL-safe decoder.
- **Missing padding.** The length is not a multiple of four because the encoder stripped the `=` signs. Re-add them: `str.padEnd(str.length + (4 - str.length % 4) % 4, '=')`.
- **Whitespace and line breaks.** MIME wraps Base64 at 76 characters per line, and PEM files do the same. Strip all whitespace before decoding.
- **It decoded, but the text is mojibake.** The bytes were decoded with the wrong charset — usually Latin-1 bytes read as UTF-8, or the reverse. Go back to the `café` example above: `Y2Fm6Q==` and `Y2Fmw6k=` look similar and decode to different bytes.
- **It decoded to something plausible but wrong.** Node's `Buffer.from` silently discards invalid characters. Validate the input first, as shown above.

## The decision, in one paragraph

Encode when a text-only channel has to carry binary data and the data is small: a tiny icon as a data URI, a short blob inside JSON, a token in a URL. Use the URL-safe alphabet the moment the output touches a URL, a filename, or a cookie. Do not encode large files, plain text, or anything you are trying to keep secret — for those, serve the file, leave the text alone, and encrypt the secret. And when you need to check your work, paste the value into the [Kriyano Base64 Encoder/Decoder](/tools/base64-encoder/): it handles UTF-8 and both alphabets, runs entirely in your browser, and shows the size overhead so the 33% is never a surprise.
