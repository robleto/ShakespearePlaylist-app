# Building the iPhone app

The iPhone app is a native shell (Capacitor 8, Swift Package Manager) around the
live site at https://shakespeareplaylist.com, so every web deploy updates the
app's pages. You only rebuild in Xcode when the shell itself changes: the icon,
splash screen, plugins or `capacitor.config.ts`.

- Bundle ID: `com.shakespeareplaylist.app`, team `WNJ76895SD`
- Display name: Shakespeare
- iPhone: portrait only. iPad: all orientations.

## Build and run

```sh
corepack pnpm install
corepack pnpm exec cap sync ios
corepack pnpm exec cap open ios
```

In Xcode, pick a simulator or your iPhone and press Run. Signing is automatic
with the team above.

To run the app against a local or preview server instead of the live site:

```sh
CAP_SERVER_URL=http://localhost:3002 corepack pnpm exec cap copy ios
```

Run `cap sync ios` with no variable afterwards to point it back at production.
Never archive a build while it points elsewhere.

## Native touches

`src/lib/native.ts` holds the native-only behaviour. On the web its functions
do nothing.

- **Haptics:** a success buzz when a new stamp is saved, and a light tap on an edit.
- **Share sheet:** `shareText()` is ready but nothing calls it yet.
- **Google sign-in:** hidden in the app, because Google refuses OAuth inside
  embedded web views. Email sign-in works in the app.
- **Safe areas:** the page runs edge to edge (`contentInset: 'never'`). The top
  nav pads for the status bar with `env(safe-area-inset-top)` and the dock pads
  for the home indicator.
- **Offline at launch:** `native-shell/offline.html` shows instead. Keep its
  `APP_URL` in step with `server.url`.

## Icon and splash

`assets/icon-only.png` (1024, opaque) and `assets/splash.png` (2732) are the
passport seal in gold on navy #1d2843. They're rendered from
`public/brand/shakespeare/icon.svg`. Copy them into
`ios/App/App/Assets.xcassets`: the icon to `AppIcon.appiconset/AppIcon-512@2x.png`
and the splash over the three `Splash.imageset` files.
`@capacitor/assets` doesn't work here because pnpm blocks its native image
library from building.

## TestFlight

- **Xcode:** pick Any iOS Device, then Product → Archive, then Distribute App →
  App Store Connect.
- **Xcode Cloud:** `ios/App/ci_scripts/ci_post_clone.sh` installs Node and pnpm
  packages and runs `cap sync`, as in Reawarding.

## Before App Review

Apple rejects a plain website in a wrapper (guideline 4.2), and there are rules
for apps with accounts. Still to do:

- [ ] **Sign in with Apple (4.8):** required because the site offers Google
      sign-in.
- [ ] **In-app account deletion (5.1.1(v)):** the site has none yet.
- [ ] **Privacy policy URL**
- [ ] **Demo account for review**, with sample stamps
- [ ] **Screenshots and listing**
- [ ] **More native value:** share a stamp or play through `shareText()`, and
      possibly widgets or reminders.
