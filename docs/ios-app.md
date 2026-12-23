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

- [ ] **Sign in with Apple (4.8):** code is in, and it switches on once the
      setup below is done.
- [x] **In-app account deletion (5.1.1(v)):** Account → Delete account, then
      type DELETE. `POST /api/account/delete` removes the passports (stamps
      cascade) and the `neon_auth` user (sessions and linked sign-ins cascade)
      in one transaction.
- [ ] **Privacy policy URL**
- [ ] **Demo account for review**, with sample stamps
- [ ] **Screenshots and listing**
- [ ] **More native value:** share a stamp or play through `shareText()`, and
      possibly widgets or reminders.

## Sign in with Apple

The app only, not the website: guideline 4.8 applies to the app, and the website
keeps Google and email.

The native sheet returns an identity token whose audience is the bundle ID.
Neon Auth's Apple provider uses its client ID as the audience it checks, so
the provider is set up with the **bundle ID**, not a Services ID. The app then
calls `authClient.signIn.social({ provider: 'apple', idToken })`, and Neon
issues the session directly, with no web redirect. Code:
`src/components/account/AppleSignInButton.tsx`.
`ios/App/App/App.entitlements` turns the capability on.

To switch it on:

1. **Apple Developer → Identifiers → `com.shakespeareplaylist.app`:** turn on
   Sign in with Apple.
2. **Keys:** create a key with Sign in with Apple, using that App ID as its
   primary App ID. Download the `.p8` and note its Key ID.
3. **Neon:**

   ```sh
   neon neon-auth oauth-provider add --project-id green-snow-20904498 \
     --provider-id apple --oauth-client-id com.shakespeareplaylist.app \
     --oauth-client-secret-file AuthKey_XXXXXXXXXX.p8 \
     --apple-team-id WNJ76895SD --apple-key-id XXXXXXXXXX
   ```

4. **Netlify:** set `NEXT_PUBLIC_APPLE_SIGN_IN=1` and redeploy. The button
   appears in the app only, and only when the build has the plugin.

The first real sign-in proves the setup. If Neon rejects the token, the
fallback is the web flow with a Services ID.
