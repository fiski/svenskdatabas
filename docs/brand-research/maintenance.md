# Brand research: maintenance

How to keep the brands already in the database correct: the source-citation sweep, the integrity audit, the deferred full-database passes, and the gotchas of patching and deleting in Sanity. Read this for `/refresh-brands`, any sweep, or any bulk fix. For adding a brand, [`methodology.md`](methodology.md) is enough.

Bare section numbers (§1-§8) refer to [`methodology.md`](methodology.md). Case-by-case lessons that justify these rules live in [`field-notes.md`](field-notes.md).

An ongoing project: give **every** brand source citations (`kallor`) and a verification date (`senastVerifierad`), correcting facts along the way. Worked **alphabetically by brand name, one letter-group at a time**, because the database is large and the work spans many sessions separated by usage-limit pauses.

This section exists so a cold session can resume without re-deriving anything.

## Where did we stop?

**Derive it from the data, not from memory.** `senastVerifierad` is the progress marker — anything unset has never been verified:

```groq
*[_type == "brand" && !defined(senastVerifierad)] | order(varumarke asc) {
  varumarke, _id
}
```

The first letter in that result is the next letter-group.

> **The letter sweep is COMPLETE as of 2026-08-03: all 131 published brands carry `senastVerifierad` and exactly 3 `kallor`.** Groups ran `&` and `A` (2026-07-24), `B`, `C`, `D`+`E`, `F`+`G` (2026-07-25), `H`, `I`+`J` (2026-07-26), `K` (2026-07-27), `L`+`M`, `N` (2026-07-28), `O`, `P`, `R`, all of `S` and `T` (2026-07-29), `V`, `W` and `Z` (2026-08-03). The progress query above now returns empty — **an unverified brand from here on is a newly added brand, not sweep backlog**, so run the methodology §8 checklist on it rather than restarting a letter group. Remaining work is the deferred full-database passes below.

> **The `fel_kontinent` defect class is empty database-wide as of `W`.** Weekday was the last of the ten, cleared 2026-08-03. `*[_type=="brand" && ("Asien" in tillverkningslander || "Europa" in tillverkningslander)]` now returns nothing — keep running it, but treat any new hit as a regression introduced after that date rather than sweep backlog.

> **When the usage window is nearly spent, run a short wave and publish per brand.** With a third of a window left, opening all 17 of `S` would have risked a sixth cap-death with unstaged research. Two brands whose evidence was already in hand (Sätila of Sweden from the Nudie supplier list, String Furniture from the NOD/Altor siblings) were researched, staged and **published one at a time**, with the progress note updated straight after. Leave the multi-country industrials (Sandvik, Scania) and continent defects (Satake) for a full window — on those the country list *is* the job.

> **A "next up" group can be half-finished, not un-started.** The session before `P`'s completion published five of the seven `P` brands and died before updating anything — the progress note still read "86/132, next up P (7)" while the data said 41 unverified, not 46, with `senastVerifierad` already set on five of the seven. **Run the progress query *and* the letter-group query before dispatching any research.** This is a separate check from the transcript-recovery rule below: that one looks for research that was never applied, this one looks for work that was already published.

> **Run the progress query with `perspective: "published"`.** The default `raw` perspective also counts unpublished drafts, and there is exactly one — a `Relam Holding` brand draft that was never published and does not render on the site. It is why `raw` reports 133 brands where `published` reports 132.

> **A verified brand is not necessarily a *passing* brand.** `& Other Stories` and `ARKET` carried `senastVerifierad` from the sources-only `A` batch but still failed `fel_kontinent` — the early letter-groups predate these pass criteria. Run the pass query over **already-verified** groups too, not just the current one.

> **The database held one duplicate, now merged** — two published `Rörstrand` documents (`brand-30`, `brand-81`) created 51 seconds apart in the February migration, disagreeing on koncern and country list, both rendering on the live site. Merged at `R` on 2026-07-29 into `brand-30`; `brand-81` was unpublished and its draft discarded. **The published brand count is 131, not 132**, from that date on. A full-name scan found no other duplicates.

> **Small letter-groups can be batched.** `D` held a single brand, so it was run together with `E` as one 10-brand batch (two research waves of 5); `F`+`G` ran the same way as 11 brands. Dispatching ~5 researchers at a time keeps web-search quality up; 10 at once degrades sourcing.

