---
title: "XML Formatting for Real Feeds and Configs"
description: "A one-line RSS feed or config file is unreadable — and a careless formatter can quietly change its text. How to pretty-print XML safely, fix the errors that stop parsers cold, and handle CDATA, namespaces and mixed content."
pubDate: 2026-12-18
category: "Developer Tools"
tags: ["xml", "formatter", "rss", "config", "developer-tools"]
relatedTool: "/tools/xml-formatter/"
draft: false
---

XML rarely arrives looking like the tidy examples in tutorials. It arrives as one very long line: an RSS feed a generator minified, a sitemap with 500 URLs and no line breaks, a config file exported by a tool that does not believe in indentation. Formatting it — pretty-printing — is how you find the one broken item in that wall of angle brackets.

But XML formatting has a trap that JSON formatting does not. In JSON, whitespace between tokens means nothing. In XML, whitespace is text, and a parser must pass all of it to the application. A formatter that indents carelessly can change what your document *says*, not just how it looks. This guide covers both halves: making real feeds and configs readable, and doing it without corrupting them. Paste any example below into the free [Kriyano XML Formatter](/tools/xml-formatter/) to try it.

## Step 1: Start from a minified feed

Here is a small RSS 2.0 feed exactly as a generator might emit it — valid, but useless for debugging:

```xml
<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Example &amp; Co</title><link>https://example.com/</link><description>Notes on tools</description><item><title>Fish &amp; Chips, Ranked</title><link>https://example.com/fish/?ref=feed&amp;utm_source=rss</link><guid>https://example.com/fish/</guid><pubDate>Fri, 18 Dec 2026 08:00:00 +0000</pubDate></item></channel></rss>
```

Formatted with two-space indentation, the structure appears:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Example &amp; Co</title>
    <link>https://example.com/</link>
    <description>Notes on tools</description>
    <item>
      <title>Fish &amp; Chips, Ranked</title>
      <link>https://example.com/fish/?ref=feed&amp;utm_source=rss</link>
      <guid>https://example.com/fish/</guid>
      <pubDate>Fri, 18 Dec 2026 08:00:00 +0000</pubDate>
    </item>
  </channel>
</rss>
```

Now the feed's skeleton is obvious: one `rss` root, one `channel` inside it, and `item` elements inside the channel. RSS 2.0 requires exactly three channel elements — `title`, `link` and `description` — and each item needs at least a title or a description, though in practice you want `title`, `link`, `guid` and `pubDate` on every item. Notice what formatting did *not* change: `&amp;` stayed `&amp;`, in the title and inside the URL query string. That escaping is load-bearing, as the next section shows.

The same approach works on config files. A build or app config is usually element-only content — elements containing other elements, or a single text value — which is the safest kind of XML to re-indent freely.

## Step 2: When it will not format at all, it is not well-formed

A formatter cannot indent what it cannot parse, which makes it a fast well-formedness check. XML parsers are strict by design: unlike HTML parsers, they stop at the first error instead of guessing. These are the errors that account for most broken feeds and configs, with the messages a standard parser (Python's ElementTree, verified for this article) produces:

**A bare ampersand.** `&` starts an entity reference, so it must always be written `&amp;` in text and attribute values:

```xml
<title>Fish & Chips</title>
<!-- not well-formed (invalid token): line 1, column 13 -->
```

This is the single most common feed bug, and URLs cause it constantly: `?ref=feed&utm_source=rss` must be `?ref=feed&amp;utm_source=rss` inside XML, even though the browser address bar shows a plain `&`.

**An HTML entity.** XML predefines only five entities — `&lt;`, `&gt;`, `&amp;`, `&apos;` and `&quot;`. Familiar HTML entities are errors:

```xml
<p>Hello&nbsp;world</p>
<!-- undefined entity: line 1, column 8 -->
```

Use the numeric form instead: `&#160;` for a non-breaking space.

**Mismatched or overlapping tags.** Names are case-sensitive, so `<Title>` is not closed by `</title>`, and elements must nest properly — `<b><i>x</b></i>` is illegal because the elements overlap instead of nesting.

**A duplicate attribute.** `<item id="1" id="2"/>` fails with `duplicate attribute`. If a generator merges attribute sets, this is often where it goes wrong.

**An undeclared namespace prefix.** Feeds routinely use extension elements like `content:encoded` for full article HTML. The prefix must be declared, usually on the root element:

```xml
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
```

Without that declaration, `content:encoded` fails with `unbound prefix`. When you format or trim a feed by hand, never delete namespace declarations from the root just because they look like clutter — something below probably uses them.

**Something before the declaration.** If the document starts with `<?xml version="1.0" ...?>`, that must be the very first thing in the file. A blank line, a warning message printed by your generator, or a stray character before it breaks the parse before it starts.

