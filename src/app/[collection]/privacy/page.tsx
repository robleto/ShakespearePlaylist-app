import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCollection } from '@/collections'

type Params = { collection: string }

export function generateMetadata({ params }: { params: Params }): Metadata {
  const c = getCollection(params.collection)
  return c ? { title: `Privacy · ${c.site.name}` } : {}
}

const UPDATED = '23 December 2026'
const CONTACT = 'greg@robleto.com'

/* The privacy policy, for the website and the iPhone app (App Store Connect links here). */
export default function PrivacyPage({ params }: { params: Params }) {
  const c = getCollection(params.collection)
  if (!c) notFound()
  const name = c.site.name
  const { visits } = c.vocab
  return (
    <main className="showings legal">
      <header className="sh-head">
        <div className="mono-cap sh-kicker">PRIVACY POLICY</div>
        <h1 className="play-title sh-title">Privacy</h1>
        <p className="play-sub sh-blurb">
          {name} is a personal passport for the live performances you have seen. This page explains
          what it keeps about you and why. Last updated {UPDATED}.
        </p>
      </header>

      <section>
        <h2 className="mono-cap">WHAT IT KEEPS</h2>
        <ul>
          <li>
            <strong>Your stamps:</strong> the {visits} you record, with the dates, places and notes
            you give them.
          </li>
          <li>
            <strong>Your account, if you make one:</strong> your name and email address, a password
            (stored only as a secure hash), or the identity Apple or Google confirms when you sign
            in with them. If you use Apple&rsquo;s &ldquo;Hide My Email&rdquo;, we only see the
            relay address.
          </li>
          <li>
            <strong>Usage statistics:</strong> Google Analytics counts page views and general device
            and location information (no more precise than a city), so we can see which pages are
            used. It does not receive your stamps or account details.
          </li>
        </ul>
        <p>
          Without an account, your stamps stay on your device, in your browser&rsquo;s or the
          app&rsquo;s local storage. With an account, they are also saved to our database so they
          appear on every device you sign in on.
        </p>
      </section>

      <section>
        <h2 className="mono-cap">WHO HANDLES IT</h2>
        <ul>
          <li>
            <strong>Neon</strong> stores accounts and saved stamps.
          </li>
          <li>
            <strong>Netlify</strong> hosts the website and the server behind the app.
          </li>
          <li>
            <strong>Anthropic</strong> reads the words you type when you describe a visit in your
            own words, so it can fill in the play, date and place. That text is sent only when you
            ask it to read, and is not used to train its models.
          </li>
          <li>
            <strong>Apple and Google</strong> confirm who you are when you sign in with them.
          </li>
          <li>
            <strong>Google Analytics</strong> provides the usage statistics above.
          </li>
        </ul>
        <p>We do not sell your information, show ads, or share it with anyone else.</p>
      </section>

      <section>
        <h2 className="mono-cap">YOUR CHOICES</h2>
        <ul>
          <li>
            <strong>Export:</strong> download every stamp as a spreadsheet from the Index or your
            account.
          </li>
          <li>
            <strong>Delete:</strong> under Account, choose Delete account. Your account, your
            passport and every stamp are removed from our database at once, on every device.
          </li>
          <li>
            <strong>Stay local:</strong> you can use the passport without an account at all.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mono-cap">CHILDREN</h2>
        <p>
          {name} is not directed at children under 13, and we do not knowingly collect their
          information.
        </p>
      </section>

      <section>
        <h2 className="mono-cap">CONTACT</h2>
        <p>
          Questions or requests: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. If this policy
          changes, the date at the top will change with it.
        </p>
      </section>
    </main>
  )
}
