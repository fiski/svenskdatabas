# Brand research: methodology

How to research a brand and add it to Svensk Databas. Written as instructions for Claude-assisted sessions: follow the workflow in order, apply the decision rules exactly, and write data using the payloads in §7.

The brand-research docs are split by when you need them:

| File | Read it when |
|---|---|
| **`methodology.md`** (this file) | Always, for any brand research. Sources, decision rules, payloads, checklist, and the distilled evidence rules. |
| [`maintenance.md`](maintenance.md) | Re-verifying existing brands (`/refresh-brands`, sweeps), running the integrity audit, bulk patches or deletes. |
| [`field-notes.md`](field-notes.md) | A case looks like a past one, or you are about to overturn a stored value. The case law behind the evidence rules. |

## Automated workflows

Three Claude Code skills operationalize this file; they reference it rather than duplicate it:

- **`/add-brand [name]`**: research and add one or more named brands.
- **`/discover-brands [category|all]`**: find Swedish brands still missing from the dataset, then research the ones you pick.
- **`/refresh-brands [category|brand|all]`**: re-check existing brands for stale ownership, unsupported manufacturing claims and missing fields.

All three dispatch the **`brand-researcher`** subagent (`.claude/agents/brand-researcher.md`) for the research. **The subagent is research-only:** it has no Sanity tools and returns a complete payload. The **main session** runs the §5 koncern-reuse queries, writes the documents and publishes, and only after the user approves each brand. Centralizing the writes also centralizes koncern dedup, so parallel researchers cannot create the same group twice.

Dispatch researchers in waves of about five. More in parallel degrades the quality of web sourcing. If subagents fail repeatedly while your own WebFetch calls succeed, do the research inline instead.

**Candidate leads** for `/discover-brands` may also exist in a local, gitignored `BRAND_QUEUE.local.md`. Read it if present, and always dedupe against the live dataset rather than against any list.

## Prerequisites

Before starting any brand research, verify that the Sanity MCP server is authenticated and responsive:

1. Call `mcp__Sanity__whoami` — if it returns a user identity, you're connected.
2. If it fails or prompts for auth, complete the authentication flow first (open the provided URL, paste the redirect back). Do not begin research until this succeeds.

Skipping this check risks completing full research and then being unable to write to Sanity.

## 1. Research Sources (priority order)

### Ownership & company structure
- **allabolag.se** — primary source for Swedish entities:
  - Search the legal company name (not the brand name — find the legal name on the brand website footer/imprint first)
  - The company page shows **"Koncernmoder"** / **"Moderbolag"** (direct parent) and the ownership chain
  - Note the **country of registration** for every entity in the chain
  - Org number and registered address confirm you have the right company
- **proff.se** — fallback if allabolag.se lacks data; similar ownership info
- **Bolagsverket (näringslivsregistret)** — authoritative registration data when sources conflict
- **Annual reports (årsredovisning)** — the "Koncernstruktur"/"Ägarförhållanden" section states the parent and ultimate owner explicitly; best source for complex groups
- **For foreign parents**: the parent company's own investor-relations pages or annual report; search "[Company] annual report ownership structure"

### Manufacturing
- **Company website** — "Om oss", "Vår produktion", "Tillverkning" pages
- **Product labels / packaging** — "Made in X" markings are the strongest evidence
- **Press releases / interviews** — factory openings, relocations, "tillverkad i Sverige" claims
- **Sustainability reports** — often list production countries explicitly

### Recency check (always do this last)
- **Google News** search "[brand] uppköpt OR förvärv OR säljs" — ownership changes happen often and stale data is worse than no data. If an acquisition closed recently, the new structure applies.

### Source access reality (what actually works)

The priority order above is by *authority*. This is by *reachability* — several top-priority sources cannot be fetched by an agent, so plan around it rather than rediscovering it every session.

**Blocked to automated fetching** (403 / empty body): `allabolag.se`, `proff.se` (301-redirects to allabolag), `bolagsfakta.se`, `merinfo.se`, `ratsit.se`, `cision.com` (sometimes). Their content still surfaces in **search-result snippets** — usable, but say so.

