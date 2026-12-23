import { collectionIdForHost } from '@/collections/hosts'
import { getCollection } from '@/collections'

/*
 * The web app manifest, per collection: the host picks which one, as it
 * does for pages. It makes the passport installable to a phone's home
 * screen, opening full-screen without browser chrome.
 */
export function GET(req: Request) {
  const c = getCollection(collectionIdForHost(req.headers.get('host')))!
  const app = c.icons.app
  const icons = app
    ? [
        { src: app.size192, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: app.size512, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: app.maskable512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ]
    : [{ src: c.icons.svg, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]

  const manifest = {
    id: '/',
    name: c.site.name,
    short_name: c.site.mark[0],
    description: c.site.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0e0d0c',
    theme_color: '#0e0d0c',
    icons,
  }
  return new Response(JSON.stringify(manifest), {
    headers: {
      'content-type': 'application/manifest+json',
      'cache-control': 'public, max-age=3600',
    },
  })
}
