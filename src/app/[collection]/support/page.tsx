import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCollection } from '@/collections'

type Params = { collection: string }

export function generateMetadata({ params }: { params: Params }): Metadata {
  const c = getCollection(params.collection)
  return c ? { title: `Support · ${c.site.name}` } : {}
}

const CONTACT = 'greg@robleto.com'

/* Help and contact, for the website and the iPhone app (App Store Connect's support URL). */
export default function SupportPage({ params }: { params: Params }) {
  const c = getCollection(params.collection)
  if (!c) notFound()
  const name = c.site.name
  const { item, visit, visits } = c.vocab
  return (
    <main className="showings legal">
      <header className="sh-head">
        <div className="mono-cap sh-kicker">SUPPORT</div>
        <h1 className="play-title sh-title">Help</h1>
        <p className="play-sub sh-blurb">
          Something not working, or a question about {name}? Write to{' '}
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a> and you will hear back, usually within a day
          or two.
        </p>
      </header>

      <section>
        <h2 className="mono-cap">COMMON QUESTIONS</h2>
        <ul>
          <li>
            <strong>How do I stamp a page?</strong> Open the {item}, describe the {visit} in your
            own words (where, when, who with) and it fills in the details; then press Stamp.
          </li>
          <li>
            <strong>Do I need an account?</strong> No. Without one, your {visits} stay on this
            device. Sign in with Apple, Google or email to keep them safe and see them on every
            device.
          </li>
          <li>
            <strong>Some stamps are missing on a new device.</strong> Sign in with the same account
            you used before; stamps saved on the old device sync once you sign in there too.
          </li>
          <li>
            <strong>Can I get my data out?</strong> Yes. Export CSV from the Index, or Download my
            stamps under Account.
          </li>
          <li>
            <strong>How do I delete my account?</strong> Under Account, choose Delete account. It
            removes your account and every stamp at once.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mono-cap">PRIVACY</h2>
        <p>
          What is kept and why: <Link href="/privacy">the privacy policy</Link>.
        </p>
      </section>
    </main>
  )
}
