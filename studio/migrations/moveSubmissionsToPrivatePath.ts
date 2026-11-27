/**
 * Migration: move brandProposal and suggestion documents to private `submission.*` IDs.
 *
 * The production dataset is public, and anonymous queries can read every
 * root-path document. These two types hold submitters' email addresses, so they
 * must live under a dotted ID path, which Sanity only serves to authenticated
 * requests. New submissions already get `submission.<uuid>` from
 * functions/_lib/sanity.ts; this moves the ones created before that change.
 *
 * Each document is recreated as `submission.<old id>` with identical fields, and
 * the old one (plus its draft, if any) is deleted, all in one transaction.
 *
 * Run from studio/ (uses your Sanity CLI login, no token needed):
 *   npx sanity exec migrations/moveSubmissionsToPrivatePath.ts --with-user-token            # dry run
 *   npx sanity exec migrations/moveSubmissionsToPrivatePath.ts --with-user-token -- --apply # write
 */

import { getCliClient } from 'sanity/cli'

const client = getCliClient({ apiVersion: '2024-01-01' })
const apply = process.argv.includes('--apply')

type Doc = { _id: string; _type: string; [key: string]: unknown }

const SYSTEM_FIELDS = ['_id', '_rev', '_createdAt', '_updatedAt']

async function main() {
  // Root-path documents only: anything already containing a dot is private.
  // path("*") matches IDs with no dot. (`match` is full-text search, not a glob,
  // so `!(_id match "*.*")` let drafts.* through on the first run.)
  const published = await client.fetch<Doc[]>(
    `*[_type in ["brandProposal", "suggestion"] && _id in path("*")]`,
  )
  const draftIds = await client.fetch<string[]>(
    `*[_id in $ids]._id`,
    { ids: published.map((d) => `drafts.${d._id}`) },
  )

  if (published.length === 0) {
    console.log('Nothing to move: no public brandProposal/suggestion documents.')
    return
  }

  const tx = client.transaction()
  for (const doc of published) {
    const fields = Object.fromEntries(
      Object.entries(doc).filter(([key]) => !SYSTEM_FIELDS.includes(key)),
    )
    const newId = `submission.${doc._id}`
    console.log(`${doc._type.padEnd(14)} ${doc._id} -> ${newId}`)
    tx.createIfNotExists({ ...fields, _id: newId, _type: doc._type })
    tx.delete(doc._id)
  }
  // A draft may hold unpublished edits; deleting it would lose them. Stop instead.
  if (draftIds.length > 0) {
    console.error(`Unpublished drafts exist, publish or discard them first:\n  ${draftIds.join('\n  ')}`)
    process.exit(1)
  }

  if (!apply) {
    console.log(`\nDry run: ${published.length} document(s) would move. Re-run with -- --apply to write.`)
    return
  }
  await tx.commit()
  console.log(`\nMoved ${published.length} document(s).`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
