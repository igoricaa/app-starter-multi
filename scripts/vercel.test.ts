// What Vercel runs, run for real: the skip script on a Git history, and both apps' build commands.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

const root = join(import.meta.dirname, "..");
const PATH = process.env.PATH!;
const repo = mkdtempSync(join(tmpdir(), "vercel-skip-"));
after(() => rmSync(repo, { recursive: true, force: true }));

const git = (...args: string[]) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], {
    cwd: repo,
    encoding: "utf8",
  }).trim();
function commit(...files: string[]) {
  for (const file of files) {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    writeFileSync(join(repo, file), String(Math.random()));
  }
  git("add", ".");
  git("commit", "-qm", "change");
  return git("rev-parse", "HEAD");
}
// From the app's folder, as Vercel runs it. `other` is the app this one isn't built from.
const skips = (app: string, other: string, previous: string, env = "production") =>
  spawnSync("bash", [join(root, "scripts/vercel-skip.sh"), other], {
    cwd: join(repo, app),
    env: { PATH, VERCEL_ENV: env, VERCEL_GIT_PREVIOUS_SHA: previous },
  }).status === 0;
const api = (previous: string, env?: string) => skips("apps/api", "apps/web", previous, env);
const web = (previous: string, env?: string) => skips("apps/web", "apps/api", previous, env);

void test("a production build is skipped only when nothing its app is built from changed", () => {
  git("init", "-q");
  const first = commit("apps/api/a.ts", "apps/web/a.ts", "packages/contracts/a.ts");
  assert.deepEqual([api(first), web(first)], [false, false], "a redeploy of the same commit");

  const docs = commit(
    "docs/a.txt",
    "README.md",
    "apps/web/notes.md",
    ".github/a.yml",
    "apps/api/a.test.ts",
  );
  assert.deepEqual([api(first), web(first)], [true, true], "docs and tests only");
  assert.equal(api(first, "preview"), false, "not production");

  const webOnly = commit("apps/web/a.ts");
  assert.deepEqual([api(docs), web(docs)], [true, false], "a change in the web app");
  assert.deepEqual(
    [api(first), web(first)],
    [true, false],
    "since the last deployment, not commit",
  );

  commit("packages/contracts/a.ts");
  assert.deepEqual([api(webOnly), web(webOnly)], [false, false], "a change in a shared package");

  assert.deepEqual([api(""), web("")], [false, false], "no deployment before");
  assert.deepEqual([api("0".repeat(40)), web("0".repeat(40))], [false, false], "history missing");
});

void test("both apps refuse every build but production from main, before they touch a database", () => {
  const build = (app: string, env: Record<string, string>) => {
    const { status, stderr } = spawnSync("bash", ["scripts/vercel-build.sh"], {
      cwd: join(root, "apps", app),
      // Reaching the migration would fail on this address, with another message.
      env: { PATH, DATABASE_URL_UNPOOLED: "postgresql://postgres@localhost:1/none", ...env },
      encoding: "utf8",
    });
    assert.equal(status, 1);
    return stderr;
  };
  for (const app of ["api", "web"]) {
    const refused: Record<string, string>[] = [
      {},
      { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feat/x" },
      { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "main" },
      { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "feat/x" },
      { VERCEL_ENV: "production" },
    ];
    for (const env of refused) {
      assert.match(build(app, env), /^Refusing to build: only production builds, from main/);
    }
  }
  assert.match(
    build("api", { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main", TEST_OTP_CODE: "1" }),
    /^Refusing to build: TEST_OTP_CODE is set/,
  );
});
