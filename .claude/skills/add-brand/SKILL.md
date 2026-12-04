---
name: add-brand
description: Research a named Swedish brand and add it to the Svensk Databas Sanity dataset. Runs the docs/brand-research/methodology.md workflow via research-only brand-researcher subagents, presents the proposed fields with sources, and writes and publishes only after you approve. Use when the user names one or more brands to add (e.g. "add Tretorn", "research and add Björn Borg").
user-invocable: true
argument-hint: "[brand name(s)]"
---

Research the brand(s) the user named and add them to Sanity, with a human approval gate before anything is written. The `brand-researcher` subagent does the research and returns a payload; this skill owns dedup, writes and the publish decision.

## Steps

1. **Determine the brand(s).** Use `$ARGUMENTS` if given; otherwise ask. Pass along any hints (website, legal name, category).

2. **Dedupe first.** `ToolSearch` `select:mcp__Sanity__query_documents,mcp__Sanity__create_documents,mcp__Sanity__publish_documents,mcp__Sanity__patch_documents`. Query `*[_type=="brand"]{_id, varumarke, kategori}` with `perspective: "published"` and drop any brand whose normalized name (casefolded, no diacritics or punctuation) already exists. Say so rather than re-adding it.

3. **Dispatch researchers.** One `brand-researcher` subagent per brand (Agent tool, `subagent_type: "brand-researcher"`), all in a single message, in waves of about five. They are research-only and return a payload.

4. **Dedupe koncerns centrally.** For each payload, run the methodology §5 queries by `moderbolag` and `agare` value. Reuse an existing koncern `_id` when it is the same group; otherwise plan a new `koncern-<slug>`. Query `array::unique(*[_type=="brand"].kategori)` and map each proposed `kategori` onto an existing string.

5. **Present for approval.** A table of verdict, countries, koncern (reused or new) and sources per brand, then the researchers' flags and any judgement calls (new category, contested verdict, single-source country) as explicit questions. Write nothing yet.

6. **Write and publish on approval**, per methodology §7: create and publish new koncerns first, then create and publish the approved brands. Leave rejected brands unwritten.

7. **Verify** per §7 Step 4 (koncern resolves, 3 `kallor`) and report the new published brand count.

## Rules
- Never write or publish without explicit approval for that specific brand.
- The methodology lives in `docs/brand-research/methodology.md`; do not restate its rules here.
- After a batch, add a short dated section to `docs/brand-research/field-notes.md` for any new trap or ruling the batch produced.
