import { APP_SCHEME } from '@/lib/native-scheme'

/*
 * GET /auth/app-return: where Neon sends the browser sheet when an in-app
 * sign-in finishes. Hands the verifier back to the app through its URL
 * scheme (see src/lib/native-oauth.ts). The button covers a sheet that
 * won't follow the automatic jump.
 */
export function GET(req: Request) {
  const { search } = new URL(req.url)
  const target = `${APP_SCHEME}://auth/app-return${search}`
  const safe = target.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Returning to the app</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0d0c;font:16px Georgia,serif;color:#ece4d0;text-align:center}
a{display:inline-block;margin-top:16px;padding:14px 24px;border-radius:999px;background:#ece4d0;color:#1b2742;font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.2em;text-decoration:none}</style>
</head><body><main><p>Done. Returning to your passport…</p>
<a href="${safe}">RETURN TO THE APP</a></main>
<script>location.replace(${JSON.stringify(target).replace(/</g, '\\u003c')})</script>
</body></html>`
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  })
}
