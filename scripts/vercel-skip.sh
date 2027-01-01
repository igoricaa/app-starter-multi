#!/usr/bin/env bash
# Vercel's ignoreCommand, which may be at most 256 characters itself. Exit 0 skips a production build:
# nothing changed since the last one but files that no app is built from, or the folders named here,
# which this app isn't built from. Anything unsure builds, and so does the commit that is already
# deployed: a redeploy takes up a changed Vercel setting.
set -u

[ "${VERCEL_ENV:-}" = production ] && [ -n "${VERCEL_GIT_PREVIOUS_SHA:-}" ] || exit 1
previous=$(git rev-parse -q --verify "$VERCEL_GIT_PREVIOUS_SHA^{commit}") || exit 1
[ "$previous" != "$(git rev-parse HEAD)" ] || exit 1

paths=(":/" ":/!*.md" ":/!*.test.ts")
for folder in docs tests .agents .claude .github "$@"; do paths+=(":/!$folder"); done
git diff --quiet "$previous" HEAD -- "${paths[@]}"
