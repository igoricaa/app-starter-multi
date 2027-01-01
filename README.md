# app-starter-multi

app-kit's starter for custom apps whose backend serves more than one client: an Effect `HttpApi` on Vercel over Neon Postgres with Drizzle, Better Auth with email codes (cookies for the web, bearer tokens for mobile), and a TanStack Start web app with shadcn/ui on Base UI.

New apps are created from this template by `/app-setup`, the user-level skill in [igoricaa/app-kit](https://github.com/igoricaa/app-kit). It also wires the app's services.

## Inside

- `packages/contracts`: the API's contract, which every client imports.
- `apps/api`: the backend, its own Vercel project. The account endpoints are the reference slice, with tests on real PostgreSQL, over HTTP too.
- `apps/web`: the web app, another Vercel project. It reaches the API through its own `/api/*` proxy.
- Sign-in with email codes, a seeded test account, and one Playwright test of the flow through the web app.
- CI: `verify` on every PR and on `main`; `e2e` on every PR, on a local copy of both apps (`bun run e2e`). Drafts run neither. It needs no secrets; the repository variable `CI_RUNNER` picks another runner than GitHub's own.
- `bun run walk:local`: the same local copy, kept running, to look at a change in a browser.
- Production: only `main` builds on Vercel, with no previews, and a merge that changes nothing an app is built from skips that app (`scripts/vercel-skip.sh`).
- The kit's agent files: `AGENTS.md`, the skills in `.agents/skills/` and `docs/agents/`.

## Links

- [`AGENTS.md`](AGENTS.md): how to work here. Read it first.
- [`docs/internals/api.md`](docs/internals/api.md): the contracts, the proxy, auth and pairing.
- [`docs/internals/effect-services.md`](docs/internals/effect-services.md): Effect, database and auth rules.
