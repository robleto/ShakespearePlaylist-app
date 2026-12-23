import { currentUser, getAuth } from '@/lib/auth/server'
import { dbEnabled, getDb } from '@/lib/db'

/*
 * POST /api/account/delete: close the signed-in holder's account for good.
 *
 * One transaction removes every passport the user holds (stamps go with
 * them by cascade) and the Neon Auth user itself (sessions and linked
 * sign-ins go by cascade). The App Store requires this to be possible
 * from inside the app. The body must repeat "DELETE" so a stray request
 * can't do it.
 */

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (!getAuth() || !dbEnabled()) {
    return Response.json({ error: 'Accounts are not configured.' }, { status: 503 })
  }
  const user = await currentUser()
  if (!user) return Response.json({ error: 'Not signed in.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { confirm?: unknown } | null
  if (body?.confirm !== 'DELETE') {
    return Response.json({ error: 'Confirmation missing.' }, { status: 400 })
  }

  try {
    const db = getDb()
    await db.$transaction([
      db.passport.deleteMany({ where: { userId: user.id } }),
      db.$executeRaw`DELETE FROM neon_auth.verification WHERE identifier = ${user.email}`,
      db.$executeRaw`DELETE FROM neon_auth."user" WHERE id = ${user.id}::uuid`,
    ])
    return Response.json({ deleted: true })
  } catch (e) {
    console.error('[account/delete]', e)
    return Response.json({ error: 'Could not delete the account.' }, { status: 500 })
  }
}
