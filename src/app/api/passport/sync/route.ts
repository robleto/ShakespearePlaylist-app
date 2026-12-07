import type { Prisma, Stamp as StampRow } from '@prisma/client'
import { getCollection } from '@/collections'
import { getItem } from '@/engine/items'
import { currentUser, getAuth } from '@/lib/auth/server'
import { dbEnabled, getDb } from '@/lib/db'
import { type SyncResponse, syncRequest } from '@/lib/sync'
import type { Stamp } from '@/types/stamp'

/*
 * POST /api/passport/sync — the server half of src/lib/sync.ts.
 *
 * Takes the browser's changed stamps, keeps each one only if it is a
 * newer edit than the stored copy, then returns every stamp written since
 * the browser's cursor. The passport is created on first sync, which is
 * how stamps made while signed out are imported.
 */

/** Re-read this much before the cursor, so a write that committed late is not missed. */
const CURSOR_OVERLAP_MS = 10_000

export const dynamic = 'force-dynamic'

function toStamp(row: StampRow): Stamp {
  const s: Stamp = {
    id: row.id,
    itemId: row.itemId,
    date: row.date,
    fields: (row.fields ?? {}) as Stamp['fields'],
    source: row.source === 'ai-chat' ? 'ai-chat' : 'manual',
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
  if (row.notes) s.notes = row.notes
  if (row.deletedAt) s.deletedAt = row.deletedAt.toISOString()
  return s
}

function toRow(s: Stamp): Omit<Prisma.StampUncheckedCreateInput, 'passportId'> {
  return {
    id: s.id,
    itemId: s.itemId,
    date: s.date,
    fields: s.fields,
    notes: s.notes ?? null,
    source: s.source,
    createdAt: new Date(s.createdAt),
    updatedAt: new Date(s.updatedAt),
    deletedAt: s.deletedAt ? new Date(s.deletedAt) : null,
  }
}

export async function POST(req: Request) {
  try {
    return await sync(req)
  } catch (e) {
    console.error('[passport/sync]', e)
    const detail =
      process.env.NODE_ENV === 'development' && e instanceof Error ? e.message : undefined
    return Response.json({ error: 'Could not sync.', detail }, { status: 500 })
  }
}

async function sync(req: Request): Promise<Response> {
  if (!getAuth() || !dbEnabled()) {
    return Response.json({ error: 'Accounts are not configured.' }, { status: 503 })
  }
  const user = await currentUser()
  const db = getDb()
  if (!user) return Response.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = syncRequest.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Invalid request.' }, { status: 400 })
  const body = parsed.data
  const collection = getCollection(body.collection)
  if (!collection) return Response.json({ error: 'Unknown collection.' }, { status: 400 })

  // Taken before any write: the next pull starts here (less the overlap).
  const startedAt = new Date()

  const holderName = body.holderName || user.name || user.email.split('@')[0] || 'Holder'
  const passport = await db.passport.upsert({
    where: { userId_collectionId: { userId: user.id, collectionId: collection.id } },
    create: { userId: user.id, collectionId: collection.id, holderName },
    update: {},
  })

  // Only stamps for items this collection has.
  const incoming = body.stamps.filter((s) => getItem(collection, s.itemId))
  if (incoming.length) {
    const stored = await db.stamp.findMany({
      where: { passportId: passport.id, id: { in: incoming.map((s) => s.id) } },
      select: { id: true, updatedAt: true },
    })
    const storedAt = new Map(stored.map((r) => [r.id, r.updatedAt.getTime()]))
    const creates = incoming.filter((s) => !storedAt.has(s.id))
    const updates = incoming.filter(
      (s) => storedAt.has(s.id) && Date.parse(s.updatedAt) > storedAt.get(s.id)!
    )
    await db.$transaction([
      db.stamp.createMany({
        data: creates.map((s) => ({ ...toRow(s), passportId: passport.id })),
        skipDuplicates: true,
      }),
      ...updates.map((s) => {
        const { id, ...data } = toRow(s)
        return db.stamp.update({
          where: { passportId_id: { passportId: passport.id, id: id as string } },
          data,
        })
      }),
    ])
  }

  const since = body.cursor ? new Date(Date.parse(body.cursor) - CURSOR_OVERLAP_MS) : null
  const rows = await db.stamp.findMany({
    where: { passportId: passport.id, ...(since ? { syncedAt: { gt: since } } : {}) },
    orderBy: { syncedAt: 'asc' },
  })

  const res: SyncResponse = {
    passport: { holderName: passport.holderName, issuedAt: passport.issuedAt.toISOString() },
    stamps: rows.map(toStamp),
    cursor: startedAt.toISOString(),
  }
  return Response.json(res)
}
