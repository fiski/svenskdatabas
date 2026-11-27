export interface Env {
  SANITY_PROJECT_ID: string
  SANITY_DATASET: string
  SANITY_WRITE_TOKEN: string
  RESEND_API_KEY?: string
  NOTIFY_EMAIL?: string
  NOTIFY_FROM?: string
}

export interface Ctx {
  request: Request
  env: Env
  waitUntil: (promise: Promise<unknown>) => void
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function mutate(env: Env, mutations: Record<string, unknown>[]): Promise<Response> {
  const url = `https://${env.SANITY_PROJECT_ID}.api.sanity.io/v2024-01-01/data/mutate/${env.SANITY_DATASET}`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.SANITY_WRITE_TOKEN}`,
    },
    body: JSON.stringify({ mutations }),
  })
  if (!res.ok) {
    console.error('Sanity mutate failed:', res.status, await res.text())
    return json({ error: 'Kunde inte spara.' }, 502)
  }
  return json({ ok: true })
}

// Reads a single published value with a public (unauthenticated) query.
// Returns null on any failure so callers can treat "unknown" and "unreachable" alike.
export async function queryPublic<T>(env: Env, query: string, params: Record<string, string>): Promise<T | null> {
  const search = new URLSearchParams({ query, perspective: 'published' })
  for (const [key, value] of Object.entries(params)) search.set(`$${key}`, JSON.stringify(value))
  const url = `https://${env.SANITY_PROJECT_ID}.apicdn.sanity.io/v2024-01-01/data/query/${env.SANITY_DATASET}?${search}`
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const { result } = (await res.json()) as { result: T | null }
    return result ?? null
  } catch {
    return null
  }
}

// User submissions (brandProposal, suggestion) hold submitters' email addresses.
// The dataset is public, so they must live under a dotted ID path: Sanity only
// serves root-path documents to unauthenticated requests, so `submission.*` is
// readable by the Studio and tokens but not by anonymous queries.
export function submissionId(): string {
  return `submission.${crypto.randomUUID()}`
}

// Honeypot: the forms render a visually hidden `website` field that people never
// see. Bots that fill every input trip it, and get a fake success so they don't adapt.
export function isBot(body: Record<string, unknown>): boolean {
  return typeof body.website === 'string' && body.website.trim() !== ''
}

export function cleanString(value: unknown, maxLength = 2000): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export function cleanStringArray(value: unknown, maxItems = 30, maxLength = 100): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((v): v is string => typeof v === 'string')
    .slice(0, maxItems)
    .map((v) => v.trim().slice(0, maxLength))
    .filter(Boolean)
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}
