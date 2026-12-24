import './globals.css'
import '@/components/book/book.css'
import '@/collections/ballparks/theme.css'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { Cinzel, EB_Garamond, IBM_Plex_Sans, IBM_Plex_Mono, Zilla_Slab } from 'next/font/google'
import { StampDefs } from '@/components/passport/StampDefs'
import { TopNav } from '@/components/TopNav'
import { COLLECTION_IDS, getCollection } from '@/collections'
import type { CollectionId } from '@/collections/hosts'
import { CollectionProvider } from '@/collections/context'
import { AccountProvider } from '@/components/account/AccountProvider'
import { authEnabled } from '@/lib/auth/enabled'
import GoogleAnalytics from '../GoogleAnalytics'
import { RegisterServiceWorker } from '@/components/RegisterServiceWorker'

/*
 * Root layout, one per collection. Requests arrive here through
 * src/middleware.ts, which rewrites /x to /<collection>/x by host.
 */

const garamond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-display',
})

/* Titling faces. A collection's theme picks one as --font-title. */
const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-cinzel',
})

const slab = Zilla_Slab({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--font-slab',
})

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  display: 'swap',
  variable: '--font-body',
})

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-mono',
})

type Params = { params: { collection: string } }

export function generateStaticParams() {
  return COLLECTION_IDS.map((collection) => ({ collection }))
}

export function generateMetadata({ params }: Params): Metadata {
  const c = getCollection(params.collection)
  if (!c) return {}
  return {
    title: c.site.name,
    description: c.site.description,
    icons: {
      icon: [{ url: c.icons.svg, type: 'image/svg+xml' }],
      ...(c.icons.apple ? { apple: c.icons.apple } : {}),
    },
    manifest: '/api/manifest',
    // iOS reads these, not the manifest, for a home-screen launch.
    appleWebApp: { capable: true, title: c.site.mark[0], statusBarStyle: 'black' },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0e0d0c',
}

export default function RootLayout({ children, params }: Params & { children: React.ReactNode }) {
  const c = getCollection(params.collection)
  if (!c) notFound()
  const fonts = [garamond, cinzel, slab, plexSans, plexMono].map((f) => f.variable).join(' ')
  return (
    <html
      lang="en"
      data-edition="light"
      data-collection={c.id}
      className={fonts}
      suppressHydrationWarning
    >
      <head>
        {/* The iPhone app tags its user agent; mark the page before it
            paints so app-only rules (e.g. no Showings in v1) never flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(/ShakespeareApp/.test(navigator.userAgent))document.documentElement.setAttribute('data-app','ios')",
          }}
        />
      </head>
      <body>
        <GoogleAnalytics />
        <RegisterServiceWorker />
        <CollectionProvider id={c.id as CollectionId}>
          <AccountProvider enabled={authEnabled()}>
            <StampDefs />
            <TopNav />
            {children}
          </AccountProvider>
        </CollectionProvider>
      </body>
    </html>
  )
}
