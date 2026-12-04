# brandsfrom.se

**[brandsfrom.se](https://brandsfrom.se)**

---

## About

brandsfrom.se is a Swedish transparency project that investigates where Swedish brands actually manufacture their products. Many brands market themselves with Swedish heritage, but are their products really made in Sweden?

This database categorizes brands into three groups:

| Status | Meaning |
|--------|---------|
| **Ja** (Yes) | Products are manufactured in Sweden |
| **Nej** (No) | Products are not manufactured in Sweden |
| **Delvis** (Partially) | Some products are made in Sweden, others are not |

## Purpose

The goal is to create transparency around "Made in Sweden" claims. Consumers deserve to know where products actually come from, regardless of how a brand positions itself.

## Features

- Search and filter brands by name or category
- View detailed information about each brand including:
  - Parent company (Moderbolag)
  - Ownership structure (Ägare)
  - Stock listing status (Börsnoterat)
  - Manufacturing countries (Tillverkningsländer)
  - Corporate structure (Koncernstruktur)

## Future Plans

- ✓ Suggest new brands directly on the site
- ✓ Report incorrect information with one click
- ✓ Visualize company structures and ownership hierarchies
- ✓ Map relationships between brands, parent companies, and investors
- ✓ Expand the database with more Swedish brands
- ✓ Link the sources behind every brand's information
- Add data visualization showing manufacturing distribution
- Give each brand its own page with full ownership history
- Filter by several statuses, categories and owner types at once
- Compare brands side by side
- Download filtered results as CSV or JSON
- Paginate the registry so large result sets stay fast

## Tech Stack

- React + TypeScript, Vite
- Vanilla CSS with design tokens (Sweden brand palette)
- Sanity CMS (Studio in `studio/`)
- Cloudflare Pages, with Pages Functions in `functions/` for all writes

## Development

```bash
npm install      # Install dependencies
npm run dev      # Start development server
npm run build    # Build for production
npm run studio   # Run Sanity Studio locally
```

## Docs

- [`docs/deployment.md`](docs/deployment.md): Cloudflare Pages, env vars, Sanity Studio and CORS
- [`docs/brand-research/`](docs/brand-research/): how brands are researched and verified
- [`docs/frontend-health.md`](docs/frontend-health.md): open accessibility and CSS work

---

Made by Maximilian | [relam.se](https://relam.se)
