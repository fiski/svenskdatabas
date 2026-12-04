# Deployment

The site (brandsfrom.se) runs on **Cloudflare Pages**, deployed automatically from the `main` branch of the GitHub repo. The migration from GitHub Pages is finished; there is no GitHub Actions workflow any more.

## Build settings (Cloudflare Pages)

| Setting | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm run build` (`tsc -b && vite build`, then `scripts/generate-sitemap.mjs` writes the sitemap from Sanity and git dates) |
| Output directory | `dist` |
| Node version | from `.node-version` (20) |

Routing uses `BrowserRouter`, so `public/_redirects` sends every path to `index.html` (`/* /index.html 200`). Every pull request gets a preview deployment.

## Environment variables

Set in Cloudflare Pages → project → Settings → Environment variables, for both Production and Preview.

**Build-time (public, read by the frontend):**

| Variable | Value |
|---|---|
| `VITE_SANITY_PROJECT_ID` | `kmjh3e1f` |
| `VITE_SANITY_DATASET` | `production` |

**Runtime secrets for Pages Functions (`functions/`), never `VITE_`-prefixed:**

| Variable | Used by | Required |
|---|---|---|
| `SANITY_PROJECT_ID` | all `/api/*` | yes |
| `SANITY_DATASET` | all `/api/*` | yes |
| `SANITY_WRITE_TOKEN` | all `/api/*` | yes |
| `RESEND_API_KEY` | email notifications (`functions/_lib/notify.ts`) | no, skipped if unset |
| `NOTIFY_EMAIL` | notification recipient | no |
| `NOTIFY_FROM` | notification sender, defaults to `onboarding@resend.dev` | no |

The frontend never holds a write token, and the dataset is public: documents holding personal data must use a dotted `submission.<uuid>` id (see `CLAUDE.md`). Writes (brand proposals, suggestions, view/search stats) go through `/api/proposal`, `/api/suggestion` and `/api/track`.

## Sanity

- **Studio:** `npm run studio` locally (`http://localhost:3333`); `npm run studio:deploy` publishes it to `*.sanity.studio`. Redeploy after any change in `studio/schemaTypes/`.
- **CORS:** the production domain, `http://localhost:5173` and `http://localhost:3333` must be allowed in sanity.io/manage → project `kmjh3e1f` → API.

## Custom domain

`brandsfrom.se` is an apex domain with its nameservers on Cloudflare, attached under the Pages project's **Custom domains**.
