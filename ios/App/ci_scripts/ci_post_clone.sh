#!/bin/zsh
set -e

# Xcode Cloud clones the repo but never installs packages, and the Capacitor
# iOS packages (CapApp-SPM/Package.swift) are local SPM packages pointing at
# node_modules/@capacitor/*. Install them, then sync so the bundled shell
# (native-shell/, copied into the gitignored ios/App/App/public) is present.
# Same approach as Reawarding's script, with pnpm in place of npm.

REPO="${CI_PRIMARY_REPOSITORY_PATH:-$CI_WORKSPACE}"
if [ -z "$REPO" ] || [ ! -f "$REPO/package.json" ]; then
  echo "ci_post_clone: no package.json found (REPO=${REPO:-<empty>})."
  ls -la "${REPO:-/}" || true
  exit 1
fi
cd "$REPO"

# Xcode Cloud images ship Homebrew but not Node; on Apple Silicon runners
# Homebrew lives at /opt/homebrew, which may not be on PATH.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "ci_post_clone: installing Node via Homebrew..."
  brew install node
  rehash 2>/dev/null || true
fi
echo "ci_post_clone: node $(node --version)"

# pnpm comes from corepack, at the version the lockfile was written with.
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm exec cap sync ios
