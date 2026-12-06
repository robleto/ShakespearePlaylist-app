import './globals.css'
import '@/components/book/book.css'
import type { Metadata, Viewport } from 'next'
import { Cinzel, EB_Garamond, IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google'
import { StampDefs } from '@/components/passport/StampDefs'
import { TopNav } from '@/components/TopNav'
import GoogleAnalytics from './GoogleAnalytics'

const garamond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-display',
})

/* Titling face for play names and the site mark: carved Roman capitals. */
const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-title',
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

export const metadata: Metadata = {
  title: 'Shakespeare Productions',
  description:
    'A passport for live Shakespeare. Thirty-nine plays, stamped on the page when the show is seen.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-edition="light"
      className={`${garamond.variable} ${cinzel.variable} ${plexSans.variable} ${plexMono.variable}`}
    >
      <body>
        <GoogleAnalytics />
        <StampDefs />
        <TopNav />
        {children}
      </body>
    </html>
  )
}
