// Native touches for the iPhone app. On the web these are no-ops, so callers
// never need to check where they are running.
import { Capacitor } from '@capacitor/core'

export const isNativeApp = () => Capacitor.isNativePlatform()

export async function tapFeedback(kind: 'light' | 'success' = 'light') {
  if (!isNativeApp()) return
  const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics')
  if (kind === 'success') await Haptics.notification({ type: NotificationType.Success })
  else await Haptics.impact({ style: ImpactStyle.Light })
}

// Uses the native share sheet in the app, the Web Share API where the browser
// has one, and reports false otherwise so the caller can fall back to copying.
export async function shareText(data: { title: string; text: string; url?: string }) {
  if (isNativeApp()) {
    const { Share } = await import('@capacitor/share')
    await Share.share({ ...data, dialogTitle: data.title })
    return true
  }
  if (typeof navigator !== 'undefined' && navigator.share) {
    await navigator.share(data).catch(() => {})
    return true
  }
  return false
}