> **Lost research is not always in a `<task-notification>` — the main loop's own tool calls count too.** The recovery rule below was written for subagent reports, but the session before `R` researched the whole group *itself* with WebSearch/WebFetch and died mid-brand. There were **no task-notifications at all**; the material sat in ordinary `tool_use` / `tool_result` pairs. **Grep the transcript for the brand names, not for notification blocks**, then dump each `tool_use` input and `tool_result` body from that point on — roughly 40 fetches were recovered that way, covering three brands in full and a fourth in part.

> **Research killed by the usage cap is recoverable — do not re-run it.** Two sessions on 2026-07-28 researched all of `L`+`M` and both died on the cap before staging anything, leaving the dataset untouched and the progress note claiming `K` was current. The reports were recovered from the session transcripts at `~/.claude/projects/<project-slug>/<session-id>.jsonl`: parse each line as JSON and pull the `<result>` payload out of every `<task-notification>` block (regex the raw file if per-message parsing misses some — background-agent notifications repeat, so de-duplicate by agent name). **Check for this before dispatching researchers for any group the note says is "next up"** — a large recent `.jsonl` for this project means work may already exist. Copy anything recovered out of the session scratchpad, which is session-scoped and disposable.

> **When a group gets researched twice, reconcile the two runs before applying either.** The two `L`+`M` runs reached **opposite** conclusions on Löfbergs, and the second one asked Maximilian a question whose premise the first had already disproved with a stronger source — he answered `Delvis` for a Latvian roastery that a Löfbergs SKU sold in Latvia declares as `Izcelsmes valsts: Zviedrija`. **A decision is only as good as the premise it was put on;** if a parallel run contradicts that premise, re-ask rather than apply. (Resolved: `Ja` kept, Latvia carried as a watch item.)

> **Batch the write, too — and the limit is BYTES, not brands.** `patch_documents` silently truncates an oversized payload and fails with a JSON parse error at roughly **4,5 KB**. The old "3 brands per call" rule broke at `H`, where each brand carried a rewritten `intro` **plus** `hallbarhetsFokus` **plus** 3 `kallor`. Use **one brand per call** for a full field set; koncern-only patches (2–4 short fields each) batch fine at 4 per call.

To pull one group's full current state:

```groq
*[_type == "brand" && string::startsWith(lower(varumarke), "c")] | order(varumarke asc) {
  _id, varumarke, kategori, tillverkadISverige, borsnoterat, brandLand,
  tillverkningslander, intro, hallbarhetsFokus, senastVerifierad,
  "antalKallor": count(kallor),
  koncern->{_id, moderbolag, moderbolagLand, agare, agareLand}
}
```

> **GROQ gotcha:** use `string::startsWith(lower(varumarke), "c")`. Do **not** use `varumarke match "C*"` — the tokenizer over-matches and pulls in unrelated brands.

Narrative progress (what changed per brand, watch items carried forward) is kept in the session memory note `source-verification-progress`. The GROQ above is authoritative if the two ever disagree.

## Sweep workflow

1. **Preflight** — `mcp__Sanity__whoami`. Load `select:mcp__Sanity__query_documents,mcp__Sanity__patch_documents,mcp__Sanity__publish_documents,mcp__Sanity__create_documents,WebSearch,WebFetch`. Do not research first and discover the write path is closed.
2. **Load the letter-group** with the query above. A group is typically 5–15 brands — one batch.
3. **Dispatch one `brand-researcher` per brand, research-only.** They have no Sanity write tools. Give each agent: the brand's current field values verbatim, its known/suspected defects, and the output contract below. Stagger in waves of ~5 so parallel web search doesn't degrade into weak sourcing.
4. **Batch report** — one table of flagged brands only: `| Brand | Field | Current | Proposed | Source |`, plus checked-vs-clean counts. **Change nothing yet.** Surface medium-confidence items as explicit questions rather than quietly applying or quietly dropping them.
5. **Stage drafts on approval** — patch `drafts.<id>`, never the published doc. Koncern docs and brand docs can be staged in the same pass.
6. **Publish koncern docs first, then brands.** Verify with the query in "Pass criteria" below.
7. **Update the progress note** — per-brand one-liners, next letter, any new gotchas and watch items.

## Researcher output contract

Require exactly this shape back, or the batch report can't be assembled consistently:

