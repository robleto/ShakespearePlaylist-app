'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { isAuthError } from '@neon/auth/next'
import { authClient } from '@/lib/auth/client'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useCollection } from '@/collections/context'
import { useAccount } from './AccountProvider'
import { downloadStamps } from '@/lib/export-stamps'
import { isNativeApp } from '@/lib/native'
import { startNativeOAuth } from '@/lib/native-oauth'
import { AppleSignInButton } from './AppleSignInButton'
import {
  confirmEmailCode,
  linkedProviders,
  providerLabel,
  sendEmailCode,
  startLink,
  takeLinkResult,
  type LinkResult,
} from '@/lib/account-links'
import type { SocialProvider } from '@/lib/native-oauth'

type Mode = 'sign-in' | 'sign-up'

/* Sign in, sign up, or — signed in — see the account and sign out. */
export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { status } = useAccount()

  // Lock body scroll + close on Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={status === 'signed-in' ? 'Account' : 'Sign in'}
      className="account-sheet"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      />
      <div className="page account-sheet-card">
        {status === 'signed-in' ? (
          <AccountView onClose={onClose} />
        ) : (
          <SignInView onClose={onClose} />
        )}
        <div
          className="mono-tiny"
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 14,
            marginTop: 16,
            fontSize: 8,
          }}
        >
          <a href="/support" style={{ color: 'var(--ink-soft)', textUnderlineOffset: 2 }}>
            HELP
          </a>
          <a href="/privacy" style={{ color: 'var(--ink-soft)', textUnderlineOffset: 2 }}>
            PRIVACY POLICY
          </a>
        </div>
      </div>
    </div>,
    document.body
  )
}

function SignInView({ onClose }: { onClose: () => void }) {
  const collection = useCollection()
  const { stamps } = usePlaybook()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const { error } =
        mode === 'sign-up'
          ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
          : await authClient.signIn.email({ email: email.trim(), password })
      if (error) {
        setError(messageFor(error, mode))
        return
      }
      onClose()
    } catch (e) {
      // The client throws on a non-OK response; network failures throw too.
      setError(
        isAuthError(e)
          ? messageFor(thrownDetails(e), mode)
          : 'Could not reach the passport office. Check your connection and try again.'
      )
    } finally {
      setBusy(false)
    }
  }

  const count = stamps.length
  const { visit, visits } = collection.vocab

  async function handleGoogle() {
    setError(null)
    setBusy(true)
    try {
      if (isNativeApp()) {
        // Google refuses the app's web view; run it in the browser sheet.
        await startNativeOAuth('google')
        return
      }
      // Leaves the site for Google and comes back to this page signed in.
      const { error } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: window.location.href,
      })
      if (error) setError(messageFor(error, mode))
    } catch {
      setError('Could not reach Google. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Header
        kicker={mode === 'sign-up' ? 'APPLICATION' : 'HOLDER SIGN-IN'}
        title={mode === 'sign-up' ? 'Issue a Passport' : 'Sign In'}
        onClose={onClose}
      >
        {count > 0
          ? `The ${count} ${count === 1 ? visit : visits} stamped in this browser will be saved to your passport.`
          : 'Keep your stamps safe and see them on every device.'}
        {mode === 'sign-in' &&
          ' Already have a passport on the website? Sign in the same way you do there and your stamps come with you.'}
      </Header>

      {/* Sign in with Apple sits first: App Store guideline 4.8 wants it
          offered as prominently as Google. In the app both run through the
          browser sheet (src/lib/native-oauth.ts). */}
      <AppleSignInButton />
      <button
        type="button"
        onClick={handleGoogle}
        disabled={busy}
        className="mono-cap"
        style={googleButton(busy)}
      >
        <GoogleMark />
        CONTINUE WITH GOOGLE
      </button>

      <div className="mono-tiny" style={orRule}>
        <span style={orLine} />
        OR WITH EMAIL
        <span style={orLine} />
      </div>

      {mode === 'sign-up' && (
        <Field label="Holder name">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
            maxLength={80}
            style={inputStyle}
          />
        </Field>
      )}
      <Field label="Email">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          style={inputStyle}
        />
      </Field>
      <Field label="Password">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
          minLength={mode === 'sign-up' ? 8 : undefined}
          required
          style={inputStyle}
        />
      </Field>

      {error && <ErrorNote>{error}</ErrorNote>}

      <button type="submit" disabled={busy} className="mono-cap" style={primaryButton(busy)}>
        {busy ? 'ONE MOMENT…' : mode === 'sign-up' ? 'ISSUE PASSPORT' : 'SIGN IN'}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')
          setError(null)
        }}
        className="play-sub"
        style={linkButton}
      >
        {mode === 'sign-up'
          ? 'Already hold a passport? Sign in.'
          : 'New here? Apply for a passport.'}
      </button>
    </form>
  )
}

