// Vercel reads vercel.json only on a push, and a mistake there shows only after the merge: previews come
// back, or production stops deploying because the ignoreCommand is over Vercel's 256 characters.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

const root = join(import.meta.dirname, "..");
const files = execFileSync("git", ["ls-files", "*vercel.json"], { cwd: root, encoding: "utf8" });
const problems = files
  .split("\n")
  .filter(Boolean)
  .flatMap((file) => {
    const { ignoreCommand = "", git } = JSON.parse(readFileSync(join(root, file), "utf8"));
    const script = /^bash (\S+)/.exec(ignoreCommand)?.[1];
    return [
      ignoreCommand.length > 256 && "its ignoreCommand is over 256 characters",
      !(script && existsSync(join(root, dirname(file), script))) &&
        "its ignoreCommand doesn't run a script that exists",
      !isDeepStrictEqual(git?.deploymentEnabled, { "**": false, main: true }) &&
        "it doesn't build only main",
    ].flatMap((problem) => (problem ? [`${file}: ${problem}.`] : []));
  });
if (!files) problems.push("No vercel.json found.");
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
