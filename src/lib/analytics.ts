import { postApi } from './api'

export function trackBrandView(brandId: string, brandName: string): void {
  // localStorage throws when the browser blocks site data. This runs inside the
  // row's click handler, so an uncaught throw would stop the row from expanding.
  // Without storage the 5-minute dedupe is skipped and the view is still counted.
  try {
    const key = `viewed_${brandId}`
    const last = localStorage.getItem(key)
    if (last && Date.now() - Number(last) < 300_000) return
    localStorage.setItem(key, String(Date.now()))
  } catch {
    // storage unavailable
  }

  postApi('/api/track', { kind: 'brandView', brandId, brandName }).catch(() => {})
}

export function trackSearch(term: string): void {
  const normalized = term.trim().toLowerCase()
  if (!normalized) return

  postApi('/api/track', { kind: 'search', term: normalized }).catch(() => {})
}