**Reachable substitutes that have worked:**
| Need | Source |
|---|---|
| German entities & registry chains | `northdata.com` (also covers Swedish orgs; shows Handelsregister shareholders) |
| Norwegian entities | `data.brreg.no/enhetsregisteret/api/enheter/<orgnr>` and `/roller` — open JSON API, no blocking |
| M&A confirmation | The **advising law firms'** own news posts — they publish deal announcements and are fetchable |
| Listed-company ownership | The company's own IR pages (`corporate.<brand>.com/data-shareholders`) — for a listed issuer this beats allabolag anyway |
| Supplier/factory lists | The brand's sustainability page or a linked supplier-list PDF |
| Country of origin for a device | The brand's own **product manual** (`/manuals/<product>`) — regulatory text names the actual factory even when marketing pages say nothing. FOREO's manual gives "VIS (Shanghai) Technology Co., Ltd." where foreo.com only says "born in Sweden" |
| Ownership chain a wiki only asserts | The parent group's own **history/timeline page** — `fh-group.dk/en/about-us/history/` states the Canica subsidiary relationship outright |
| Who actually manufactures a Swedish consumer product | The **Svanen licence register**, `svanen.se/licensinnehavare/<company>` — registry-grade and names the licence *holder*, i.e. whoever controls formulation and production. Proved Häxan's goods are made by Cleano Production AB, not by Häxan itself |
| Whether a claimed parent company still exists | The Finnish **PRH** open data / `northdata.com` name history. Two traps found at `H`: "Iittala Oy Ab" had been **deregistered since 2005**, and "Haglöfs Scandinavia AB" is a **former name of the same legal entity** as Haglöfs AB. Confirm a parent is *active* and *distinct*, not merely real |
| **Who the Swedish parent company is** | **`hitta.se/företagsinformation/<bolag>/<orgnr>`** — fetchable where allabolag/proff/bolagsfakta all block, and it prints **"Koncernmoderbolag"** plus the full subsidiary tree. Resolved two self-referential `moderbolag` in one batch at `I`+`J` (Icebug → GtoG AB; Iris Hantverk → Edhäll Sparrenhök Holding AB), and two more at `K`. **Try this before northdata** when the question is specifically *who owns this Swedish company* — **but see the staleness warning below** |

> **hitta.se is fast, not fresh — it can lag a real transaction by years.** At `K` its Kasthall entry still named **K III Denmark K/S** (the Karnell fund vehicle) as koncernmoderbolag and grouped the company with Silva, though Karnell had sold Kasthall to Altor-owned NOD in **September 2023**. Following it blindly would have rewritten the koncern *backwards in time* — and worse, **Karnell Group AB listed on First North in December 2023**, so the stale chain would also have flipped `borsnoterat` to a wrong "Ja". Use hitta.se for stable family-owned companies; whenever a deal in the last ~3 years is even suspected, confirm against the **acquirer's own site or portfolio page**.

> **A self-referential-looking `moderbolag` is an indication, not a verdict.** At `K`, three were genuine defects (Karesuandokniven, Klippan, Kero) but **Klättermusen AB really is the koncernmoderbolag** over six subsidiaries with no holding company above it. Before "fixing" the pattern, check whether the company is itself listed as group parent over other entities.

> **Check which half of a corporate split you are looking at.** "Kero Holding AB" is real, active and almost the right name — but it owns the **tannery** (Kero Leather AB), not the boot maker (Kero Försäljning AB) that the brand entry is about; the two separated in 2005. Same trap class as IKEA's Ingka vs Inter IKEA. When a company's history contains a split, ask which branch makes *the product the entry is about*.

> **`(publ)` is a Swedish company form, not a stock listing.** Koenigsegg Automotive AB became a *publikt* AB in August 2025 while preparing an IPO and remains unlisted. WebFetch's summariser misread the suffix as "publicly listed company" — a company must actually trade on a marketplace for `borsnoterat: "Ja"`.

**PDFs:** `WebFetch` returns them as raw binary and there is no local PDF renderer (no poppler). Image-based annual reports are effectively unreadable. Workaround that worked: the `r.jina.ai` text-extraction proxy on the same URL — run it twice and require identical output before trusting extracted tables.

**Always label snippet-only claims.** A researcher must distinguish "I retrieved this page" from "I saw this in a search result". Ownership chains resting on snippets are publishable when corroborated by an independent route, but the caveat must reach the report.

---

## 2. Field Research Cheat Sheet

