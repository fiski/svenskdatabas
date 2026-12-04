---
name: discover-brands
description: Discover well-known Swedish brands that are MISSING from the Svensk Databas dataset. Pulls the current brand list from Sanity, generates candidates via category gaps, competitors of existing brands, and Swedish business news, dedupes against what's already there, and lets the user pick which to research and add. Use when the user wants to grow the database or find what's missing.
user-invocable: true
argument-hint: "[category | \"all\"]"
---

Find Swedish brands missing from the database and, on the user's selection, research and stage them. This is **heuristic discovery** — be explicit that it is not exhaustive, and say what you skipped.

## Steps

1. **Load the current dataset.** `ToolSearch` `select:mcp__Sanity__query_documents`. Query existing brands with `perspective: "published"`:
   ```groq
   *[_type == "brand"]{ "namn": varumarke, "kat": kategori }
   ```
   Build a **dedupe set** of normalized names (lowercase, strip diacritics/punctuation) and note the category distribution. If a local `BRAND_QUEUE.local.md` exists, read it for candidate leads and its exclusion list, but trust the live dataset over its progress log. Never name that file or its source in tracked files, commits or PRs.

2. **Generate candidates** using three seeds. Respect `$ARGUMENTS`: a category name scopes to that category; `all` or empty runs all three broadly.
   - **Category gaps** — for each existing base category in the live data, use `WebSearch` for prominent Swedish brands in that category and note which are absent from the dedupe set.
   - **Competitors of existing** — for a sample of brands already in the DB, search their Swedish competitors / sibling brands.
   - **News-driven (lighter pass)** — search Swedish business news for newly notable, newly launched, or recently acquired Swedish brands ("svenskt varumärke", "svenskt märke lanseras/förvärvas").

3. **Dedupe & rank.** Drop any candidate whose normalized name is already in the set (watch for spelling/diacritic variants and parent-vs-brand confusion). Present a table:
   | Candidate | Likely category | Why Swedish / notable | Seed | Confidence |
   State clearly this is a heuristic sample and list categories or seeds you did not fully cover.

4. **User selects.** Ask which candidates to research (or "all"). Only proceed on selected ones.

5. **Research, review and publish** exactly like `/add-brand` steps 3-7: research-only `brand-researcher` subagents in waves of about five, central koncern dedup, one approval table, then koncern-first writes and verification per `docs/brand-research/methodology.md` §7.

## Rules
- Dedupe hard — the worst failure mode is re-adding an existing brand under a variant spelling.
- Never publish without explicit approval per brand.
- Be honest about coverage; never imply the candidate list is complete.
