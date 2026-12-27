import { defineConfig, devices } from "@playwright/test";

// Browser checks against the production build, at desktop and phone sizes, and the main
// paths again in WebKit.
// Run with `npm run build && npm run test:e2e`.

const gl = ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"];

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3200",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", testIgnore: "safari.spec.ts", use: { browserName: "chromium", launchOptions: { args: gl }, viewport: { width: 1440, height: 900 } } },
    {
      name: "phone",
      testIgnore: "safari.spec.ts",
      use: {
        browserName: "chromium",
        launchOptions: { args: gl },
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
    // Safari's engine, at iPhone size. It isn't a real iPhone: Low Power Mode, the notch and
    // in-app browsers still need a phone in hand.
    { name: "safari", testMatch: "safari.spec.ts", use: { ...devices["iPhone 15"] } },
  ],
  webServer: [
    {
      // A tiny stand-in for the Scuff server, so shared-plan tests never touch the real one.
      command: "node tests/scuff-stub.mjs",
      url: "http://127.0.0.1:3201/health",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: "npx next start -p 3200",
      url: "http://localhost:3200",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { SCUFF_API_URL: "http://127.0.0.1:3201" },
    },
  ],
});