| Sanity Field | Where to find it |
|---|---|
| `varumarke` | Official brand name (website, packaging) |
| `kategori` | Match to existing categories (see §5 below) |
| `tillverkadISverige` | Company website, product labels — see decision rules in §3 |
| `borsnoterat` | Check EVERY entity in the ownership chain for a stock listing |
| `brandLand` | ISO 2-letter code of brand's home country (default `SE`) |
| `tillverkningslander` | Company about page, press releases, product labels |
| `intro` | Write 1–2 sentences: founded year, product type, location. **No em or en dashes** — see the house style rule below |
| `hallbarhetsFokus` | Sustainability page on company website. **No em or en dashes** |
| `hallbarhetsTaggar` | Fixed list only (see below) — pick the themes `hallbarhetsFokus` actually supports; omit if `hallbarhetsFokus` is omitted |
| `webbplats` | The brand's own website (home page, not a specific product page) |
| `kallor` | The source URL you used for each key claim (ownership, börsnoterat, manufacturing) — record as `{url, label}`, label = the claim |
| `senastVerifierad` | Today's date (`YYYY-MM-DD`) — the day you verified the facts |
| `koncern.moderbolag` | allabolag.se: "Moderbolag" under company info |
| `koncern.moderbolagLand` | allabolag.se: country of moderbolag registration |
| `koncern.agare` | allabolag.se: ultimate owner (topp i ägarkedjan) |
| `koncern.agareLand` | allabolag.se: country of ultimate owner registration |

### House style for `intro` and `hallbarhetsFokus`

**Never use an em dash (`—`) or an en dash (`–`) in brand-facing copy.** Maximilian's ruling, applied across all 131 brands on 2026-07-29. Use a comma, a colon, a semicolon, parentheses, or a full stop instead, and a plain hyphen (`-`) where a dash is genuinely needed:

- Parenthetical aside → commas or parentheses: `Naturmaterial utan syntetfyllning, som tagel, lin, bomull och ull, med stomme av svensk furu`
- Explanation or list introduction → colon: `minskat e-avfall: enheterna är designade för flera års användning`
- Two independent statements → full stop: `Bolaget har ingen egen fabrik. Produkterna utvecklas i Varberg`
- Numeric ranges and scope numbers → hyphen: `scope 1-3`, `55-60 %`, `2004-2005`, `90-160 g`

Two traps when clearing dashes:
- **Don't silently alter a quotation.** Massproductions' `hallbarhetsFokus` quoted a product-page label containing a dash (`"CO2 Impact – Total Climate Footprint"`); the fix was to describe the label in prose rather than reword someone else's words inside quote marks.
- **Find them with GROQ, not by reading.** `count(*[_type=="brand" && length(string::split(intro, "—")) > 1])` works; `intro match "*—*"` does not, because the tokenizer strips punctuation. Run it for both dash characters and both fields.

### `hallbarhetsTaggar`
Fixed list only — do not invent new values: `certifiering`, `materialval`, `klimatmal`, `cirkularitet`, `energi`, `sparbarhet`, `kemikalier`, `djurvalfard`, `forpackning`. Each tag must be directly supported by a claim in `hallbarhetsFokus` — don't tag a theme the text doesn't actually make.

---
## 3. Decision Rules

### `tillverkadISverige` (Ja / Delvis / Nej)
- **Ja**: all or essentially all production happens in Sweden. Requires positive evidence (label, explicit website claim, factory location).
- **Delvis**: some product lines or production steps in Sweden, others abroad. Use when the company says e.g. "designed and partly manufactured in Sweden" or names both Swedish and foreign factories.
- **Nej**: production abroad, even if the brand is Swedish-owned and designed in Sweden. "Design in Sweden" alone is **Nej**.
- If no manufacturing information can be found at all: do not guess. Flag the brand for manual review instead of adding it.

**What counts as production.** The field records where the product is *made*, not where its inputs come from:
- **Raw materials never count.** Imported coffee beans, cocoa, fish, fruit concentrate, leather or yarn do not make a brand `Delvis`. Roasting coffee in Helsingborg is Swedish manufacturing (Zoégas, Löfbergs, Arvid Nordquist are `Ja`); Gevalia is `Delvis` because of a Dutch roastery, not because of its beans.
- **Third-party components never count.** Trims, webbing, fabrics, electronics parts bought from suppliers are material origin, not production (Sandqvist).
- **A production step at a facility that makes part of the product does count.** Arbesko's uppers sewn at its own Brazilian subsidiary and finished in Kumla is `Delvis` + `["Sverige","Brasilien"]`. Ask whether the facility *makes* a stage of this product or *supplies an input* to it.
- **Licensed lines made by another group stay out** of `tillverkningslander` and go in the `intro` (Barebells ice cream by Unilever).
- **Record what is true today.** Announced closures, planned plants and pending acquisitions do not change the field until they happen; put them in the `intro`.

