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
- **Google and Apple sign-in:** run in the system browser sheet. See below.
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
- **Not from the command line yet:** the App Store Connect API key has no access
  to cloud-managed distribution certificates, so `xcodebuild -exportArchive`
  fails. Archive from the CLI if you like, then distribute from Xcode's
  Organizer (signed in with the Apple ID).
- **App record:** "Shakespeare Passport", Apple ID 6851229322, SKU
  `shakespeareplaylist`. The TestFlight group "Internal" gets every build.
- **iPhone only** (`TARGETED_DEVICE_FAMILY = 1`), so no iPad screenshots or iPad
  review. Bump `CURRENT_PROJECT_VERSION` for every upload.

## Before App Review

Apple rejects a plain website in a wrapper (guideline 4.2), and there are rules
for apps with accounts. Still to do:

- [x] **Sign in with Apple (4.8):** live on the website and in the app, through
      the browser sheet.
- [x] **In-app account deletion (5.1.1(v)):** Account → Delete account, then
      type DELETE. `POST /api/account/delete` removes the passports (stamps
      cascade) and the `neon_auth` user (sessions and linked sign-ins cascade)
      in one transaction.
- [x] **Privacy policy URL:** `/privacy`; support URL `/support`.
- [x] **Demo account for review:** appreview@shakespeareplaylist.com, five
      stamps. The password is in App Store Connect's App Review notes only.
- [x] **Screenshots and listing:** five 6.9" screenshots, description,
      keywords, Entertainment / Lifestyle, 4+, privacy label published.
- [ ] **More native value:** share a stamp or play through `shareText()`, and
      possibly widgets or reminders.

## Social sign-in in the app (Apple, Google)

Neon's hosted auth runs every social sign-in as a redirect and ignores native
ID tokens (tested 2026-12-23: an `idToken` sign-in comes back as a redirect URL).
Google also refuses OAuth inside an embedded web view. So both providers run in
the system browser sheet, using Reawarding's bridge pattern
(`src/lib/native-oauth.ts`):

1. The app's web view calls `/api/auth/sign-in/social`. This sets Neon's
   session-challenge cookie on shakespeareplaylist.com and returns the
   provider URL.
2. `@capacitor/browser` opens that URL in the sheet.
3. Neon sends the sheet to `/auth/app-return?neon_auth_session_verifier=…`,
   which bounces to `com.shakespeareplaylist.app://…`. That URL scheme is
   registered in Info.plist.
4. `NativeOAuthBridge` closes the sheet and loads the verifier in the web view,
   where the challenge cookie is waiting, and Neon issues the session.

On the website, both providers use the normal redirect.

## Sign in with Apple setup

Guideline 4.8 requires it in the app because the app offers Google. Apple's
web flow needs a **Services ID** as the provider's client ID.

1. **Identifiers:** Sign in with Apple is on for `com.shakespeareplaylist.app`.
2. **Keys:** the Sign in with Apple key, Key ID `KXJ7CS5K22`. Done.
3. **Identifiers → + → Services IDs:** created `com.shakespeareplaylist.web` and
   turn on Sign in with Apple. Under Configure, pick
   `com.shakespeareplaylist.app` as the primary App ID, then add:
   - Domain: `ep-square-truth-avrxe9s3.neonauth.c-11.us-east-1.aws.neon.tech`
   - Return URL:
     `https://ep-square-truth-avrxe9s3.neonauth.c-11.us-east-1.aws.neon.tech/neondb/auth/callback/apple`
4. **Neon:** point the provider at the Services ID:

   ```sh
   neon neon-auth oauth-provider update --project-id green-snow-20904498 \
     --provider-id apple --oauth-client-id com.shakespeareplaylist.web \
     --oauth-client-secret-file AuthKey_KXJ7CS5K22.p8 \
     --apple-team-id WNJ76895SD --apple-key-id KXJ7CS5K22
   ```

All done 2026-12-23. The button shows on the website and in the app.

## Google sign-in setup

Google Cloud project `shakespeare-passport` (robleto.com org): External, in
production, basic scopes only (no verification review needed). One web OAuth
client whose redirect URI is the Neon Auth callback,
`<NEON_AUTH_BASE_URL>/callback/google`. Neon holds the client ID and secret
(`neon neon-auth oauth-provider list`). The consent screen says "continue to
neon.tech" until the brand is verified, which needs shakespeareplaylist.com
verified in Google Search Console.
