# This app's facts for /build and /review

The two skills are the same in every repo. What is only true here is in this file.

## Build

- **Worktree:** `git worktree add ../<app>-wt/<slug> -b <feat|fix|chore>/<slug> origin/main`, then the setup command from `t3.json` in it.
- **Design doc:** `docs/internals/web-ui.md`. The UI foundation (`/design`) writes it, before any screen.
- **PR body** has no template: the problem and the fix; before/after screenshots when the look changed; the door line ("Two-way door: a flag flip reverts it", or "One-way door: drops column X"); the Linear links; `Surfaces:`; who built it; the Review line.

## Walk

- **Where:** on the PR's preview, which has its own seeded backend. Start once that preview's `e2e` check has finished, and push nothing while the walk runs: sign-ins as the one seeded account must not overlap.
- **Before it:** in the main checkout, `bash scripts/e2e-env.sh <preview URL>` writes the ignored `.env.e2e` without printing it.
- **Walker:** runs in the main checkout, one session at a time: `open_session { target, test: "tests/open.e2e.ts" }` gets past Vercel protection. It signs in by typing the `sign-in-code` secret by name, takes no screenshot until it is signed in (screenshots mask only password fields), uses the app's own theme switch, restores data it changed, and closes every session.
- **What it checks:** `docs/design.md` → The review pass, on the changed screens. For the UI foundation, navigation, shared components, new interaction patterns, auth, money and permissions: every state, both themes, long content and focus.
- `.env.e2e` in the main checkout is shared, so one walk at a time. If it is there and under two hours old, another walk is running: do other work first. Delete it when your walk ends.
- Codex loads the `e2e` tools only in a folder it trusts (`/app-setup` does that).

## Merge

From the main checkout, one PR at a time:

1. The PR's head must be the commit the Review line names, or that plus clean merges of `main`. Then `gh pr update-branch <n>`, `git pull --ff-only` in the worktree, and `gh pr ready <n>`.
2. `gh pr checks <n> --watch`, then `gh pr checks <n> --json name,bucket --jq '.[] | select(.name == "verify" or .name == "e2e") | .bucket'` must print `pass` twice, and the Vercel build must be green. `skipping` is the draft's old result; `e2e` appears seconds after the Vercel build. A real failure: `gh pr ready <n> --undo`.
3. If `main` moved, start again at 1. Otherwise, at once: `gh pr merge <n> --squash --delete-branch --match-head-commit <that head> --subject "<PR title> (#<n>)" --body "Co-Authored-By: <builder model attribution>"`.
4. Confirm shipped: the merge SHA's deployment is Ready (or skipped, because only docs changed), and `/sign-in` and `/api/auth/ok` return 200.

CI that never started because of GitHub billing: run what the required checks run on that exact commit, put the results in the PR, and merge if all pass. Any other red CI blocks.

## High-Stakes, besides the review skill's list

- a contract in `packages/contracts` that changes other than by adding: old mobile apps stay in use for months.

Only Igor dismisses a Critical or High finding on a High-Stakes PR that names its concrete failing case, or the rule left without its only test (his rule, 23 December).

## Invariants

- Every endpoint checks who is asking, and the tenant through the record itself. Another user's record answers like a missing one.
- Server-only code is never reachable from a client. Every argument is validated. Returns are narrow.

## Users

Signed out, and every role the app has.
