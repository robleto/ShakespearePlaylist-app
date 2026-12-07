'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { isAuthError } from '@neon/auth/next'
import { authClient } from '@/lib/auth/client'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useCollection } from '@/collections/context'
import { useAccount } from './AccountProvider'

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
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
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
      <div
        className="page"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 420,
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '20px 20px 24px',
          borderTop: '2px solid var(--ink)',
          animation: 'sheet-in 220ms ease-out',
          paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {status === 'signed-in' ? (
          <AccountView onClose={onClose} />
        ) : (
          <SignInView onClose={onClose} />
        )}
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
      </Header>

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
    </div>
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
