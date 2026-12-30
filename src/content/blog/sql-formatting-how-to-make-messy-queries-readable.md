---
title: "SQL Formatting: How to Make Messy Queries Readable (and What Not to Auto-Format)"
description: "A formatter can't fix a bad query, but it can make a good one readable in seconds. Worked before-and-after examples, the five rules that do most of the work, leading vs trailing commas, and the cases where auto-formatting makes things worse."
pubDate: 2026-12-07
category: "Developer Tools"
tags: ["sql", "formatting", "developer-tools"]
relatedTool: "/tools/sql-formatter/"
---

Every developer has met this query: one long line, copied from a log file or spat out by an ORM, that technically works and is completely unreadable.

```sql
select u.id,u.name,u.email,count(o.id) as order_count,sum(o.total) as lifetime_value from users u left join orders o on o.user_id=u.id where u.created_at>='2026-01-01' and u.status='active' group by u.id,u.name,u.email having count(o.id)>0 order by lifetime_value desc limit 20;
```

Nothing about it is wrong. It will run. But try answering a simple question from it — which tables does it touch? What is it filtering on? — and you have to parse it character by character. Formatting does not change what a query does. It changes how fast a human can understand it, and that is the whole point.

## The same query, formatted

Here is that query after a formatter has done its job:

```sql
SELECT
    u.id,
    u.name,
    u.email,
    COUNT(o.id) AS order_count,
    SUM(o.total) AS lifetime_value
FROM users u
LEFT JOIN orders o
    ON o.user_id = u.id
WHERE u.created_at >= '2026-01-01'
    AND u.status = 'active'
GROUP BY u.id, u.name, u.email
HAVING COUNT(o.id) > 0
ORDER BY lifetime_value DESC
LIMIT 20;
```

Same query, same result. Now the structure is visible at a glance: five columns selected, two tables joined, two filters, one grouping, one sort. That is what formatting buys you — not correctness, but comprehension. You can paste this into the free [Kriyano SQL Formatter](/tools/sql-formatter/) and get exactly this layout in one click, with the work done in your browser and nothing uploaded.

## The five rules that do most of the work

You do not need a 40-page style guide. Five rules cover almost everything, and every formatter worth using enforces them:

### 1. Keywords in uppercase, identifiers in lowercase

SQL keywords are case-insensitive — `select`, `SELECT` and `Select` all mean the same thing to the database — so this is purely a reading aid. Uppercase keywords (`SELECT`, `FROM`, `WHERE`, `JOIN`) against lowercase table and column names creates instant visual contrast between the skeleton of the query and your data. It is the convention most published style guides recommend, including GitLab's and Mozilla's. Some teams prefer all-lowercase, arguing that syntax highlighting already separates keywords from identifiers; that is a reasonable choice too. The only real mistake is mixing the two in the same codebase.

### 2. One clause per line

`SELECT`, `FROM`, `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `LIMIT` — each starts its own line. A reader scanning down the left edge should see the query's structure immediately, without reading a single column name.

### 3. One column per line in long lists

Once a `SELECT` lists more than three or four columns, give each its own line. Long comma-separated runs on one line are where typos hide — and where a one-line diff in version control becomes impossible to review, because changing one column rewrites the whole line. Short queries with two or three columns can stay on one line; the rule is about lists long enough to scroll.

### 4. Indent the details, and lead conditions with AND / OR

Everything belonging to a clause sits indented one level under it: the columns under `SELECT`, the conditions under `WHERE`, the `ON` condition under its `JOIN`. Put `AND` or `OR` at the start of each condition line rather than the end. Two benefits: you can comment out a single condition by prefixing one line with `--`, and the logic reads down the left edge instead of hiding at the ends of lines.

### 5. Use meaningful aliases, and qualify your columns

`u` for users and `o` for orders are fine; `a`, `b`, `c` are not. Once a query joins more than one table, qualify every column with its alias (`u.id`, not `id`). It costs a few characters and removes a whole class of "which table did this come from?" questions — and it prevents ambiguous-column errors when two tables share a column name.

## Leading commas or trailing commas?

This is the most argued-about formatting choice, and both sides have a point.

```sql
-- Trailing commas: the familiar style
SELECT
    u.id,
    u.name,
    u.email
FROM users u;

-- Leading commas: the analytics-team style
SELECT
    u.id
    , u.name
    , u.email
FROM users u;
```

Trailing commas read like normal prose and are what most developers expect. Leading commas look odd at first, but they have a real practical advantage: adding or removing a column in the middle of the list touches exactly one line, so the diff is clean — and the classic trailing-comma bug, a dangling comma after the final column when you delete the last line, simply cannot happen, because the comma belongs to the line being added, not the line before it. Leading commas are common in analytics and dbt projects; trailing commas dominate application code.

Pick one per codebase and let your formatter enforce it. Mixed styles in the same file are worse than either choice.

## Laying out CTEs and subqueries

Common table expressions (CTEs) are where unformatted SQL gets truly unreadable, because the query nests inside itself. The convention: each CTE gets its own block, indented one level, with the main query starting fresh after it.

```sql
WITH active_users AS (
    SELECT
        id,
        email,
        created_at
    FROM users
    WHERE status = 'active'
),
recent_orders AS (
    SELECT
        user_id,
        COUNT(*) AS order_count,
        SUM(total) AS lifetime_value
    FROM orders
    WHERE created_at >= '2026-01-01'
    GROUP BY user_id
)
SELECT
    a.email,
    r.order_count,
    r.lifetime_value
