---
name: review
description: Pre-merge review for every PR, inside /build or standalone. Read-only reviewers on the committed merge-base..HEAD diff, a bar every finding must pass, small fixes, re-look rounds, and the PR review line.
---

# Review

Runs before a PR is marked ready. Which PRs: `AGENTS.md` → Pull requests. Who reviews: Igor's rules file, "Who does what". High-Stakes gets Opus and Astra; Standard gets one reviewer, from another family than the builder. **Read [docs/agents/build.md](../../../docs/agents/build.md) first,** "the facts file" below: this repo's own High-Stakes areas, invariants and users.

## High-Stakes

Consequence decides, never size or a "UI" label: a one-line permission change is High-Stakes. **High-Stakes** diffs touch:

- money, billing and webhooks;
- auth, sessions and tenancy;
- entitlements, tiers and paid-data exposure;
- database migrations, destructive data changes and deletion;
- concurrency, locks and multi-write atomicity;
- safety gates: CI workflows, merge and deploy scripts, lint and test configuration;
- a test that is the only proof of one of these;
- anything on the facts file's list.

Everything else is **Standard**. So are rule docs and skills, unless the diff removes or weakens a guard, or the facts file says otherwise.

## Steps

1. **Range.** After `git fetch origin`, review the committed range `<base>..<head>`, where `<base>` is `git merge-base origin/<pr-base> HEAD` (usually `main`). Start from a clean worktree: never review uncommitted edits. If a review leaves changes in it or in your own checkout, or moves `HEAD`, find out who wrote them before you commit.
2. **Dispatch** the reviewers, read-only and in parallel, each in a fresh session, with the same brief. Fill in the PR's Surfaces section first and paste it in:

```
Read-only review. Do not edit files, commit, push, call Linear or spawn subagents.
Target: <worktree path>, range <base>..<head>. Read it with `git diff <base> <head>` and `git show <head>:<path>`; the working tree may move. Open lockfiles and generated database snapshots only when a finding needs them.
It should do: <acceptance criteria, pasted>.
Surfaces claimed: <the PR's Surfaces section, or none>. Check it against the code; do not take it as proof.
Checks already run on <head>: <commands and results>. Don't repeat them; CI runs the full suite. To prove or rule out a finding, run the one test it needs.
Rules: AGENTS.md, docs/agents/build.md and the internal doc for this area.
Check: correctness and failure paths; callers the change breaks; the invariants in docs/agents/build.md; missed surfaces (trace the callers and copies the diff does not touch, and name what fails there); reverse states; over-engineering (AGENTS.md → Taste) and needless tests; a removed or weakened test that was the only proof of a High-Stakes rule.
A finding needs a concrete failing case that can happen in this app as it runs: real inputs, any user it can have (docs/agents/build.md lists them), the real deploy. In its place, an over-engineering finding names the code or test to delete or the helper to reuse, and a removed-test finding names the rule left without its only proof. Anything else is not a finding.
Don't flag: style that lint covers, untouched old code, speculation, attacks that need access which already allows the harm, a deploy window with no real trigger, behaviour of an outside service or library that neither its code, its docs nor our logs show, missing tests or guards the failing case does not need, and what docs/agents/build.md lists under Not findings.
Output: findings ranked Critical / High / Medium, each with file:line and its failing case (or the named code or rule), then CLEAN or FINDINGS. If you cannot read the target, answer BLOCKED.
```

3. **Triage.** Verify every finding against the code. Fix it only if it holds, passes the brief's bar and is in the PR's diff or its task (all its tickets and every surface they reach). Dismiss the rest with a one-line reason, whatever severity the reviewer gave. One exception, on a High-Stakes PR: a Critical or High finding that names its concrete failing case (or the rule left without proof) is fixed, taken to Igor, or dismissed once another reviewer in a fresh session (given the finding and the dismissal reason) agrees; where the facts file says so, only Igor dismisses it. A real bug outside both becomes a Linear follow-up, the way `docs/agents/issue-tracker.md` says. Ask Igor about anything that changes an ADR, an `AGENTS.md` non-negotiable, a line in `docs/decisions.md`, or a product or licence ruling.
4. **Fix small.** Choose the smallest fix that closes the finding everywhere it applies. Prefer removing unnecessary code over adding guards. Findings that share a cause get the cause removed. If all fixes together would add more than a third to the PR as first reviewed (generated files aside), and more than 100 lines, stop and give Igor the options.
5. **Re-look** each round of fixes: the same reviewers, in fresh sessions, get the same brief for `<old head>..<new head>`, with its Check line replaced by `Check only that each fix closes its finding everywhere in <base>..<new head>, breaks nothing and adds nothing its finding does not need (name the code or test to delete); raise nothing else.`, plus the findings that round fixed. After the second re-look, a small fix you would recommend gets made, with one last re-look. Anything else still open, or a real choice (product behaviour, money, access, data, licence), goes to Igor: park the issue as `docs/agents/issue-tracker.md` says and tell him what is open, what you recommend, and whether the approach itself is the problem.
   - A later commit that is not a review fix: the step 2 brief on `<old head>..<new head>`.
   - A later commit that turns the PR High-Stakes: the reviewer who has not seen it gets the step 2 brief on `<base>..<new head>`.
   - A merge of `main`: nothing when clean; with conflicts, review `git show --remerge-diff <merge>`.
6. **Record** one line in the PR body once every reviewer has answered (BLOCKED is not an answer; only `AGENTS.md` can let you go on without one) and nothing is open. The first `@<sha>` is the last commit the review covers:

```
- **Review:** <Standard|High-Stakes> @<short-head-sha>, <models> (<N> findings: <M> fixed, <K> dismissed, fixes added <L> lines)
```

---

This file is the same in every repo. What is only true here goes in `docs/agents/build.md`; a change for all repos goes in app-kit's `kit/`.
