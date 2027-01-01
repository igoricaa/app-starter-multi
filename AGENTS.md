# App Starter (multi-client)

The app-kit starter for custom apps whose backend serves more than one client: an Effect `HttpApi` on Vercel over Neon Postgres with Drizzle, Better Auth with email codes, and a TanStack Start web app; mobile apps and other clients use the same API. Shape replaces this paragraph with what the app is, who uses it, and what makes it special.

## A note from Igor

I like simple systems and software that feels obvious. Don't preserve complexity because it already exists, and don't add machinery because it looks impressive. Understand the real constraint, then build the smallest thing that makes the correct behaviour unsurprising.

Measure twice, cut once, and YAGNI. Fight scope creep.

Treat this file as good defaults, not hard rules. If a rule fights the task in front of you, say so and ask before breaking it.

## The ways to hurt yourself

1. **Touching production.**
   - Never run a migration or a script against production's database, `vercel --prod`, or `vercel env pull` for production.
   - Production changes only by merging to `main`; Vercel's builds migrate and deploy it (`apps/api/scripts/vercel-build.sh`, `apps/web/scripts/vercel-build.sh`).
   - Never read, print or copy a production URL or key.
2. **Printing secrets.** Never echo, log or commit one. Generate a secret and pipe it straight in: `openssl rand -base64 32 | vercel env add <NAME> production --cwd apps/api`, from the main checkout (setup linked both app folders).
3. **Breaking clients you don't deploy.** Users keep the old web app open after a deploy, and mobile apps stay on old versions for months. So a contract in `packages/contracts` changes only additively: new endpoints, new optional fields. Removals and renames need a new endpoint, and the old one stays until no client calls it. A new literal, union member or tag in a response breaks old mobile clients' decode; add a field or a new endpoint instead.
4. **Narrowing data in one step.** It takes three PRs: widen the schema, backfill, then narrow, and only after the backfill has completed. Igor takes a backup first.
5. **Editing an applied migration.** Change `apps/api/src/schema.ts`, run `bun run --cwd apps/api db:generate`, and commit the new folder in `apps/api/drizzle/`.
6. **Migrating dev from a worktree.** Worktrees share the Neon `dev` branch through `apps/api/.env.local`. Builders test with `bun run --filter @app/api test`, which starts its own PostgreSQL; only Igor runs `bun run --cwd apps/api db:migrate` against dev, for his local dev server.

## Hit every surface

The most common defect is a change that works on the path you tested and is missing everywhere else. Before calling work done, walk this list and say which entries applied:

- **Clients:** the web app and the mobile app, and any other client of the API. A change to an endpoint reaches every one of them.
- **Contracts:** `packages/contracts` describes what the API accepts and returns. Change it first, additively, and let the type errors show every caller.
- **Entry points:** every route, nav item and link that reaches the feature.
- **Roles and tenants:** who may see or do it, and what everyone else sees.
- **Reverse states:** a way in needs a way out and a way to see it.
- **Loading, empty and error states,** at 1440 and 390.
- **Email:** any message the change sends or should send.
- **Seed data:** a new kind of record needs seed rows, so the local copy shows it.
- **Docs:** whether the change makes existing guidance wrong.

## Dev servers

- `bun run setup` installs dependencies and checks out Effect's source in `.repos/effect`. New worktrees run it from `t3.json`, and get both `.env.local` files and `.repos` linked from the main checkout.
- `bun run dev` runs the API on port 3001 (`nitro dev`) and the web app on 3000 (Vite), against the Neon `dev` branch in `apps/api/.env.local`. A busy port fails instead of moving.
- Only Igor runs `bun run dev`. Agents run `bun run walk:local`: both apps, built, on free ports, with a throwaway PostgreSQL, the seeded accounts and new secrets. No value from an `.env.local` or the shell reaches it, so it can't touch a shared database. Ctrl-C, or SIGINT to its PID, stops all of it.
- Stop what you started, by the PIDs you captured: the API's and the web's servers, not only `bun run dev`, which leaves them running when it is killed. Never kill by name or pattern.

## Test data

- `bun run --cwd apps/api seed` creates the seeded accounts (see `apps/api/src/auth.ts`). It refuses wherever `TEST_OTP_CODE` is unset, which includes production.
- Sign in as a seeded account with the code in `TEST_OTP_CODE`. It works only where that is set, never in production, and only for seeded addresses. `walk:local` and `bun run e2e` make a new code for each run and send no mail.

## Verifying

