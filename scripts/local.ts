// The API and the web app, built, on free ports, with a throwaway PostgreSQL and the seeded accounts.
// `bun run walk:local` runs until Ctrl-C and writes the ignored .env.e2e for the browser walk;
// `bun run e2e` runs the Playwright test on it and stops.
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { once } from "node:events";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import startPostgres, { freePort, templateUrl } from "../apps/api/tests/postgres";

const root = join(import.meta.dirname, "..");
const folder = join(tmpdir(), `app-local-${randomUUID().slice(0, 8)}`);
const copy = join(folder, "app");
const serve = process.argv.includes("--serve");
// Children start from these alone, so a real key in a shell never reaches them. What they leave in TMPDIR
// goes with the folder.
const base: Record<string, string> = { TMPDIR: folder };
for (const name of ["PATH", "HOME", "CI"]) {
  const value = process.env[name];
  if (value) base[name] = value;
}

const children: ChildProcess[] = [];
let stopping = false;
// Always the program itself, never `bun run` or `bunx`: a stop would end those and leave the program.
function start(cwd: string, env: Record<string, string>, command: string, ...args: string[]) {
  if (stopping) throw new Error("Stopped.");
  const child = spawn(command, args, { cwd, env, stdio: "inherit" });
  // A program that can't start has no pid, and never exits.
  child.on("error", () => {});
  if (!child.pid) throw new Error(`Could not start ${command} in ${cwd}.`);
  children.push(child);
  return child;
}
async function run(...args: Parameters<typeof start>) {
  const child = start(...args);
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error(`${child.spawnargs.join(" ")} failed in ${args[0]}.`);
}
async function answers(url: string) {
  for (let tries = 0; tries < 240; tries++) {
    if (
      await fetch(url).then(
        (response) => response.ok,
        () => false,
      )
    )
      return;
    await sleep(250);
  }
  throw new Error(`${url} didn't answer in a minute.`);
}

// This folder as it is now, without what Git ignores and without .env files: Vite, TanStack Start and
// Nitro each read those from the folder they build, whatever their environment says.
function copyApps() {
  const list = ["ls-files", "-z", "--cached", "--others", "--exclude-standard"];
  const files = execFileSync("git", list, { cwd: root, encoding: "utf8" }).split("\0");
  for (const file of files) {
    // Git lists another worktree inside this folder as `name/`.
    if (!file || file.endsWith("/") || basename(file).startsWith(".env")) continue;
    if (!existsSync(join(root, file))) continue;
    mkdirSync(dirname(join(copy, file)), { recursive: true }); // Bun on Linux doesn't, for a link
    cpSync(join(root, file), join(copy, file));
    if (basename(file) === "package.json") linkPackages(join(dirname(file), "node_modules"));
  }
}
// The packages only: Nitro keeps its unfinished build in node_modules/.nitro, and two copies must not share that.
function linkPackages(modules: string) {
  if (!existsSync(join(root, modules))) return;
  mkdirSync(join(copy, modules));
  for (const name of readdirSync(join(root, modules))) {
    if (name.startsWith(".") && ![".bin", ".bun"].includes(name)) continue;
    symlinkSync(join(root, modules, name), join(copy, modules, name));
  }
}

let postgres: ReturnType<typeof startPostgres> | undefined;
async function stop(code: number): Promise<never> {
  if (!stopping) {
    stopping = true;
    const running = children.filter((child) => child.exitCode === null && !child.signalCode);
    const exits = running.map((child) => once(child, "exit"));
    // Hard: asked to stop, a server closes its port and then waits for its database connections.
    for (const child of running) child.kill("SIGKILL");
    await Promise.all(exits);
    // Stopped while it starts, it is there only once that is done.
    await (
      await postgres?.catch(() => undefined)
    )?.();
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
    if (serve) rmSync(join(root, ".env.e2e"), { force: true });
    process.exit(code);
  }
  return new Promise(() => {});
}
// SIGHUP: its terminal was closed.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
  process.on(signal, () => void stop(serve ? 0 : 1));

try {
  copyApps();
  const [apiPort, webPort] = [await freePort(), await freePort()];
  const apiUrl = `http://localhost:${apiPort}`;
  const webUrl = `http://localhost:${webPort}`;
  const code = String(randomInt(100_000, 1_000_000));

  postgres = startPostgres();
  await postgres;
  const api = {
    ...base,
    HOST: "localhost",
    PORT: String(apiPort),
    DATABASE_URL: templateUrl(),
    API_URL: apiUrl,
    SITE_URL: webUrl,
    BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
    API_PROXY_SECRET: randomBytes(32).toString("hex"),
    TEST_OTP_CODE: code,
  };
  const web = {
    ...base,
    HOST: "localhost",
    PORT: String(webPort),
    API_URL: apiUrl,
    API_PROXY_SECRET: api.API_PROXY_SECRET,
  };
  await Promise.all([
    run(join(root, "apps/api"), api, "bun", "--no-env-file", "scripts/seed.ts"),
    run(join(copy, "apps/api"), base, "node_modules/.bin/nitro", "build"),
    run(join(copy, "apps/web"), base, "node_modules/.bin/vite", "build"),
  ]);

  for (const [cwd, env] of [
    ["apps/api", api],
    ["apps/web", web],
  ] as const) {
    start(join(copy, cwd), env, "node", ".output/server/index.mjs").once("exit", () => {
      if (stopping) return;
      console.error(`${cwd} stopped.`);
      void stop(1);
    });
  }
  // Through the proxy, so both answer.
  await answers(`${webUrl}/api/health`);

  if (serve) {
    const lines = [`APP_URL=${webUrl}`, `TEST_OTP_CODE=${code}`, "E2E_TELEMETRY_DISABLED=1", ""];
    rmSync(join(root, ".env.e2e"), { force: true }); // only a new file gets the mode
    writeFileSync(join(root, ".env.e2e"), lines.join("\n"), { mode: 0o600 });
    console.log(
      `Ready: ${webUrl} (API ${apiUrl}). The sign-in code is in .env.e2e. Ctrl-C stops it all.`,
    );
  } else {
    await run(
      root,
      { ...base, BASE_URL: webUrl, TEST_OTP_CODE: code },
      "node_modules/.bin/playwright",
      "test",
    );
    await stop(0);
  }
} catch (error) {
  if (!stopping) console.error(error);
  await stop(1);
}
