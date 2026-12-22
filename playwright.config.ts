import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 35000,
  expect: { timeout: 12000 },
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    serviceWorkers: "allow",
  },
  webServer: {
    command: "node tests/server.mjs",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
  },
  projects: [
    {
      name: "iPhone",
      use: { ...devices["iPhone 13"], defaultBrowserType: "webkit" },
    },
    {
      name: "iPhone Pro Max",
      use: { ...devices["iPhone 13 Pro Max"], defaultBrowserType: "webkit" },
    },
    {
      name: "Android Chrome",
      use: {
        ...devices["Pixel 7"],
        defaultBrowserType: "chromium",
        channel: "chromium",
      },
    },
    {
      name: "Desktop Chrome",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chromium",
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
});