### `borsnoterat` (Ja / Nej)
- **Ja** if the company **or any entity above it in the ownership chain** is listed on a stock exchange (Nasdaq Stockholm, First North, NYSE, etc.), including foreign listings.
- Private equity ownership is **Nej** unless the PE firm itself is listed and consolidates the brand.

### `koncern` reference (when is one needed?)
- **Independent Swedish company** (owns itself, no parent above it): no koncern reference, `borsnoterat` usually `Nej`.
- **Part of a group**: koncern reference required. `moderbolag` = direct parent; `agare` = top of the chain (ultimate owner). If they are the same entity, use the same name in both fields.
- **Member-owned cooperative (`ekonomisk förening`)**: it depends on *where the förening sits*, and the two cases look alike from the outside.
  - The förening **is** the operating entity that processes and sells the product, with nothing above it → **no koncern reference**. This is the independent-company rule; a koncern doc here could only hold a self-referential `moderbolag` plus a placeholder `agare` (`"Mjölkbönder i Norrland"`), which are the two defect classes §5 tells you not to create. Applied to **Norrmejerier** and **Falköpings Mejeri** (2026-08-04). The site rendering "Oberoende" is factually right for member ownership. Note that such a förening is often itself a *koncernmoder* over subsidiaries, which is not the same thing as having a parent.
  - A real **AB sits between** brand and förening → koncern required, with the AB as `moderbolag` and the förening as `agare`. This is **Kockens**: `moderbolag` Culinar Sverige AB, `agare` "Lyckeby Group ek. för. (kooperativ, ca 600 medlemmar)". **Arla** is the same shape with a foreign top: Arla Foods AB (SE) is a subsidiary, so the koncern holds `moderbolag` Arla Foods amba (DK) with the farmer base as `agare`.
  - A cooperative that **sold the brand** keeps existing as a milk- or crop-supplier association and owns nothing. Do not record it as `agare`. **Skånemejerier ekonomisk förening** (716439-3949, Hörby) still exists and still supplies the milk, while Skånemejerier AB has been Lactalis-owned since 2012.

### Country fields
- `brandLand`, `moderbolagLand`, `agareLand`: **ISO 3166-1 alpha-2** codes (`SE`, `CH`, `US`)
- `tillverkningslander`: **Swedish country names** (`["Sverige", "Portugal"]`) — note the difference!

---

## 4. Research Workflow (step-by-step)

1. Find the **legal company name** behind the brand (brand website footer, imprint, or terms page)
2. Search **allabolag.se** for that legal name; confirm via org number/address
3. Walk the **ownership chain upward**: note each entity's name and registration country until you reach the ultimate owner
4. Check **börsnoterat** for every entity in the chain (§3 rule)
5. Visit the company website for **manufacturing** info; corroborate with labels/press if the claim is vague
6. Run the **recency check** (§1) for ownership changes
7. Determine if a `koncern` document is needed (§3) and whether one already exists (§5)
8. Assemble the payload (§7), validate against the **checklist** (§8), then deliver

---

## 5. Checking for Existing Koncern

Before creating a new `koncern` document, query Sanity to avoid duplicates:

```groq
*[_type == "koncern" && moderbolag == "Company Name"]{ _id, moderbolag, agare }
```

Also search by owner in case the moderbolag name differs slightly:

```groq
*[_type == "koncern" && agare match "Company*"]{ _id, moderbolag, agare }
```

- **Reuse** existing koncern if it matches the same corporate group
- **Create new** only if the brand belongs to a genuinely different group

### Before EDITING a koncern, check how many brands share it

A koncern document may be referenced by several brands. Patching one to fix a single brand silently rewrites the others:

```groq
*[_type == "koncern" && _id == "<id>"]{
  _id, moderbolag, agare,
  "antalVarumärken": count(*[_type == "brand" && references(^._id)]),
  "varumärken": *[_type == "brand" && references(^._id)].varumarke
}
```

- **1 brand** → safe to patch in place.
- **Several brands** → the change must be true for all of them, or the brand needs its own koncern instead.
- **A shared group koncern already exists** (e.g. `koncern-nod-group` for the NOD/Altor brands) → **repoint the brand's reference to it** rather than editing its private single-brand koncern. This is what makes the sibling list on the site correct. The abandoned single-brand koncern is then orphaned — harmless, leave it.