- **Verdict per field** — for *every* field, `CONFIRMED (no change)` or `CHANGE: <current> → <proposed>` with a one-line reason. An explicit "no change" is as valuable as a fix; without it you can't tell "checked and fine" from "didn't look".
- **Exactly 3 sources**, one each for ownership / manufacturing / börsnotering.
- **Confidence & caveats** — what was retrieved first-hand vs. seen in a snippet, and what could not be confirmed at all.
- **Recency check result** — stated even when nothing was found.

## Field conventions for a sweep

- **`kallor`** — exactly **3** items, `_key` `k1`/`k2`/`k3`, stored as `{_type: "object", _key, url, label}`. One covers ownership, one manufacturing, one börsnotering.
- **Label format** — `"Claim – detail"`, e.g. `"Ägarstruktur – Traction äger 100% via Ankarsrum Industries"`. En-dash. The label states *what the source proves*, not what the page is called.
- **URLs must be human-browsable** — they render as links on the public site. Prefer a readable page over a `products.json` or raw API endpoint, even when the API was what you actually parsed.
- **`senastVerifierad`** — the date you verified, `YYYY-MM-DD`. Set it on every brand you touch, including ones where nothing changed.
- **`borsnoterat`** — strictly `"Ja"` or `"Nej"`. Never annotate (`"Ja (Snap-on på NYSE)"` breaks the schema enum and the UI filter). Put the reasoning in a `kallor` label.
- **`tillverkningslander`** — Swedish country **names**. Never continents (`"Asien"`, `"Europa"` are defects, not values), never ISO codes.

## Scope discipline

- **In scope:** sources, verification date, fact corrections the research contradicts, structural defects (broken enums, fake/self-referential entities, wrong country codes, placeholder owners).
- **Out of scope:** `kategori`. Changing it one letter-group at a time leaves the database *more* inconsistent, not less; taxonomy changes are a full-database pass (see "Deferred full-database passes").
- **Never downgrade good data on weak evidence.** Flag "uncertain" and carry it as a watch item. A field that was right yesterday and is now blank is a regression.

## Full-database integrity audit

The letter sweep cannot see cross-cutting defects. Run this in one call (`perspective: "published"`) at the start or end of a session; it costs almost nothing and it has found live bugs:

```groq
{
  "ja_utan_sverige":       *[_type=="brand" && tillverkadISverige=="Ja" && !("Sverige" in tillverkningslander)]{varumarke, tillverkningslander},
  "nej_med_sverige":       *[_type=="brand" && tillverkadISverige=="Nej" && "Sverige" in tillverkningslander]{varumarke},
  "delvis_ett_land":       *[_type=="brand" && tillverkadISverige=="Delvis" && count(tillverkningslander)==1]{varumarke, tillverkningslander},
  "tom_landlista":         *[_type=="brand" && (!defined(tillverkningslander) || count(tillverkningslander)==0)]{varumarke},
  "status_enum_fel":       *[_type=="brand" && !(tillverkadISverige in ["Ja","Nej","Delvis"])]{varumarke, tillverkadISverige},
  "borsnoterat_enum_fel":  *[_type=="brand" && !(borsnoterat in ["Ja","Nej"])]{varumarke, borsnoterat},
  "brutna_koncernref":     *[_type=="brand" && defined(koncern) && !defined(koncern->moderbolag)]{varumarke},
  "kallor_fel_antal":      *[_type=="brand" && defined(senastVerifierad) && count(kallor)!=3]{varumarke, "n": count(kallor)},
  "kallor_utan_url":       *[_type=="brand" && count(kallor[!defined(url) || url == ""])>0]{varumarke},
  "utan_intro":            *[_type=="brand" && (!defined(intro) || intro == "")].varumarke,
  "koncern_platshallare":  *[_type=="koncern" && agare in ["Privatägd","Privatägt","Familjeägt","Familjeägd","Privat","Investeringsbolag"]]{_id, moderbolag, agare, "brands": *[_type=="brand" && references(^._id)].varumarke},
  "alla_lander":           array::unique(*[_type=="brand"].tillverkningslander[]),
  "brandLand_varden":      array::unique(*[_type=="brand"].brandLand)
}
```

> **GROQ gotcha:** `string::length()` is **not available** in this dataset's GROQ version. To spot malformed country codes or non-country values, dump `array::unique(...)` of the field and read the list instead of filtering on length.

