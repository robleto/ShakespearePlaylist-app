import type { CapacitorConfig } from '@capacitor/cli'

// The iPhone app is a shell around the live site, so auth, the AI intake and
// stamp sync work exactly as on the web, and every web deploy updates the
// app's pages. CAP_SERVER_URL points a dev build at a preview deploy or a
// local server instead. native-shell/offline.html keeps its own copy of the
// production URL; keep the two in step.
const config: CapacitorConfig = {
  appId: 'com.shakespeareplaylist.app',
  appName: 'Shakespeare',
  webDir: 'native-shell',
  // The WebView canvas while the remote page loads: the site's wood-dark
  // backdrop, so there is no white flash after the splash screen.
  backgroundColor: '#0e0d0c',
  server: {
    url: process.env.CAP_SERVER_URL ?? 'https://shakespeareplaylist.com',
    cleartext: process.env.CAP_SERVER_URL?.startsWith('http://') ?? false,
    errorPath: 'offline.html',
  },
  ios: {
    contentInset: 'never',
    appendUserAgent: 'ShakespeareApp',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#1d2843',
      showSpinner: false,
    },
  },
}

export default config
