---
title: "Unix Timestamps: Seconds vs Milliseconds, and the Off-by-1000 Bug"
description: "A 10-digit timestamp is seconds, a 13-digit one is milliseconds — mix them up and your dates land in 1970 or the year 57970. How to tell them apart on sight, convert safely in JavaScript, Python and SQL, and avoid the JWT exp trap."
pubDate: 2026-12-12
category: "Developer Tools"
tags: ["unix-timestamp", "epoch", "developer-tools", "javascript"]
relatedTool: "/tools/timestamp-converter/"
draft: false
---

Your API returns `1767225600`. Your frontend renders it as **21 January 1970**. Nothing crashed, no error was logged — the date is just quietly wrong by a factor of a thousand.

That is the off-by-1000 bug, and it is probably the most common timestamp bug in production code. The cause is simple: half the software world counts Unix time in **seconds**, the other half in **milliseconds**, and both call the result "a timestamp." This guide shows you how to tell them apart on sight, convert between them safely in the languages you actually use, and spot the specific places — JWTs especially — where the trap is set for you. You can check every example below in the free [Kriyano Unix Timestamp Converter](/tools/timestamp-converter/) as you read.

## What a Unix timestamp actually is

A Unix timestamp (also called epoch time or POSIX time) is a count of **seconds** since **1970-01-01 00:00:00 UTC**, ignoring leap seconds. That starting point is the Unix epoch. Some reference points worth memorising:

| Timestamp (seconds) | Date and time (UTC) |
| --- | --- |
| `0` | 1970-01-01 00:00:00 |
| `1000000000` | 2001-09-09 01:46:40 |
| `1700000000` | 2023-11-14 22:13:20 |
| `1767225600` | 2026-01-01 00:00:00 |
| `2147483647` | 2038-01-19 03:14:07 |

Two properties make timestamps so popular. First, they have **no timezone**: `1767225600` is the same instant everywhere on Earth, and timezones only enter when you format it for a human. Second, arithmetic is trivial — "15 minutes ago" is `now - 900`, no calendar logic required.

Negative values are legal and mean "before 1970": `-1` is 1969-12-31 23:59:59 UTC. Keep that in mind before writing validation that rejects them.

## The digit-count rule: tell the unit on sight

For any date in the modern era, you can identify the unit just by counting digits:

| Digits | Unit | Example (2026-01-01 00:00 UTC) | Who uses it |
| --- | --- | --- | --- |
| 10 | seconds | `1767225600` | Unix tools, Python, PHP, Go, JWT claims, PostgreSQL epoch |
| 13 | milliseconds | `1767225600000` | JavaScript `Date.now()`, Java `System.currentTimeMillis()` |
| 16 | microseconds | `1767225600000000` | Some databases, tracing and log systems |
| 19 | nanoseconds | `1767225600000000000` | Go `UnixNano()`, high-resolution timers |

The rule works because the current epoch value sits comfortably inside the 10-digit range for seconds: it crossed into 10 digits in September 2001 and will not reach 11 digits until the year 2286. So for anything resembling a present-day date:

- **Around 1.7–1.8 billion → seconds.**
- **Around 1.7–1.8 trillion → milliseconds.**

One caution: the digit rule is a diagnostic, not a parser. A timestamp for the year 1999 in seconds has 9 digits, and a millisecond timestamp for 1970 has very few. If your code accepts timestamps from outside, decide the unit from the API contract, not from the length — or, if you must guess, guess with an explicit range check and log when the guess is ambiguous.

## How the bug presents

There are only two directions to get it wrong, and each has a signature symptom:

**Seconds fed to a millisecond API → dates in January 1970.** JavaScript's `new Date(value)` expects milliseconds. Pass it seconds and you get a moment a few weeks after the epoch:

```js
new Date(1767225600);        // 1970-01-21T10:53:45.600Z  ✗
new Date(1767225600 * 1000); // 2026-01-01T00:00:00.000Z  ✓
```

**Milliseconds fed to a seconds API → dates tens of thousands of years out.** Pass `1767225600000` where seconds are expected and the result lands around the year 57970 — or, in systems with narrower types, overflows into an error or a wrapped negative value.

So the debugging shortcut is: **1970 means you forgot to multiply by 1000; a far-future year means you multiplied (or failed to divide) when you shouldn't have.** You rarely need to look further than the rendered date to know which fix to apply.

## Converting safely, language by language

### JavaScript / TypeScript

JavaScript's `Date` is millisecond-based throughout: `Date.now()` and `date.getTime()` return milliseconds, and `new Date(number)` takes milliseconds.

```js
// Now, in seconds (for APIs and JWT claims)
const nowSeconds = Math.floor(Date.now() / 1000);

// Seconds from an API → Date
const date = new Date(secondsFromApi * 1000);

// Date → seconds
const seconds = Math.floor(date.getTime() / 1000);
```

Use `Math.floor`, not rounding, when converting "now" to seconds — a token or cache entry should never claim to be from the future. And do the conversion in exactly one place: name variables `createdAtMs` / `createdAtSec` (or `createdAt` for a `Date`) so the unit is visible at every call site. Most off-by-1000 bugs survive because a bare number named `timestamp` gives the reader nothing to check against.

### Python

Python is second-based: `time.time()` returns seconds as a float, and `datetime.fromtimestamp()` takes seconds.