Reading the two `array::unique` dumps is what catches **new** defect classes. `"Utomlands"` was found this way at `R`, and the audit on 2026-07-29 turned up `"Globalt"` (Skultuna Messingsbruk) — a value nobody had thought to look for. Do the same for `brandLand`: the only values are `SE` and one legitimate `JP` (Satake).

**The audit found a live crash.** `DataTable.tsx` called `brand.merInfo.tillverkningsländer.join(', ')` unguarded while one published brand (Verso Skincare) has `tillverkningslander: null`, so expanding that row threw. Fixed in two places: `coalesce(tillverkningslander, [])` in `ALL_BRANDS_QUERY` (so every consumer gets an array) and a `?.length` guard in `DataTable.tsx` rendering `Uppgift saknas`. `BrandSuggestionForm.tsx` had already guarded with `?? []`, which is why nobody hit it there. **When the data can be null, fix it at the GROQ boundary, not only at the call site** — the TypeScript type says `string[]` and lied.

## Deferred full-database passes

Work that is real but must not be done one letter-group at a time, because doing half the database leaves it *more* inconsistent than leaving it alone. Each needs its own dedicated pass:

- [ ] **`kallor` label dashes.** All **325** labels use the `"Claim – detail"` convention with an en dash, which the house style in §2 bans for brand copy. Not a find-and-replace: **64** labels already contain a colon in the detail (a blanket `–` → `:` swap gives them two colons and reads worse than the dash), and **35** use a *second* dash as genuine prose inside the detail, which is the actual violation. Do it in three parts: (1) clear the 35 prose dashes, defensible on their own and worth doing even if the rest is skipped; (2) swap the 261 clean separators to a colon; (3) reword the 64 double-colon cases individually. The sweep's `"Claim – detail"` convention changes with it. Count them with `count(*[_type=="brand"].kallor[length(string::split(label, " – ")) > 1])`.
- [x] **`kategori` normalization: done, undocumented at the time.** By 2026-12-04 the live list had been reduced to one clean `Base` or `Base, Qualifier` set: the `Friluftutrustning` typo, `Verktyg, Handsågar`, `Mat och Dryck, Juice`/`Sjömat`/`Mejeri` and `Friluftsutrustning, Tält` are all gone. §5 now treats `array::unique(*[_type=="brand"].kategori)` as the only canonical list.
- [ ] **`moderbolag` convention reconciliation.** The database is inconsistent about whether the field holds the Swedish operating entity or the real foreign parent. Decided per brand so far (Marabou and Pripps keep the Swedish entity because it is the declared supplier; Gense and Resteröds hold the foreign parent). One pass should pick a rule and apply it everywhere, or document the split deliberately.
- [ ] **Placeholder `agare` — the final work list is four documents.** With the sweep finished, `koncern_platshallare` is down from 17 to **four live cases**: `koncern-a-day-s-march-ab`, `koncern-acne-studios-ab` and `koncern-all-blues-ab` (all from `A`, verified before these criteria existed, all with a self-referential `moderbolag` as well) plus **`koncern-stutterheim-ab`**, whose `moderbolag` "Aktiebolaget Svenska Regn" is genuine and correct while `agare` was never filled in. The other five hits are **orphaned** koncerns with 0 brands (Byarums Bruk, Jeansverket, Kasthall, Kero Försäljning, Steel by Lundbergs) — leave them. `& Other Stories` and `ARKET`, the other early-group casualties, were retrofitted at `I`+`J`.
- [ ] **One `Delvis` brand names only Sweden.** `Sätila of Sweden` is `Delvis` with `["Sverige"]`, i.e. the Kosta Boda honest gap applied to the *status* field rather than the country list: production abroad is asserted (sewing partners "in northern Europe") but no country can be named. It is an **expected** `delvis_ett_land` hit alongside the expected `tom_landlista` ones, not a regression. Revisit only if the company ever names a country.

  > **Skultuna Messingsbruk left this list on 2026-10-11**, closed by a user suggestion pointing at **retailer PIM**. Cervera's brand page exposes a `Tillverkningsland` facet over all 114 Skultuna articles: Indien 72, Sverige 13, Italien 11, Kina 8, Thailand 6, Polen 4, confirmed per product on 40 pages (the field is `"name":"Tillverkningsland" ... "value"` in the product JSON; WebFetch's summariser misses it, so `curl` and grep). The icons (Liljan, Nattlight) are Indien. The suggestion also claimed *no* Swedish production, which the same data contradicts, so status stayed `Delvis`. First-party corroboration is on `skultuna.com/pages/care-instructions` (not the about page): *"ett fåtal utvalda och världsledande underleverantörer för tillverkning av produkter och komponenter"*, finishing at the mill, silver plating by hand in Sweden. It names no country. Skultuna's product pages carry no origin field, and Royal Design's `P_MADE_IN` is empty for Skultuna items. **Lesson: when a brand's own site names no country, try a Swedish retailer's facet filters before concluding the gap is permanent.** Worth re-checking Sätila the same way.
