import { test } from "@e2e-dev/web";

// The browser walk opens every e2e mcp session with this test (open_session's `test`).
test("open the app", async ({ app }) => {
  await app.open("/");
});