- **Smallest proof:** format the files you touched with `bunx oxfmt <files>`; run the tests that cover the change, plus type-aware lint and typecheck. CI runs the full suite.
- **Tests need PostgreSQL 18** (`brew install postgresql@18`). They start a throwaway cluster, and each test layer gets a fresh copy of the migrated database.
- **Backend changes** ship with focused tests at the service boundary: who may call it, whose data it touches, and the error codes. Copy `apps/api/src/AccountService.test.ts`. A new endpoint or auth path also gets a case in `apps/api/src/http.test.ts`.
- **Test meaningful behaviour.** No static-render tests, no tests that mirror the implementation, no snapshots.
- **End-to-end:** one Playwright test (sign-in, through the web app). `bun run e2e` starts its own local copy of both apps for it; CI does the same. Add one only for a flow whose breaking would really hurt.
- **Browsers:** the browser walk runs on `bun run walk:local` through `e2e mcp` (see `/build` and `.agents/skills/e2e`); otherwise only when Igor asks. It writes the ignored `.env.e2e` that the sessions read. Each session opens with `tests/open.e2e.ts`; the walk types the code as the `sign-in-code` secret. Sign-ins as the seeded account must not overlap, so sessions sign in one at a time.
- **A migration that moves existing data** gets a test with rows in the old shape: the other tests migrate an empty database, and nothing else tries it before production. Production migrates before it builds, so the code that is live must work with the result.

## Pull requests

- Conventional commit titles in plain language, with the Linear key: `feat(account): edit display name (APP-12)`.
- The body follows [docs/agents/build.md](docs/agents/build.md).
- **Every PR runs `/review`** ([review skill](.agents/skills/review/SKILL.md)). Every later commit except a clean merge of `main` gets a re-look.
- **You merge your own PRs.** Do not ask. Once every reviewer has answered, nothing is open on the latest commit, the walk passed (UI) and CI is green, merge as [docs/agents/build.md](docs/agents/build.md) says. Merging deploys production.
- **Igor's word first**, for that exact PR, when it:
  - moves, rewrites or deletes stored data (he takes the backup);
  - changes what people pay, or how billing or sign-in works, or spends money;
  - changes who can see or do something, unless the ticket he approved states that rule and a test proves it;
  - shows users something new for the first time (not code that ships switched off, not a design he picked);
  - sends people outside something it does not send today;
  - weakens a safety gate, a rule in this file or the only test of a rule;
  - can't be undone within an hour, or he asked to see it first.
- For those, ask once per batch, naming each PR, with your pick. Take other work meanwhile.

## Documentation

Most changes need no doc change. Agents can read the code.
- **`docs/internals/`** is for constraints that span files and traps that are hard to see in the source. Before adding a paragraph, ask what a maintainer would get wrong without it.
- **Rewrite or delete** text that a change makes untrue. Never append a second account.
- **`GLOSSARY.md`** holds terms only.
- **`docs/adr/`** is for decisions that are hard to reverse, surprising, and a real trade-off.
- **`docs/decisions.md`** holds product rules in force, one line each, added only on Igor's yes.

## Plans and work artifacts

- Never commit plans, research notes, reports, handovers or scratch files.
- Specs and tickets live in Linear (`docs/agents/issue-tracker.md`). A merged PR is the implementation record.
- Research is saved only when Igor says so.

## How it works

Read `docs/internals/api.md` for the contracts, the proxy, auth and pairing.

- **Three packages:** `packages/contracts` (the `HttpApi` definition, its models and errors), `apps/api` (the backend, its own Vercel project) and `apps/web` (the UI, another Vercel project). Only the API touches the database.
- **Data:** web routes load data on the server with `ensureQueryData`, calling the API through the typed client in `apps/web/src/lib/api.ts`. An endpoint handler makes one Effect service call; services query Postgres with Drizzle.
- **Auth:** Better Auth runs inside the API at `/auth/*`, with its own connection pool.
  - The browser reaches it through the web app's `/api/*` proxy, so its session cookie is first-party; mobile clients call the API directly with a bearer token.
  - The web's root route reads the session on the server, so signed-in pages render with data; `_authed` redirects signed-out visitors on the server.
- **Database:** Neon, through Vercel's Neon integration on the API project. The API uses the pooled `DATABASE_URL`; migrations need the direct `DATABASE_URL_UNPOOLED`.
- **Deploys:** only `main` builds on Vercel (`git.deploymentEnabled`); pull requests get no preview. A merge that changes nothing an app is built from skips that app (`scripts/vercel-skip.sh`); a redeploy of the same commit always builds. `bun run check:vercel` checks both settings.
  - Both builds refuse everything but production from `main`. The API's (`apps/api/scripts/vercel-build.sh`) also refuses `TEST_OTP_CODE`, then migrates under an advisory lock, so concurrent deploys apply migrations one at a time, and only over a plain direct Neon URL (`apps/api/scripts/database-host.ts`); then it builds.
  - Production uses Neon's `main` branch. `dev` is the project's default branch, so a database branch made by hand holds no production data.

## Where code lives