- [x] **The audit's one known data defect is closed** (found 2026-07-29, cleared at `V` on 2026-08-03): **Verso Skincare**'s `tillverkningslander: null` is now an explicit `[]`. Its own FAQ says only *"Verso produces its products within the European Union"* and no retailer PIM or label route names a country, so this is the Kosta Boda gap, not a lookup failure. **The `null` entry in `array::unique(*[_type=="brand"].tillverkningslander[])` disappears with it.** (Skultuna Messingsbruk's `"Globalt"` was cleared at `S`; Tiger of Sweden's `borsnoterat: "Ja (del av IC Group)"` enum break at `T`, where it also turned out to be substantively wrong.)
- [ ] **Five brands hold a deliberately EMPTY `tillverkningslander`** — Tretorn and TRIWA (Maximilian's call at `T`), Verso Skincare (`V`), and **Axis Communications and Byredo**, both added 2026-08-05 with the batch of ten (see field-notes.md). This is the endpoint of the Kosta Boda rule: the value had to go, no source names a country, and the `intro` carries the gap instead. They are expected `tom_landlista` hits, not regressions. Revisit if any of the five ever publishes an origin. To find genuine null *elements* (as opposed to an empty array) use `count(tillverkningslander[!defined(@)]) > 0`.

  > **The empty-list outcome is now a recognisable brand *type*, not a one-off.** All five are Swedish-founded, design-led companies with no owned factory that decline to name a production country: two fashion/accessory brands, one skincare, one fragrance, one electronics. **Axis** is the most striking, because a company with 68-plus production facilities' worth of output says only that it uses external EMS partners, and its TAA-compliance page (which exists precisely to assert country of origin for US government buyers) still names no country. **Byredo** survived four independent routes: its own about page, its Puig owner pages, Swedish retailer PIM at Kicks and Lyko, and a product page fetched for regulatory text. When you hit this pattern, do not keep digging past the point of diminishing returns and do not accept blog-grade claims: SEO content will happily tell you Axis builds in Poland, Mexico and Thailand, which is the same evidence class the sweep rejected for Kosta Boda's Turkiet/Slovakien. Ship `Nej` + `[]` and state the gap in the `intro`.

## Pass criteria

```groq
{
  "fel_enum":      count(*[_type == "brand" && string::startsWith(lower(varumarke), "c") && !(borsnoterat in ["Ja","Nej"])]),
  "fel_kallor":    count(*[_type == "brand" && string::startsWith(lower(varumarke), "c") && count(kallor) != 3]),
  "fel_datum":     count(*[_type == "brand" && string::startsWith(lower(varumarke), "c") && !defined(senastVerifierad)]),
  "fel_kontinent": count(*[_type == "brand" && string::startsWith(lower(varumarke), "c") && ("Asien" in tillverkningslander || "Europa" in tillverkningslander)]),
  "fel_brutenRef": count(*[_type == "brand" && string::startsWith(lower(varumarke), "c") && defined(koncern) && !defined(koncern->moderbolag)])
}
```

All five must be `0`, queried with `perspective: "published"`. Drafts passing is not the same as published passing.

## Patch gotchas

- A patch transaction is **per document, all-or-nothing** — a failure rolls back that document's entire `set`. On failure re-apply every intended field; never assume partial success.
- A brand can only hold a **strong** reference to a **published** koncern. For a newly created koncern: stage the brand's ref as `_weak: true`, publish the koncern, then upgrade the ref to strong and publish the brand. (Not needed when reusing an already-published koncern.)
- Patching `drafts.<id>` when no draft exists creates the draft from the published version — safe.