FROM active_users a
JOIN recent_orders r
    ON r.user_id = a.id
ORDER BY r.lifetime_value DESC;
```

The same principles apply to subqueries: indent the inner query one level deeper than the outer one, and put the closing parenthesis on its own line so the nesting is visible. If a query needs three levels of nesting to express, that is usually a sign to extract a CTE instead — formatting can reveal a structure problem, but it cannot fix one.

## What NOT to auto-format

Formatters are layout tools, not understanding tools. They re-arrange text; they do not check meaning. Here is where auto-formatting goes wrong, or at least does not help:

**Formatting is not validation.** A beautifully formatted query can still reference a column that does not exist, join on the wrong key, or return the wrong rows. Formatting changes presentation, not semantics — the same distinction as decoding a token versus verifying it, which our guide to [decoding a JWT safely](/blog/how-to-decode-a-jwt-safely/) explains for authentication. Always run a query against a safe database environment before trusting it.

**Formatting is not optimisation.** A formatted query runs no faster than the messy original. Slow queries need execution plans, indexes and data distribution — not prettier whitespace.

**Dialect-specific syntax trips up lightweight formatters.** PostgreSQL, MySQL, SQL Server and Snowflake each have syntax the others do not: window functions with special frames, proprietary date functions, procedural blocks. A lightweight formatter — including the [Kriyano SQL Formatter](/tools/sql-formatter/), which is designed for common `SELECT`, `INSERT`, `UPDATE` and `DELETE` statements rather than as a full dialect parser — may lay out dialect-specific code oddly or not understand it at all. Check the output before you commit it, and use a dialect-aware formatter for stored procedures and procedural code.

**String literals are off-limits.** A formatter must never rewrite the contents of a quoted string, and a good one will not — but that also means SQL keywords inside a string stay exactly as they are. If your query builds dynamic SQL inside a string literal, no formatter will make the inner SQL readable. Extract it instead.

**Minifying is formatting in reverse — and it has a trap.** Stripping a query back to one line is useful when embedding SQL in application code or pasting it into a log, and most formatters can do it. But a `--` line comment swallows everything after it on the same line, so naively joining lines turns the rest of your query into a comment. Strip comments before minifying, or use `/* */` block comments in code you plan to minify. The [Kriyano JSON Minifier](/tools/json-minifier/) is the same idea for a different format: remove the whitespace when a machine is the reader, keep it when a human is.

**Never run untrusted SQL just because it formatted cleanly.** A formatted query is no safer than an unformatted one. Formatting success says nothing about what the query does.

## Picking a formatter

The right tool depends on where the SQL lives:

| Tool | Best for | What to know |
| --- | --- | --- |
| [Kriyano SQL Formatter](/tools/sql-formatter/) | One-off queries, pasted from logs or generated code | Free, runs entirely in your browser, nothing uploaded; lightweight, so dialect-specific syntax may need manual review |
| SQLFluff | Teams that want formatting plus lint rules, enforced in CI | Open source, 25+ dialects, auto-fixes many violations, works with dbt and Jinja templates |
| sqlfmt | dbt projects that want one opinionated style | Zero configuration by design — consistency over customisation |
| pgFormatter | PostgreSQL scripts and PL/pgSQL | The long-standing PostgreSQL beautifier, with extensive configuration options |
| sql-formatter (JS library) | Formatting SQL inside your own app or editor plugin | MIT-licensed, many dialects, ships VSCode and Vim extensions plus a Prettier plugin; style options are limited |
| sqlparse (Python) | Scripts that format SQL as part of a pipeline | A non-validating parser with a `format()` function offering reindent, keyword case and comment stripping |

For most solo developers, the pattern is simple: a browser formatter for the one-off paste, and a project-level formatter (SQLFluff or sqlfmt) wired into the editor and CI the moment SQL becomes a shared file. The worst option is no formatter at all, with every developer hand-formatting to personal taste — that is how a codebase ends up with five styles in one file.

## A house style you can copy

If you are starting from scratch, adopt this and stop debating it:

- Uppercase keywords, lowercase snake_case identifiers.
- One clause per line; one column per line once there are more than three.
- Two-space indentation; conditions led by `AND` / `OR` at the line start.
- Trailing commas, unless your team works mostly in analytics — then leading commas.
- Explicit join types (`LEFT JOIN`, never bare `JOIN` when you mean outer), `ON` on its own indented line.
- Never comma-join in `FROM` with the conditions in `WHERE` — it hides which conditions are join keys and which are filters, and it is how accidental cross joins happen.
- CTEs over nested subqueries whenever the query nests more than one level deep.

Then put the formatter in your editor so the style is automatic, not a matter of discipline. The goal was never beautiful SQL for its own sake — it is queries a teammate can read, review and debug without having to re-parse them first. That is a small investment with a daily payoff, and it starts with the next query you paste.