function AccountView({ onClose }: { onClose: () => void }) {
  const { user, signOut } = useAccount()
  const collection = useCollection()
  const { account, unsaved, stamps } = usePlaybook()
  const [busy, setBusy] = useState(false)

  async function handleSignOut() {
    if (
      unsaved > 0 &&
      !window.confirm(
        `${unsaved} change${unsaved === 1 ? ' has' : 's have'} not reached your account yet and will be lost. Sign out anyway?`
      )
    ) {
      return
    }
    setBusy(true)
    try {
      await signOut()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Header
        kicker="HOLDER"
        title={account?.holderName || user?.name || 'Holder'}
        onClose={onClose}
      >
        {user?.email}
      </Header>

      <dl
        className="f-mono"
        style={{
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: '6px 14px',
          fontSize: 11,
          margin: '0 0 18px',
        }}
      >
        <dt className="mono-tiny">ISSUED</dt>
        <dd style={{ margin: 0 }}>{account?.issuedAt ? formatIssued(account.issuedAt) : '—'}</dd>
        <dt className="mono-tiny">STAMPS</dt>
        <dd style={{ margin: 0 }}>{stamps.length}</dd>
        <dt className="mono-tiny">RECORD</dt>
        <dd style={{ margin: 0 }}>
          {unsaved > 0
            ? `${unsaved} change${unsaved === 1 ? '' : 's'} waiting to save`
            : 'All saved'}
        </dd>
      </dl>

      <SignInMethods />

      <button
        type="button"
        onClick={() => downloadStamps(collection, stamps)}
        disabled={stamps.length === 0}
        className="mono-cap"
        style={{ ...primaryButton(false), marginBottom: 8 }}
      >
        DOWNLOAD MY STAMPS (CSV)
      </button>

      <button
        type="button"
        onClick={handleSignOut}
        disabled={busy}
        className="mono-cap"
        style={{
          ...primaryButton(busy),
          background: 'transparent',
          color: 'var(--ink)',
          border: '1px solid var(--ink-faint)',
        }}
      >
        {busy ? 'SIGNING OUT…' : 'SIGN OUT'}
      </button>

      <DeleteAccount />
    </div>
  )
}

/*
 * The ways into this account. Linking Apple or Google means either opens
 * the same passport; see src/lib/account-links.ts. An unverified email is
 * confirmed with a code first, because Neon only links verified accounts.
 */
function SignInMethods() {
  const { user } = useAccount()
  const [linked, setLinked] = useState<string[] | null>(null)
  const [result, setResult] = useState<LinkResult | null>(null)
  const [verifying, setVerifying] = useState<SocialProvider | null>(null)
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [verified, setVerified] = useState(false)

  useEffect(() => {
    setResult(takeLinkResult())
    void linkedProviders().then(setLinked)
  }, [])

  if (!user) return null
  const emailOk = user.emailVerified || verified

  async function link(provider: SocialProvider) {
    setError(null)
    setResult(null)
    if (!emailOk) {
      setVerifying(provider)
      return
    }
    setBusy(provider)
    try {
      await startLink(provider)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start linking.')
    } finally {
      setBusy(null)
    }
  }

  async function sendCode() {
    if (!user) return
    setBusy('send')
    setError(null)
    try {
      await sendEmailCode(user.email)
      setCodeSent(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the code.')
    } finally {
      setBusy(null)
    }
  }

  async function confirm() {
    if (!user || !verifying) return
    setBusy('confirm')
    setError(null)
    try {
      await confirmEmailCode(user.email, code)
      setVerified(true)
      const provider = verifying
      setVerifying(null)
      await startLink(provider)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not confirm the code.')
    } finally {
      setBusy(null)
    }
  }

  const rows: { id: string; provider?: SocialProvider }[] = [
    { id: 'credential' },
    { id: 'apple', provider: 'apple' },
    { id: 'google', provider: 'google' },
  ]
  const has = (id: string) => linked?.includes(id) ?? false
  // Only list email if the account has a password; Apple/Google-only accounts skip it.
  const shown = rows.filter((r) => r.provider || has(r.id))

  return (
    <section aria-label="Sign-in methods" style={{ margin: '0 0 18px' }}>
      <div className="mono-tiny" style={{ marginBottom: 6 }}>
        SIGN-IN METHODS
      </div>
      {result && (
        <p
          role="status"
          className="play-sub"
          style={{
            fontSize: 13,
            margin: '0 0 8px',
            color: result.error ? 'var(--vermilion)' : 'var(--ink)',
          }}
        >
          {result.error ??
            (has(result.provider)
              ? `${providerLabel(result.provider)} is linked. You can sign in with it on any device.`
              : `${providerLabel(result.provider)} was not linked. Try again.`)}
        </p>
      )}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {shown.map((r) => (
          <li
            key={r.id}
            className="f-mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 11,
              padding: '7px 0',
              borderTop: '1px solid var(--ink-faint)',
            }}
          >
            <span>{r.provider ? providerLabel(r.id) : `Email · ${user.email}`}</span>
            {linked === null ? (
              <span className="mono-tiny">…</span>
            ) : has(r.id) ? (
              <span className="mono-tiny" style={{ color: 'var(--ink)' }}>
                LINKED ✓
              </span>
            ) : r.provider ? (
              <button
                type="button"
                onClick={() => link(r.provider!)}
                disabled={busy !== null}
                className="mono-cap"
                style={{
                  fontSize: 9,
                  padding: '5px 10px',
                  border: '1px solid var(--ink)',
                  background: 'transparent',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                }}
              >
                {busy === r.provider ? 'OPENING…' : 'LINK'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      {verifying && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--ink-faint)' }}>
          <p className="play-sub" style={{ fontSize: 13, margin: '0 0 10px', color: 'var(--ink)' }}>
            First, confirm this is your email. We&rsquo;ll send a six-digit code to{' '}
            <strong>{user.email}</strong>; then {providerLabel(verifying)} opens to finish linking.
          </p>
          {!codeSent ? (
            <button
              type="button"
              onClick={sendCode}
              disabled={busy !== null}
              className="mono-cap"
              style={primaryButton(busy === 'send')}
            >
              {busy === 'send' ? 'SENDING…' : 'SEND CODE'}
            </button>
          ) : (
            <>
              <Field label="Code from the email">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  style={{ ...inputStyle, letterSpacing: '0.3em' }}
                />
              </Field>
              <button
                type="button"
                onClick={confirm}
                disabled={busy !== null || code.length !== 6}
                className="mono-cap"
                style={{
                  ...primaryButton(busy === 'confirm'),
                  opacity: code.length === 6 ? 1 : 0.45,
                }}
              >
                {busy === 'confirm'
                  ? 'CONFIRMING…'
                  : `CONFIRM AND LINK ${providerLabel(verifying).toUpperCase()}`}
              </button>
              <button
                type="button"
                onClick={sendCode}
                disabled={busy !== null}
                className="play-sub"
                style={{ ...linkButton, fontSize: 12 }}
              >
                Send a new code
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setVerifying(null)
              setError(null)
            }}
            className="play-sub"
            style={{ ...linkButton, fontSize: 12 }}
          >
            Not now
          </button>
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </section>
  )
}

/*
 * Closing the account for good: the App Store requires it in-app. Hidden
 * behind a quiet link, then a typed confirmation, with the export offered
 * first because nothing can be recovered afterwards.
 */
function DeleteAccount() {
  const { deleteAccount } = useAccount()
  const collection = useCollection()
  const { stamps } = usePlaybook()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { visit, visits } = collection.vocab

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="play-sub"
        style={{ ...linkButton, fontSize: 12, marginTop: 18 }}
      >
        Delete account
      </button>
    )
  }

  async function handleDelete() {
    setBusy(true)
    setError(null)
    try {
      await deleteAccount()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the account.')
      setBusy(false)
    }
  }

  const count = stamps.length
  return (
    <section
      aria-label="Delete account"
      style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--ink-faint)' }}
    >
      <div className="mono-cap" style={{ fontSize: 9, color: 'var(--vermilion)' }}>
        DELETE ACCOUNT
      </div>
      <p className="play-sub" style={{ fontSize: 13, margin: '6px 0 10px', color: 'var(--ink)' }}>
        This removes your passport, its {count} {count === 1 ? visit : visits}, and your sign-in, on
        every device. It cannot be undone.
      </p>
      {count > 0 && (
        <button
          type="button"
          onClick={() => downloadStamps(collection, stamps)}
          className="play-sub"
          style={{ ...linkButton, margin: '0 0 10px', padding: 0, fontSize: 13 }}
        >
          Download my stamps first
        </button>
      )}
      <Field label='Type "DELETE" to confirm'>
        <input
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          style={inputStyle}
        />
      </Field>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button
        type="button"
        onClick={handleDelete}
        disabled={busy || typed.trim().toUpperCase() !== 'DELETE'}
        className="mono-cap"
        style={{
          ...primaryButton(busy),
          background: 'var(--vermilion)',
          borderColor: 'var(--vermilion)',
          opacity: busy || typed.trim().toUpperCase() !== 'DELETE' ? 0.45 : 1,
        }}
      >
        {busy ? 'DELETING…' : 'DELETE MY ACCOUNT'}
      </button>
      <button
        type="button"
        onClick={() => {
          setOpen(false)
          setTyped('')
          setError(null)
        }}
        className="play-sub"
        style={linkButton}
      >
        Keep my account
      </button>
    </section>
  )
}

/** "2026-12-07T…" → "07·DEC·2026", the cover's issue-date style. */
export function formatIssued(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase()
  return `${String(d.getUTCDate()).padStart(2, '0')}·${month}·${d.getUTCFullYear()}`
}

/** A thrown auth error carries the server's own code on `.error`. */
function thrownDetails(e: { code?: string; message?: string; status?: number }) {
  const body = (e as { error?: { code?: unknown; status?: unknown } }).error
  return {
    code: typeof body?.code === 'string' ? body.code : e.code,
    status: typeof body?.status === 'number' ? body.status : e.status,
    message: e.message,
  }
}

function messageFor(error: { code?: string; message?: string; status?: number }, mode: Mode) {
  const code = (error.code ?? '').toUpperCase()
  if (code.includes('INVALID_EMAIL_OR_PASSWORD') || code.includes('INVALID_CREDENTIALS')) {
    return 'That email and password do not match a passport.'
  }
  if (code.includes('USER_ALREADY_EXISTS')) {
    return 'A passport already exists for that email. Sign in instead.'
  }
  if (code.includes('PASSWORD_TOO_SHORT')) return 'Use a password of at least 8 characters.'
  if (error.status === 503) return 'Accounts are not available on this server yet.'
  return (
    error.message ||
    (mode === 'sign-up' ? 'Could not issue the passport.' : 'Could not sign you in.')
  )
}

function Header({
  kicker,
  title,
  onClose,
  children,
}: {
  kicker: string
  title: string
  onClose: () => void
  children?: React.ReactNode
}) {
  return (
    <header style={{ paddingBottom: 10, borderBottom: '1px solid var(--ink)', marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ minWidth: 0 }}>
          <div className="mono-tiny" style={{ fontSize: 8 }}>
            {kicker}
          </div>
          <div className="play-title" style={{ fontSize: 22, marginTop: 2, lineHeight: 1 }}>
            {title}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mono-cap"
          aria-label="Close"
          style={{
            background: 'transparent',
            border: '1px solid var(--ink-faint)',
            padding: '4px 10px',
            color: 'var(--ink)',
            cursor: 'pointer',
            fontSize: 9,
          }}
        >
          CLOSE
        </button>
      </div>
      {children && (
        <div className="play-sub" style={{ fontSize: 12, marginTop: 6, color: 'var(--ink-soft)' }}>
          {children}
        </div>
      )}
    </header>
  )
}

function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="mono-cap"
      style={{
        color: 'var(--vermilion)',
        fontSize: 9,
        padding: '6px 8px',
        border: '1px solid var(--vermilion)',
        margin: '4px 0 12px',
        lineHeight: 1.5,
      }}
    >
      ! {children}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block', marginBottom: 12 }}>
      <span
        className="mono-cap"
        style={{
          fontSize: 8,
          letterSpacing: '0.18em',
          color: 'var(--ink-soft)',
          display: 'block',
          marginBottom: 4,
        }}
      >
        {label}
      </span>
      {children}
    </label>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  fontFamily: 'var(--font-body), system-ui, sans-serif',
  fontSize: 16,
  padding: '8px 10px',
  border: '1px solid var(--ink-faint)',
  background: 'var(--paper-deep)',
  color: 'var(--ink)',
  boxSizing: 'border-box',
  borderRadius: 0,
}

function primaryButton(busy: boolean): React.CSSProperties {
  return {
    width: '100%',
    fontSize: 10,
    padding: '11px 8px',
    marginTop: 4,
    border: '1px solid var(--ink)',
    color: 'var(--paper)',
    background: 'var(--ink)',
    cursor: busy ? 'wait' : 'pointer',
    fontWeight: 600,
    opacity: busy ? 0.7 : 1,
  }
}

const linkButton: React.CSSProperties = {
  display: 'block',
  margin: '14px auto 0',
  background: 'none',
  border: 'none',
  padding: 4,
  fontSize: 13,
  color: 'var(--ink-soft)',
  textDecoration: 'underline',
  textUnderlineOffset: 3,
  cursor: 'pointer',
}

function GoogleMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"
      />
    </svg>
  )
}

function googleButton(busy: boolean): React.CSSProperties {
  return {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    fontSize: 10,
    padding: '11px 8px',
    border: '1px solid var(--ink-faint)',
    color: 'var(--ink)',
    background: 'var(--paper-deep)',
    cursor: busy ? 'wait' : 'pointer',
    fontWeight: 600,
    opacity: busy ? 0.7 : 1,
  }
}

const orRule: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  fontSize: 8,
  margin: '14px 0 12px',
  color: 'var(--ink-soft)',
}

const orLine: React.CSSProperties = { flex: 1, height: 1, background: 'var(--ink-faint)' }