### Known defect classes in existing koncern data

Seen repeatedly; check for these whenever you touch a koncern:
- **Self-referential `moderbolag`** — the parent is the brand's own AB (`Blåkläder AB` for Blåkläder). Conveys nothing; find the real parent.
- **Fabricated entity names** — a plausible-looking `"<Brand> AB"` that is not registered anywhere (`Berg & Berg AB`). Always confirm the legal name exists.
- **Placeholder `agare`** — `"Privatägd"`, `"Familjeägt"`. Acceptable only after a genuine attempt to name the owner. Because the field is this dirty, group by `moderbolag` (not `agare`) for any ownership chart or analysis.
- **Prose stuffed into `agare`** — shareholder lists with percentages that go stale fast. Keep it short: `Börsnoterat (<largest owner>)`.
- **Country code contradicting the entity** — `moderbolagLand: "US"` on something named "SNA Europe". If the name and the code disagree, one of them is wrong.
- **The wrong half of a split corporate structure** — the recorded parent is a real, active, correctly-named entity that simply isn't the one that owns the manufacturing. IKEA's koncern held **Ingka Holding B.V.** (the largest *franchisee*, which runs the stores) when the entity that owns the brand, the concept and the factories is **Inter IKEA**. Two separate groups, no common owner. For a manufacturing database, record the side that owns the factories — and expect the same trap on any franchise- or licence-built brand.

### Categories (use these exact strings)

`kategori` is free text in the schema, but since the normalization pass on 2026-10-09 it follows one format: **`<Huvudkategori>` or `<Huvudkategori>, <Underkategori>`**. The main category comes first and there is at most one qualifier. The pass took the dataset from 88 distinct strings to 57.

| Huvudkategori | Allowed qualifiers |
|---|---|
| `Accessoarer` | `Glasögon`, `Handskar`, `Huvudbonader`, `Klockor`, `Slipsar`, `Väskor` |
| `Badrum` | none |
| `Barnprodukter` | none |
| `Elektronik` | `Datorer`, `Kameror`, `Ljud` |
| `Fordon` | none, `Cyklar`, `Lastbilar` |
| `Friluftsutrustning` | none |
| `Hushåll` | `Bestick`, `Borstar`, `Köksmaskiner`, `Köksredskap och kökstillbehör`, `Städprodukter`, `Vitvaror` |
| `Hälsa` | none |
| `Industri` | none |
| `Inredning` | none, `Belysning`, `Glas`, `Porslin`, `Textil` |
| `Kläder` | none, `Arbetskläder`, `Barnkläder`, `Friluftskläder`, `Jeans`, `Regnkläder`, `Skjortor`, `Sport`, `Underkläder` |
| `Knivar` | none |
| `Leksaker` | none |
| `Läder` | `Accessoarer` |
| `Mat och Dryck` | none, `Bröd`, `Cider`, `Energidryck`, `Godis`, `Kaffe`, `Kryddor`, `Sprit`, `Öl` |
| `Möbler` | none, `Kontorsmöbler` |
| `Musikinstrument` | none (added 2026-12-04 with Hagström) |
| `Skor` | none |
| `Skönhet` | none |
| `Smycken` | none |
| `Teknik` | none |
| `Trädgård` | none |
| `Verktyg` | none, `Yxor` |

Rules:
- **Query first.** Run `array::unique(*[_type=="brand"].kategori)` with `perspective: "published"` before choosing. The string you need almost always exists.
- **Prefer a bare main category** over a new qualifier. Only add a qualifier when there are, or soon will be, several siblings (e.g. office furniture: `Möbler, Kontorsmöbler` for Kinnarps, Lammhults, Blå Station, and later Källemo, Offecct, Abstracta).
- **Food takes a qualifier only for the listed product types.** Dairy, juice, seafood, plant-based, ready meals and protein products were deliberately folded back into bare `Mat och Dryck`; do not reintroduce `Mejeri`, `Juice`, `Sjömat`, `Växtbaserat`, `Färdigmat` or `Proteinprodukter`.
- **Never lead with a qualifier** (`Jeans, Kläder`) and never chain two (`Möbler, Inredning, Bygg`). Sorting by category compares the whole string, so the main category must come first.
- A genuinely new main category needs a short, Swedish, plural-where-natural name, and this table must be updated in the same change.
- **Product subtypes do not get their own qualifier.** Juice brands (Brämhults, Kiviks Musteri) are bare `Mat och Dryck`, camping stoves and tents bare `Friluftsutrustning`, safety shoes bare `Skor`.