- `packages/contracts/src/`: the API's contract, imported by every client. `effect` is its only dependency.
- `apps/api/src/`: the backend.
  - Read `.repos/effect/LLMS.md` and `docs/internals/effect-services.md` before writing Effect code.
  - `http.ts` implements the contract and mounts Better Auth; `server.ts` (Nitro's entry) turns it into the one web handler.
  - `schema.ts` is the database schema; `drizzle/` holds the generated migrations.
- **The reference slice:** `packages/contracts/src/api.ts` (the account group), `apps/api/src/AccountService.ts` and its test, its handlers in `apps/api/src/http.ts`, and `apps/web/src/routes/_authed/account.tsx`. Copy its shape for new features.
- `apps/api/scripts/`: the Vercel build and its guard, migrations and seed. `apps/api/tests/`: the test database and layers.
- `apps/web/src/routes/`: pages (file routes); `_authed/` needs a session; `api/$.ts` is the proxy.
- `apps/web/src/components/ui/`: shadcn components (Base UI). They own their look.
- `apps/web/src/lib/`: the API client, the auth client and the browser side of errors. `apps/web/src/server/upstream.ts` finds the paired API and builds the proxy's requests to it.
- `scripts/setup.ts`; `scripts/local.ts` is the local copy behind `walk:local` and `e2e`; `tests/e2e/` holds the one Playwright test.

## Taste

- **Every endpoint** is declared in the contract with its success and error schemas; its handler makes one service call. Logic lives in services.
- **Errors a client may see** are `Schema.TaggedError`s in `packages/contracts/src/errors.ts`, declared on the endpoint. Anything else is a defect: logged, answered with a bare 500.
- **Identity** comes from `CurrentUser`, never from input.
- **Ownership and tenancy** go in the query itself: one `update … where id and owner … returning` statement, never a read then a write. Another user's record answers `NotFound`.
- **External services:** an Effect service, provided in `apps/api/src/http.ts`.
- **Validation** uses Effect Schema. No Zod unless a dependency forces it.
- **UI components own their look.** Pick a `variant` or `size`; never restyle one with `className`. Layout goes on a wrapping element. `@shadcn/lint` enforces it. See `docs/internals/web-ui.md` once the UI foundation writes it.
- Inferred types over annotations. `any` is the enemy.
- **Comments** describe how a thing is used, mostly on functions. Never narrate lines. A lint or type suppression carries its reason.

<!-- app-kit:start (kit-owned; refresh replaces this block) -->

## Agents, sessions and routing

The same in every repo. Igor works only in T3 Code. This section wins over any skill.

### Sessions

Once work has Igor's go, start every next step that needs nothing from him yourself. If the Skill tool refuses a typed-only skill the work needs, read its `SKILL.md` and follow it.

- **Shape** (one session): `/grill-with-docs` (ADR only if hard to reverse, surprising and a real trade-off) → one screen Igor approves (approach, spec outline, risks, test seams, `Design:` Paper first or code) → `/to-spec` → spec challenge (blockers only, smallest fix) → `/to-tickets`, with `/design` before it when Paper comes first. The approved screen answers those skills' own questions; ask only what it leaves open. Commit the glossary, decisions and ADRs straight to `main`, then launch `/build` in a fresh thread. Igor can stop at any step.
- **Build:** `/build`, a fresh thread per batch. A small, clear feature (one piece, no new data model, not High-Stakes) skips Shape: `/build <what>` writes one ticket (acceptance criteria, test seam) and builds it.
- **Tiny tweaks** (copy, spacing, a label; nothing High-Stakes): straight to `main`, no PR, no review.

### Routing

- **Models, effort, accounts and reviewers:** Igor's rules file, "Who does what", loaded in every session. One addition: Sonnet 5.6 `medium` builds screens and views that aren't High-Stakes.
- **Review tiers** (High-Stakes or Standard) and procedure: [review skill](.agents/skills/review/SKILL.md). High-Stakes work gets its own PR.
- **Limits:** at most 10 Opus agents (6 at `high`) and 20 Codex agents at once. Never fan out per item. If T3 is unreachable, stop and say so; never swap a model silently.
- **Read-only:** reviews, challenges and batched checks, whichever model runs them. Sol 6.2 writes code only when Igor asks. Gemini 4 Neon writes only the report file a `/research` brief names, and word-for-word copies in the tracker.
- **T3 tasks:** each retry gets a new `clientRequestId`. Only `status: completed` + `workState: result_available` is a result. To replace a task, `task_cancel` it and wait for it to stop. Omit `runtimeMode` on `delegate_task`; `approval-required` is not read-only, it waits for Igor's click per command.
- **Web reads:** a refusal can look like a 404. Then use hosted Firecrawl, also for clicks and logins.
- **Blockers:** don't stall. A choice that can be undone: make it and log it in the ticket or PR. Shared databases, migrations, merges that need his word, manual deploys, spend and irreversible steps stay Igor's.
- **Bugs:** reproduce first, with `diagnosing-bugs`.

<!-- app-kit:end -->

## Agent skills

### Issue tracker

Linear (MCP `<server>`), team `TEAM_KEY`, project `PROJECT_NAME`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
