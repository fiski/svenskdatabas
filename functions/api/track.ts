import { Ctx, json, mutate, cleanString, queryPublic } from '../_lib/sanity'

// Sanity document IDs only allow a-zA-Z0-9._- so Swedish letters must be folded
// (NFD splits å/ä/ö into a/o + a combining mark, which is then dropped). This
// deliberately merges "kläder" and "klader" into one counter.
function searchSlug(term: string): string {
  return term
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Ogiltig förfrågan.' }, 400)
  }

  const kind = cleanString(body.kind, 20)

  if (kind === 'brandView') {
    const brandId = cleanString(body.brandId, 100)
    if (!brandId) return json({ error: 'Obligatoriska fält saknas.' }, 400)

    // Only count brands that exist, so arbitrary IDs can't mint new documents.
    // The name comes from Sanity too, not from the request.
    const brandName = await queryPublic<string>(
      env,
      '*[_type == "brand" && _id == $id][0].varumarke',
      { id: brandId },
    )
    if (!brandName) return json({ error: 'Okänt varumärke.' }, 400)

    const docId = `brandStats-${brandId}`
    return mutate(env, [
      { createIfNotExists: { _id: docId, _type: 'brandStats', brandId, brandName, viewCount: 0 } },
      { patch: { id: docId, inc: { viewCount: 1 } } },
    ])
  }

  if (kind === 'search') {
    const term = cleanString(body.term, 100).toLowerCase()
    const slug = searchSlug(term)
    if (!slug) return json({ error: 'Obligatoriska fält saknas.' }, 400)

    const docId = `searchStats-${slug}`
    return mutate(env, [
      { createIfNotExists: { _id: docId, _type: 'searchStats', term, searchCount: 0 } },
      { patch: { id: docId, inc: { searchCount: 1 } } },
    ])
  }

  return json({ error: 'Okänd typ.' }, 400)
}
