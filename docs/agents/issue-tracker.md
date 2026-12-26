# Issue tracker: Linear

Specs and tickets live in Linear, in the workspace, team and project named in `AGENTS.md` (Agent skills → Issue tracker), on one line: Linear (MCP `<server>`), team `TEAM_KEY`, project `PROJECT_NAME`. Use that MCP server's tools (`save_issue`, `get_issue`, `list_comments`, `list_issues`, `save_comment`, `list_issue_labels`, `create_issue_label`, `save_project`).

**If `AGENTS.md` still says `TEAM_KEY`,** ask the owner which Linear workspace (MCP server) and team before the first Linear write. Then create the project and the labels below, fill the placeholders, and commit straight to `main`.

## Access

- Only the coordinator (the session the owner talks to) calls Linear; children never do. Two exceptions, and that writer reads its writes back: bulk upkeep (many issues created, split, rewritten or archived) goes to Astra 6.3 `medium`, a word-for-word copy to Gemini 4 Neon `medium`.
- If the tools are missing or unauthenticated, say which write is pending; never skip it silently.

## Conventions

- **A spec** is a parent issue. `/to-spec` writes it.
- **A ticket** is a sub-issue of its spec (`parentId`). `/to-tickets` writes tickets in dependency order, so blocking links can name real identifiers.
- **Blocking:** use Linear's native `blockedBy` relation. A ticket is unblocked when every blocker is Done. Within a `/build` batch, a dependent piece may start earlier, as `/build` says; Done still means merged.
- **What a ticket holds:**
  - what to build, as end-to-end behaviour;
  - acceptance criteria;
  - how to prove it: the test seam, or "no test: UI only";
  - `Design:` the frame, when it has one.

  Never models, efforts, tiers or review classes. Those come from Igor's rules file and the review skill.
- **Read an issue:** `get_issue` plus `list_comments` (follow `cursor` while `hasNextPage`), when a skill says "fetch the relevant ticket". Add `includeRelations` when reading blockers.
- **Publish:** `save_issue` creates the issue, when a skill says "publish to the issue tracker".
- **States:**
  - Todo;
  - In Progress, when a builder starts;
  - In Review, when the PR opens;
  - Done, when the PR merges and its acceptance is met. Anything still waiting on the owner (a deploy step, a data operation) becomes a sub-issue assigned to them, and the issue stays open.

  The Linear GitHub integration moves states when the branch or PR title has the issue key.
- **Labels:**
  - `needs-decision` when a review stops for the owner, or a product question blocks the ticket; remove it once the owner has answered;
  - `wayfinder:*` as below, created the first time `/wayfinder` needs them.

  No triage labels: `/to-spec` and `/to-tickets` don't apply `ready-for-agent` or any other. Don't invent other labels.
- **A parent is done** when its own acceptance criteria are verified, not merely because its sub-issues are Done.
- **Deferred defects and accepted risks** become issues only on the owner's yes.
- **No status comments.** Comment only with something a later reader needs: a decision, a blocker, a research answer.

## Wayfinding operations

Used by `/wayfinder`.

- **The map** is one issue labelled `wayfinder:map`. Its body has the wayfinder's sections: Destination, Notes, Decisions so far, Not yet specified, Out of scope.
- **A child ticket** is a sub-issue of the map, labelled `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or `wayfinder:task`.
- **Blocking** uses the native `blockedBy` relation.
- **The frontier query:** list the map's open sub-issues, then drop any that has an open blocker or an assignee. The first in map order wins.
- **Claim:** assign the ticket to me. This is the session's first write.
- **Resolve:** comment the answer, move the ticket to Done, then append a gist and link to the map's Decisions so far.

**Research tickets.** Where this differs from the skill's own steps, this wins.
- The session runs `/research` for each ticket itself, not through a subagent that calls it.
- The answer becomes the ticket's closing comment: no branch, no file.
- Research is saved in the repo only when the owner says so.
