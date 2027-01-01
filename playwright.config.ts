import { defineConfig, devices } from "@playwright/test";

// `bun run e2e` starts the app and sets BASE_URL.
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: process.env.BASE_URL,
    trace: "retain-on-failure",
  },
  // The CI machines come with Chrome, so CI downloads no browser.
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.CI ? "chrome" : undefined },
    },
  ],
});
