import { NextResponse, type NextRequest } from 'next/server'
import { collectionIdForHost } from '@/collections/hosts'

/*
 * One deployment serves every collection. The host picks which one, and
 * the path is rewritten under it: /play/hamlet → /shakespeare/play/hamlet.
 * The browser keeps the public URL. Locally, ballparks.localhost:3001
 * serves the ballparks collection.
 */
export function middleware(req: NextRequest) {
  const id = collectionIdForHost(req.headers.get('host'))
  const url = req.nextUrl.clone()
  url.pathname = `/${id}${url.pathname === '/' ? '' : url.pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  // Pages only: not the API, Next's own assets, or files with an extension.
  matcher: ['/((?!api|_next|.*\\..*).*)'],
}