---

## 6. Converting a brandProposal to a brand

User-submitted proposals arrive as `brandProposal` documents (status `pending`) via the website's "Lägg till märke" form. To process one:

1. Query pending proposals:
   ```groq
   *[_type == "brandProposal" && status == "pending"] | order(submittedAt asc)
   ```
2. **Verify every claim independently** using §1–§4 — proposals are unverified user input. The `kallor` array (structured source links) and the free-text `kommentarer` field may contain sources; check them, and carry the ones that hold up into the brand's `kallor`.
3. Note: proposal `tillverkningslander` contains Swedish country names (correct for brand), but proposal data has no koncern reference — research and create/reuse the koncern yourself.
4. Create the brand + koncern per §7.
5. Patch the proposal: set `status` to `applied` (or `rejected` if the claims don't hold up). Do not delete proposals — they are the audit trail.


---

## 7. Sanity MCP Workflow

Load the tools with `ToolSearch` `select:mcp__Sanity__query_documents,mcp__Sanity__create_documents,mcp__Sanity__publish_documents,mcp__Sanity__patch_documents`. Every call takes `projectId: "kmjh3e1f"` and `dataset: "production"`.

Use **deterministic `_id`s**: `brand-<slug>` and `koncern-<slug>` (ASCII, lowercase, hyphens; `brand-bla-station`, `koncern-arbesko-gruppen-ab`). Before creating, confirm the id is free.

### Step 1: Create and publish the koncern (if a new one is needed)
```
mcp__Sanity__create_documents
  documents: [{
    type: "koncern",
    content: {
      _id: "koncern-<slug>",
      moderbolag: "...",
      moderbolagLand: "SE",
      agare: "...",
      agareLand: "SE"
    }
  }]

mcp__Sanity__publish_documents
  ids: [{ id: "drafts.koncern-<slug>" }]
```
**Publish the koncern before creating the brand.** A brand draft cannot hold a strong reference to an unpublished koncern; the mutation fails with `references non-existent document`. If the whole batch must sit unpublished for review, stage the brand's reference with `_weak: true`, publish the koncern, then patch the reference back to strong before publishing the brand.

### Step 2: Create the brand draft
```
mcp__Sanity__create_documents
  documents: [{
    type: "brand",
    content: {
      _id: "brand-<slug>",
      varumarke: "...",
      kategori: "...",                          // existing string, see §5
      tillverkadISverige: "Ja" | "Nej" | "Delvis",
      borsnoterat: "Ja" | "Nej",
      brandLand: "SE",                          // ISO code
      tillverkningslander: ["Sverige"],         // Swedish country NAMES
      intro: "...",                             // 1-2 sentences, plain text, no em/en dashes
      hallbarhetsFokus: "...",                  // omit if none found
      hallbarhetsTaggar: ["energi"],            // omit if hallbarhetsFokus omitted
      webbplats: "https://brand-site.se",
      kallor: [                                 // exactly 3
        { _type: "object", _key: "k1", url: "https://...", label: "Ägarstruktur – ..." },
        { _type: "object", _key: "k2", url: "https://...", label: "Tillverkning – ..." },
        { _type: "object", _key: "k3", url: "https://...", label: "Börsnotering – ..." }
      ],
      senastVerifierad: "YYYY-MM-DD",           // today
      koncern: { _type: "reference", _ref: "koncern-<slug>" }   // omit if independent
    }
  }]
```
`kallor` labels follow the `"Claim – detail"` convention: what the source *proves*, not what the page is called. URLs must be human-browsable, since they render as links on the site.

### Step 3: Publish the brand
```
mcp__Sanity__publish_documents
  ids: [{ id: "drafts.brand-<slug>" }]
```

### Step 4: Verify
Query with `perspective: "published"` (the default `raw` perspective also counts unpublished drafts):
```groq
*[_type == "brand" && _id == "brand-<slug>"]{
  _id, varumarke, tillverkadISverige, "n": count(kallor),
  koncern->{moderbolag, agare}
}
```
Confirm the koncern dereference resolves and `n` is 3.

---

## 8. Pre-delivery Checklist

Before publishing, confirm:

- [ ] `varumarke` is the consumer-facing brand name, not the legal entity name
- [ ] Not a duplicate: the normalized name (casefolded, no diacritics) is absent from the live dataset
- [ ] `kategori` matches the §5 table (and the live list), or is a new main category the user approved and added to the table
- [ ] `tillverkadISverige` is backed by positive evidence, and raw materials/components were not counted (§3)
- [ ] `borsnoterat` checked for the **whole** ownership chain
- [ ] Land fields are ISO codes; `tillverkningslander` are Swedish names
- [ ] Existing koncern search performed (§5); no duplicate created
- [ ] Ownership data is current (recency check done)
- [ ] `intro` is 1-2 plain-text sentences with no em or en dashes
- [ ] `webbplats` set to the brand's own site
- [ ] Exactly 3 `kallor` (ownership, manufacturing, börsnotering), each URL actually fetched
- [ ] `hallbarhetsTaggar` only set when `hallbarhetsFokus` is set, and only tags it actually supports
- [ ] Brand published (not left as draft) and verified via §7 Step 4

---

## Evidence rules

Distilled from the cases in [`field-notes.md`](field-notes.md). Each line is a rule that has already changed a stored value at least once.

**Ownership**
- Confirm the legal entity behind the brand from its own site: Shopify brands name it on `/policies/terms-of-service`, and that page also reveals who took over after a bankruptcy.
- A self-referential-looking `moderbolag` has three outcomes: genuinely the top of its own chain, a real holding company above it, or a fabricated or former name. Establish the registered legal name and org.nr before deciding. A stored "company" can even be a product or material name.
- hitta.se is fast but can lag deals by years and keep a sold fund's vehicle as parent. For anything that may have changed hands in the last ~3 years, confirm on the acquirer's or owner's own portfolio page.
- northdata is reliable for company form and the absence of a listing, unreliable for the direction of ownership. When registries disagree on direction, fetch the page of the entity you think is on top.
- Record the side that commissions production, not the trademark owner, franchisee or website operator (IKEA Inter vs Ingka, Tretorn, Hagström's distributor imprint).
- Shareholding comes from the issuer's own shareholder table or Corporate Governance Report, never from an owner's portfolio-weight page. Operational control without a share transfer is not a koncern.
- For a listed group, the listed AB is `moderbolag` and is not the self-referential defect. Re-check `borsnoterat` on famous names too, and re-verify the claim whenever you clear an annotated enum.

**Manufacturing**
- The best source is the brand's own factory or supplier list; read its role and address columns. Assembly counts; components and a supplier's office address do not.
- Supplier-declared regulatory text (product manuals, dabas.com sheets, retailer PIM `Tillverkningsland`) beats marketing copy. PIM is populated per series, so check several products, and verify the EAN maps to the product you think.
- One retailer, or one foreign market's listing, is not enough to add a country. Require two independent routes, and otherwise put the country in the `intro`.
- "Developed in Sweden" or "born in Sweden" is not a manufacturing claim. Check the FAQ, where companies answer the question marketing pages dodge.
- Check every product category: brands often make different categories in different countries, and a group may disclose origin for one brand and not another.
- An absolute claim ("all made in Sweden, without exception") is a smell. Prefer someone who has walked the floor.
- Translate regions to countries (`Made in Scotland` → `Storbritannien`) and never store continents.
- When no source names a country, take the honest gap: keep the field true but incomplete (or empty) and state the gap in the `intro`. Do not invent precision.
- When you find a nameable country for one brand in a koncern that shares factories, re-check the siblings in the same pass.

**Sources**
- Fetch every URL before citing it. A search-result title is not evidence a page is live, and a Shopify `402` means a suspended store, not a block.
- Label snippet-only claims as such in the report.
- First-party is not the same as current: prefer a maintained fact page over dated press-release boilerplate, and look for a newer release before citing an expected figure.
- Never downgrade good data on weak evidence. Keep the stored value, flag the conflict, carry a watch item.

---

## Notes

- **ASCII field names** in the Sanity schema (`varumarke`, `agare`); the GROQ query in `src/lib/queries.ts` maps them to Swedish display names.
- `brandLand` defaults to `"SE"` for Swedish brands; use ISO 3166-1 alpha-2 for others.
- `tillverkningslander` is an array of Swedish country names (`["Sverige", "Portugal"]`).
- The `intro` field is plain text, not Portable Text.
