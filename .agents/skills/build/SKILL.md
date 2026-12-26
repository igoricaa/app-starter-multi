---
name: build
description: The build loop. Group tickets into pieces, run builders in worktrees, commit and run /review on merge-base..HEAD, open PRs, walk the changed screens, and merge. Use when Igor types /build with Linear tickets, a milestone, or a described change.
disable-model-invocation: true
---

# Build

**One piece:** you are its builder. Build it yourself in its own worktree, with section 2's brief as your checklist (its bans on commits, pushes, dev servers and Linear are for delegated builders), and go on from section 3; "the builder" there is you. **Several pieces:** you coordinate, each piece gets its own builder, and you write code only for tiny tweaks.

**Read [docs/agents/build.md](../../../docs/agents/build.md) first:** this repo's worktree setup, docs, walk, merge steps, High-Stakes list and invariants, called "the facts file" below. `AGENTS.md` owns routing, verification, merge and close-out. Linear: [issue-tracker.md](../../../docs/agents/issue-tracker.md).

A thread that `/factory` launched has one piece and its worktree already: skip section 1, and report to the lead instead of Igor.

## 0. Reconcile

After a crash, resume the transcript; a fresh session checks worktrees, the tickets' Linear states and comments, open PRs, live child tasks and the last deployment. Take each piece up at its first unfinished step, unless it is parked for Igor. **Re-read ticket comments before each later piece.**

## 1. Group

- Branch from fresh `origin/main`.
- Group tickets into **pieces**, one builder's coherent work each. Prefer one piece per PR; never a huge PR.
- High-Stakes work and **every data change** (backfill, migration, narrowing, delete, new meaning for a field; not an optional field) get their own PR. Schema changes go in the first piece.
- A new UI system gets its foundation (the design doc) before screens.
- Show Igor the grouping briefly and start; wait only if ambiguous.

## 2. Build

- One worktree per piece, `<feat|fix|chore>/<slug>` from `origin/main`, made and set up as the facts file says.
- Several pieces: one builder each (`AGENTS.md` → Routing), a native subagent if it can pin model and effort, else `delegate_task`.
- Parallel builders share no files or resources. Dependents branch from a committed, reviewed prerequisite instead of `origin/main`; if that is in another PR, theirs opens once it has merged and `main` is merged in.

**Builder brief** (acceptance criteria inline):

```
Build <piece> in the worktree at <path> (work only there). Do not commit, push, run dev servers or call Linear.
Base: <sha>. Stop if `git rev-parse HEAD` there differs. Write only: <owned files or folders>.
What: <behaviour, acceptance criteria, proof; spec excerpt if needed>
Design: <Paper frame, or "follow existing screens and <the design doc>">   (UI only)
Rules: AGENTS.md, docs/agents/build.md and the internal doc for this area; copy the reference slice's shape.
Prove it: seam tests and AGENTS.md → Verifying → Smallest proof. A missed boundary (e.g. authorization, tier gating) gets a test in its owning file; say so.
Report: files changed, commands and results, Hit every surface entries that applied and any left out with the reason, each new helper or test fake and why no existing one fit, changes you left out as outside the task, anything unresolved.
```

## 3. Commit and review

1. Commit in the worktree with the Linear key (`feat(area): … (KEY-12)`).
2. A multi-piece PR merges its pieces' branches, runs typecheck and seam tests, and commits integration fixes.
3. `git push -u origin HEAD`, open a draft PR with its surfaces filled in from the builder's report, `link_pull_request`, run `/review` (a multi-piece PR on the combined diff).
4. Fixes go back to the builder with the review skill's Fix small rule; commit each round as a new commit for the re-look.

## 4. Walk

- **UI PRs** get one walk per PR, where and how the facts file says, never on production data.
  - **Static layout or copy:** screenshots at `1440×900`, `390×844` and any width the ticket names, in every language, theme and tier the change reaches.
  - **Interactive or stateful UI** (server writes, auth, billing, forms, modals, filters, navigation): also the `e2e mcp` walker (`AGENTS.md` → Routing), targets opened one at a time. Drive every changed action to its settled result, a reload and its reverse state. The walker never reads `.env.e2e`. If the `e2e` tools don't load, it stops and says so.
- **Motion or timing** changes also get a short video.
- **Screenshots and videos:** never committed. Walk data is synthetic, so they go in a secret gist (`gh gist create`, clone it, push PNGs with `-c credential.helper='!gh auth git-credential'`); the PR body links the raw URLs.
- The PR stays a draft through the walk, except where the facts file says the walk needs it ready.

## 5. Merge (this deploys production)

- You merge, except where `AGENTS.md` → Pull requests keeps the PR for Igor or his word. For user-visible changes, the PR body has the screenshots and what to check.
- Destructive data changes: backup first, state the undo. Narrowing takes three PRs: widen, migrate, and narrow once the migration has finished on production.
- From the main checkout, never inside a worktree, the facts file's merge steps:
  1. merge. On red CI: draft again, fix, re-look, run it again;
  2. remove piece worktrees and branches; `git pull --ff-only`;
  3. confirm shipped, then move the issue per `AGENTS.md`. Never report shipped off the old build's `200`: check the merge SHA's own deployment.

## 6. Stop

One consolidated update: shipped, pending, waiting on Igor, follow-up issues. If context gets heavy, finish the piece, record state in Linear, and launch a fresh `/build` thread for the rest.

## Small work

Tiny tweak: straight to `main` after lint, typecheck and the affected test; show Igor. Hard bug: `AGENTS.md` → Routing, plus a regression test in the owning file when an invariant or subtle boundary broke.

---

This file is the same in every repo. What is only true here goes in `docs/agents/build.md`; a change for all repos goes in app-kit's `kit/`.
