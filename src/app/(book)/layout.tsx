import { AppChrome } from '@/components/passport/AppChrome'
import { DesktopBook } from '@/components/book/DesktopBook'
import { MobileBook } from '@/components/book/MobileBook'
import { BookKeys } from '@/components/book/BookKeys'

/* The passport: cover + one page per play. Showings live outside the
 * book (see /showings) so the book only records what was seen. */
export default function BookLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <aside className="handheld-notice" role="note">
        <span className="hn-title">Notice of Form · For handheld carriage</span>
        <span className="hn-body">Rendered at issue size. Open this URL on a phone to attend.</span>
      </aside>
      <main className="page-stage" data-frost="thin">
        {/* The routes still render (SSR, 404s, metadata), but both
            editions draw pages from play data so they can hold two
            locations on screen during a page turn. */}
        <div className="route-source" hidden>
          {children}
        </div>
        <MobileBook />
        <DesktopBook />
        <BookKeys />
      </main>
      <AppChrome />
    </>
  )
}
