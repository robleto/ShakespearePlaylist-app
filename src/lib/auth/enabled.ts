/** Accounts are on when Neon Auth is configured; otherwise the passport is browser-only. */
export function authEnabled(): boolean {
  return Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET)
}
