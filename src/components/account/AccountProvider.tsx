'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authClient } from '@/lib/auth/client'
import { playbookStore } from '@/hooks/usePlaybook'
import { useCollection } from '@/collections/context'
import { AccountSheet } from './AccountSheet'
import { NativeOAuthBridge } from './NativeOAuthBridge'
import { linkReturning } from '@/lib/account-links'

/*
 * Who holds this passport. Signed out, stamps live only in this browser.
 * Signing in links the browser's passport to the account (importing any
 * stamps made while signed out) and keeps the two in sync from then on.
 */

export type AccountStatus = 'off' | 'loading' | 'signed-out' | 'signed-in'

export type AccountUser = { id: string; name: string; email: string; emailVerified: boolean }

type AccountContextValue = {
  status: AccountStatus
  user: AccountUser | null
  openAccount: () => void
  signOut: () => Promise<void>
  /** Delete the account and its stamps everywhere. Throws with a message on failure. */
  deleteAccount: () => Promise<void>
}

const AccountContext = createContext<AccountContextValue>({
  status: 'off',
  user: null,
  openAccount: () => {},
  signOut: async () => {},
  deleteAccount: async () => {},
})

export function useAccount(): AccountContextValue {
  return useContext(AccountContext)
}

/** Wait after the last edit before saving, so a burst of edits is one request. */
const SYNC_DEBOUNCE_MS = 800

export function AccountProvider({
  enabled,
  children,
}: {
  enabled: boolean
  children: React.ReactNode
}) {
  return enabled ? (
    <EnabledAccountProvider>{children}</EnabledAccountProvider>
  ) : (
    <AccountContext.Provider
      value={{
        status: 'off',
        user: null,
        openAccount: () => {},
        signOut: async () => {},
        deleteAccount: async () => {},
      }}
    >
      {children}
    </AccountContext.Provider>
  )
}

function EnabledAccountProvider({ children }: { children: React.ReactNode }) {
  const store = playbookStore(useCollection())
  const session = authClient.useSession()
  const [sheetOpen, setSheetOpen] = useState(false)

  // Back from linking Apple or Google: reopen the account to show how it went.
  useEffect(() => {
    if (linkReturning()) setSheetOpen(true)
  }, [])

  // Keyed on the values, not the session object: a refetch hands back a
  // new object, and the effects below should not re-run for it.
  const id = session.data?.user?.id
  const name = session.data?.user?.name ?? ''
  const email = session.data?.user?.email ?? ''
  const emailVerified = session.data?.user?.emailVerified === true
  const user = useMemo<AccountUser | null>(
    () => (id ? { id, name, email, emailVerified } : null),
    [id, name, email, emailVerified]
  )
  const status: AccountStatus = session.isPending ? 'loading' : user ? 'signed-in' : 'signed-out'
  const { refetch } = session

  const sync = useCallback(async () => {
    const outcome = await store.sync()
    if (outcome === 'unauthorized') refetch()
  }, [store, refetch])

  // Link on sign-in. A missing session alone never clears local stamps:
  // it may be a network failure or an expired cookie, and unsaved edits
  // would be lost. Only an explicit sign-out does that.
  useEffect(() => {
    if (!user) return
    store.link(user.id, user.name || user.email.split('@')[0])
    void sync()
  }, [user, store, sync])

  // Save edits shortly after they happen.
  useEffect(() => {
    if (!user) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = store.subscribe(() => {
      if (!store.snapshot.pending.length) return
      clearTimeout(timer)
      timer = setTimeout(() => void sync(), SYNC_DEBOUNCE_MS)
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [user, store, sync])

  // Catch up with other devices when the tab comes back or the network does.
  useEffect(() => {
    if (!user) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void sync()
    }
    const onOnline = () => void sync()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [user, sync])

  const signOut = useCallback(async () => {
    await authClient.signOut()
    store.unlink()
    setSheetOpen(false)
  }, [store])

  const deleteAccount = useCallback(async () => {
    const res = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ confirm: 'DELETE' }),
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(body.error ?? 'Could not delete the account.')
    }
    // The session died with the user; clear the cookie and this browser's copy.
    await authClient.signOut().catch(() => {})
    store.unlink()
    setSheetOpen(false)
  }, [store])

  const value = useMemo<AccountContextValue>(
    () => ({ status, user, openAccount: () => setSheetOpen(true), signOut, deleteAccount }),
    [status, user, signOut, deleteAccount]
  )

  return (
    <AccountContext.Provider value={value}>
      {children}
      <AccountSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <NativeOAuthBridge />
    </AccountContext.Provider>
  )
}
