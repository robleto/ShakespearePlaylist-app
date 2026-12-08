import { getAuth } from '@/lib/auth/server'

/* Same-origin proxy for Neon Auth, so its session cookie is first-party. */

type Ctx = { params: { path: string[] } }
type Handler = (req: Request, ctx: Ctx) => Promise<Response>

function forward(method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'): Handler {
  return async (req, ctx) => {
    const auth = getAuth()
    if (!auth) return Response.json({ error: 'Accounts are not configured.' }, { status: 503 })
    // The SDK expects Next 15+ async params; a resolved promise is the same.
    return auth.handler()[method](req, { params: Promise.resolve(ctx.params) })
  }
}

export const GET = forward('GET')
export const POST = forward('POST')
export const PUT = forward('PUT')
export const DELETE = forward('DELETE')
export const PATCH = forward('PATCH')