```python
import time
from datetime import datetime, timezone

now_seconds = int(time.time())

# Seconds → aware datetime (always pass tz)
dt = datetime.fromtimestamp(1767225600, tz=timezone.utc)
# 2026-01-01 00:00:00+00:00

# Milliseconds from a JS client → datetime
dt = datetime.fromtimestamp(1767225600000 / 1000, tz=timezone.utc)
```

Two Python traps: forgetting `tz=timezone.utc` gives you a naive datetime in the server's local time, which then shifts depending on where the code runs; and passing milliseconds straight to `fromtimestamp` raises an overflow error on most platforms — annoying, but at least it fails loudly instead of silently landing in 1970.

### SQL

PostgreSQL's `EXTRACT(EPOCH FROM ...)` returns seconds (as a numeric with fractional part), and `to_timestamp(seconds)` converts back:

```sql
SELECT EXTRACT(EPOCH FROM now());        -- seconds, e.g. 1767225600.123
SELECT to_timestamp(1767225600);         -- 2026-01-01 00:00:00+00
SELECT to_timestamp(1767225600000 / 1000.0);
```

MySQL's `UNIX_TIMESTAMP()` likewise returns seconds, and `FROM_UNIXTIME(seconds)` converts back. If a JavaScript client sends you milliseconds to store or compare in SQL, divide by 1000 at the boundary — do not store a 13-digit value in a column everyone else treats as seconds.

## The JWT trap

JWTs are where this bug bites hardest, because the two sides of the conversation use different units by specification. The registered claims `exp` (expiry), `iat` (issued at) and `nbf` (not before) are *NumericDate* values: **seconds** since the epoch, per RFC 7519. JavaScript, where most tokens get checked in the browser, works in milliseconds. That mismatch produces two classic failures:

```js
// ✗ Always true: milliseconds are ~1000× larger than exp in seconds,
//   so every token looks expired.
if (Date.now() > payload.exp) { /* log out */ }

// ✓ Compare in the same unit.
if (Math.floor(Date.now() / 1000) >= payload.exp) { /* log out */ }
```

And when minting a token in JavaScript:

```js
// ✗ exp ends up ~1000× too large — the token effectively never expires.
const exp = Date.now() + 3600;

// ✓ One hour from now, in seconds.
const exp = Math.floor(Date.now() / 1000) + 3600;
```

The second one is the dangerous direction: instead of an obvious breakage, you silently issue tokens that stay valid for decades. If you decode tokens by hand, our guide on [how to decode a JWT safely](/blog/how-to-decode-a-jwt-safely/) covers checking `exp` alongside signature verification, and the [Kriyano JWT Decoder](/tools/jwt-decoder/) shows the claims as readable dates so you can sanity-check them.

## Timezones: the other half of timestamp bugs

A timestamp itself is timezone-free, but the moment you convert to or from a human date, a timezone sneaks in. The rules that keep you safe:

1. **Store and transmit timestamps (or UTC ISO strings); format in local time only at display.** Never store a naive local datetime and hope every reader shares your timezone.
2. **When parsing a date string, include the offset.** `new Date("2026-01-01T00:00:00Z")` is unambiguous; without the `Z`, date-time strings are read as local time, so the same code produces different timestamps on different machines.
3. **When debugging, convert to UTC first.** Paste the value into the [timestamp converter](/tools/timestamp-converter/), read the UTC line, and only then reason about local offsets. Half of all "off by a few hours" reports are a correct timestamp displayed in an unexpected zone.

## The 2038 limit, briefly

The largest value a signed 32-bit integer can hold is `2147483647` — 03:14:07 UTC on 19 January 2038. Systems that store Unix time in a signed 32-bit field overflow one second later and wrap to 13 December 1901. Modern 64-bit systems are unaffected for practical purposes (a signed 64-bit count of seconds lasts roughly 292 billion years), but the risk lingers in old embedded devices, legacy file formats, and database columns with 32-bit ranges — MySQL's `TIMESTAMP` type, for example, tops out at that same 2038 second. If you are designing a schema today, use a 64-bit integer or a native datetime type, and check any column that will hold dates beyond 2038, such as subscription end dates or long-lived tokens.

## A checklist you can actually use

- Count the digits: 10 = seconds, 13 = milliseconds (for modern dates).
- Name variables with their unit: `expiresAtSec`, `createdAtMs`.
- Convert at the system boundary, once — API layer in, database layer out — never scattered through business logic.
- In JavaScript, multiply seconds by 1000 before `new Date(...)`; divide `Date.now()` by 1000 before sending seconds anywhere.
- JWT `exp`/`iat`/`nbf` are always seconds. Compare against `Math.floor(Date.now() / 1000)`.
- A rendered date in January 1970 means missing ×1000; a year in the tens of thousands means an extra ×1000.
- Keep timestamps in UTC; apply timezones only when displaying.
- Use 64-bit storage so 2038 is someone else's problem.

Timestamps are one of those formats that look too simple to get wrong — one integer, no timezone, trivial arithmetic — right up until a factor of a thousand turns a session expiry into 1970 or a one-hour token into a permanent one. Count the digits, name the unit, convert once at the boundary, and the bug never gets in. When you need to check a value quickly, the [Kriyano Unix Timestamp Converter](/tools/timestamp-converter/) converts in both directions and shows UTC and local time side by side.