One distinction worth keeping straight: *well-formed* means the XML obeys the syntax rules above. *Valid* means it also obeys a schema or format specification — an RSS feed can be perfectly well-formed XML and still be a broken feed because the channel is missing its `description`. Formatting checks the first; you still have to check the second.

## Step 3: The formatting trap — mixed content

Here is where XML differs from every other format you pretty-print. Consider a paragraph with inline markup, the kind of thing that appears in XHTML exports, documentation formats, and feed descriptions:

```xml
<p>Hello <b>big</b> world</p>
```

The spaces around `<b>` are content. The text of this element is `Hello big world`. A naive formatter that puts each child on its own indented line produces:

```xml
<p>
  Hello
  <b>big</b>
  world
</p>
```

That document's text is no longer the same string — it now contains newlines and indentation where single spaces used to be. Anything that concatenates the text nodes gets a different result. This is called *mixed content*: an element holding both text and child elements. The safe rule is simple:

- **Element-only content** (children are elements, with at most whitespace between them): re-indent freely. That whitespace is layout.
- **Text-only content** (`<title>Fish</title>`): keep it on one line, and do not trim or pad inside the tags unless you know the consumer ignores it.
- **Mixed content**: leave the subtree exactly as it is. Ugly and correct beats tidy and corrupted.

Two related cases deserve the same hands-off treatment. An element marked `xml:space="preserve"` is explicitly telling applications that its whitespace is significant — a formatter should copy it verbatim. And a CDATA section,

```xml
<description><![CDATA[<p>Tom & Jerry, <b>ranked</b></p>]]></description>
```

exists precisely so markup and ampersands can appear unescaped; re-indenting inside it, or "helpfully" converting it to escaped text without care, defeats the purpose. One CDATA caveat: the content cannot contain the sequence `]]>`, because that ends the section — if generated HTML might contain it, escaped text is the safer encoding.

Before trusting any formatter on a document that matters, run this 10-second test: format `<p>Hello <b>big</b> world</p>`. If the paragraph stays on one line, the formatter understands mixed content. If `<b>` lands on its own line, do not let it near your feeds.

## Step 4: Formatting decisions that make diffs readable

For configs you keep in version control, formatting choices are really diff choices:

- **Pick one indent and keep it.** Two spaces is the common default in XML tooling; four is common in enterprise codebases. Either is fine — switching between them rewrites every line and buries the real change in the diff.
- **One element per line, attributes with the tag.** Long attribute lists are the exception: when an element carries many attributes (common in UI layout and build configs), one attribute per line, aligned, makes a changed value a one-line diff.
- **Empty elements:** `<item></item>` and `<item/>` mean exactly the same thing to every XML parser. A formatter normalising to the self-closing form is safe — but do it once, in one commit, not mixed into a functional change.
- **Attribute order** is also insignificant to parsers, so a formatter may reorder attributes. Harmless for the application, noisy in a diff. Prefer a formatter that preserves the original order.
- **Keep the declaration honest.** If the file declares `encoding="UTF-8"`, the bytes must actually be UTF-8, and for a feed served over HTTP the charset in the `Content-Type` header should agree. Mismatched declarations are how accented characters turn into mojibake in feed readers.

If you are cleaning up a config that another tool regenerates, format a copy for reading and leave the generated file alone — otherwise every regeneration produces a giant formatting diff. The same logic applies to minified payloads generally; our guide to [what JSON minifying actually saves](/blog/json-minifier-vs-formatter-what-minifying-actually-saves/) covers when compact output is worth keeping as-is.

## A 2-minute checklist for a broken feed or config

1. Paste it into the [XML Formatter](/tools/xml-formatter/). If it refuses, read the first error — parsers stop at the first problem, so fix errors one at a time, top to bottom.
2. Check every `&`: in text, in titles, and especially in URLs. It should be `&amp;` everywhere it means "and".
3. Search for HTML entities (`&nbsp;`, `&copy;`, `&mdash;`) and replace them with numeric references or the literal UTF-8 character.
4. Confirm every namespace prefix used in the document is declared, and that you have not deleted a declaration while tidying the root element.
5. Confirm the structure the format requires — for RSS, one `channel` with `title`, `link` and `description`, then items with stable `guid` values so readers do not show old posts as new.
6. Look for mixed content and `xml:space="preserve"` before re-indenting anything by hand. Leave those subtrees byte-for-byte alone.
7. If indentation itself is the mystery — a file that *looks* aligned but parses wrong — the same class of problem in YAML is covered in [YAML Validation: The 5 Indentation Mistakes That Break Everything](/blog/yaml-validation-the-5-indentation-mistakes-that-break-everything/).

Format for the reader, but never at the expense of the text. In XML, the whitespace *is* data until you have proven otherwise — and once you know which parts are layout and which parts are content, a one-line feed stops being a wall and becomes a document you can actually debug.
