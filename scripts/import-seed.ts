/**
 * Load a collection's seed.json into one account's passport.
 *
 *   pnpm db:import-seed -- --email you@example.com [--collection shakespeare]
 *
 * Before accounts, seed.json put the site owner's viewings into every
 * browser. Browsers now drop those "seed-…" stamps (see isSeedStamp), and
 * this script gives them to the account they belong to. Re-running is
 * safe: a stamp already stored is left as it is.
 */
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { PrismaClient } from '@prisma/client'

type Viewing = {
  id: string
  itemId: string
  date: string
  fields: Record<string, string>
  notes?: string
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}

/** "2019-08" → 2019-08-01, so imported stamps sort by when they were seen. */
function createdAtFor(date: string): Date {
  const [y, m = '01', d = '01'] = date.split('-')
  return new Date(`${y}-${m}-${d}T00:00:00.000Z`)
}

async function main() {
  const email = arg('email')
  const collectionId = arg('collection') ?? 'shakespeare'
  if (!email) throw new Error('Pass --email of the account to import into.')

  const file = path.join(process.cwd(), 'src/collections', collectionId, 'seed.json')
  if (!existsSync(file)) throw new Error(`No seed.json for collection "${collectionId}".`)
  const { viewings } = JSON.parse(readFileSync(file, 'utf8')) as { viewings: Viewing[] }

  const db = new PrismaClient()
  try {
    const users = await db.$queryRaw<{ id: string; name: string | null }[]>`
      select id, name from neon_auth."user" where lower(email) = lower(${email}) limit 1`
    const user = users[0]
    if (!user) throw new Error(`No account for ${email}. Sign up on the site first.`)

    const passport = await db.passport.upsert({
      where: { userId_collectionId: { userId: user.id, collectionId } },
      create: { userId: user.id, collectionId, holderName: user.name || email.split('@')[0] },
      update: {},
    })

    const { count } = await db.stamp.createMany({
      data: viewings.map((v) => {
        const at = createdAtFor(v.date)
        return {
          id: v.id,
          passportId: passport.id,
          itemId: v.itemId,
          date: v.date,
          fields: v.fields,
          notes: v.notes ?? null,
          source: 'manual',
          createdAt: at,
          updatedAt: at,
        }
      }),
      skipDuplicates: true,
    })
    console.log(
      `Imported ${count} of ${viewings.length} stamps into ${email}'s ${collectionId} passport.`
    )
  } finally {
    await db.$disconnect()
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
