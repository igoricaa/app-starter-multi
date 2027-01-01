// Run first by scripts/vercel-build.sh, before anything touches a database. Only production builds on
// Vercel: pull requests get no preview. A new Vercel project's first Git deployment goes to production
// whatever its branch, so production builds only from main.
function refuse(reason: string): never {
  console.error(`Refusing to build: ${reason}`);
  process.exit(1);
}

const { VERCEL_ENV, VERCEL_GIT_COMMIT_REF, TEST_OTP_CODE } = process.env;
if (VERCEL_ENV !== "production" || VERCEL_GIT_COMMIT_REF !== "main") {
  refuse(
    `only production builds, from main, not '${VERCEL_ENV ?? ""}' from '${VERCEL_GIT_COMMIT_REF ?? ""}'.`,
  );
}
if (TEST_OTP_CODE) refuse("TEST_OTP_CODE is set in production.");
export {};
