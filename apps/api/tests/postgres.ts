// Vitest global setup, trimmed from Hive. Without TEST_DATABASE_URL (CI sets one) it starts a
// throwaway PostgreSQL 18 cluster for this run and stops it at the end. Either way it migrates a
// template database once; each test layer gets its own copy.
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { Client } from "pg";
import { readDatabaseUrl } from "../scripts/database-host";

const template = "app_template";

function serverUrl(database: string) {
  const base = process.env.TEST_DATABASE_URL;
  if (!base) throw new Error("No TEST_DATABASE_URL: the Vitest global setup did not run.");
  const url = new URL(base);
  url.pathname = `/${database}`;
  return url.toString();
}

/** The migrated database itself, for scripts/local.ts. */
export const templateUrl = () => serverUrl(template);

async function admin(statement: string) {
  const client = new Client({ connectionString: serverUrl("postgres") });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

export const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });

// `cat` waits on the script's input, which closes when the run ends, also when it is killed. Only
// then does the script stop the server and remove its files. A run killed during startup closes the
// script's output too, and without the trap `echo` would end the script there.
const serverScript = `
trap "" PIPE
mkdir -m 700 "$DIR" || exit
"$BIN/initdb" -D "$DIR/data" -U postgres --auth=trust --encoding=UTF8 >/dev/null &&
  "$BIN/pg_ctl" -D "$DIR/data" -w start >/dev/null -o "-p $PORT -k $DIR -c listen_addresses=127.0.0.1 \
    -c fsync=off -c synchronous_commit=off -c full_page_writes=off -c file_copy_method=clone" &&
  echo started && cat
"$BIN/pg_ctl" -D "$DIR/data" -m immediate -w stop
rm -rf "$DIR"
`;

export default async function setup() {
  // Never a shared server: this drops a database on it.
  const given = process.env.TEST_DATABASE_URL;
  if (given && readDatabaseUrl("TEST_DATABASE_URL", given, { allowLocal: true })) {
    throw new Error("TEST_DATABASE_URL isn't on this machine.");
  }
  let stop = async () => {};
  if (!given) {
    const bin = process.env.PG_BIN ?? "/opt/homebrew/opt/postgresql@18/bin";
    const port = await freePort();
    const directory = join(tmpdir(), `app-test-postgres-${randomUUID().slice(0, 8)}`);
    // In its own process group, so what kills the run does not kill it too.
    const server = spawn("sh", ["-c", serverScript], {
      detached: true,
      stdio: ["pipe", "pipe", "ignore"],
      env: { PATH: process.env.PATH, LC_ALL: "C", BIN: bin, DIR: directory, PORT: String(port) },
    });
    const exited = once(server, "exit");
    const started = await Promise.race([
      once(server.stdout, "data").then(() => true),
      exited.then(() => false),
    ]);
    if (!started) {
      throw new Error(
        `Could not start PostgreSQL 18 from ${bin}: brew install postgresql@18, set PG_BIN, or set TEST_DATABASE_URL.`,
      );
    }
    stop = async () => {
      server.stdin.end();
      await exited;
    };
    process.env.TEST_DATABASE_URL = `postgresql://postgres@127.0.0.1:${port}/postgres`;
  }
  try {
    await admin(`drop database if exists ${template}`);
    await admin(`create database ${template}`);
    const migrate = fileURLToPath(new URL("../scripts/migrate.ts", import.meta.url));
    execFileSync("bun", ["--no-env-file", migrate], {
      stdio: "inherit",
      env: { PATH: process.env.PATH, DATABASE_URL_UNPOOLED: serverUrl(template) },
    });
  } catch (error) {
    await stop();
    throw error;
  }
  return stop;
}

// A fresh copy of the migrated template, dropped when its scope closes.
export const testDatabase = Effect.acquireRelease(
  Effect.promise(async () => {
    const name = `test_${randomUUID().replaceAll("-", "")}`;
    // With `file_copy_method=clone` above, the copy shares the template's blocks on disk.
    await admin(`create database ${name} template ${template} strategy file_copy`);
    return name;
  }),
  (name) => Effect.promise(() => admin(`drop database ${name} with (force)`)),
).pipe(Effect.map(serverUrl));
