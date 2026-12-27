import { expect, test } from "@playwright/test";

// The main paths in Safari's engine: the intro, a page change, the apps, the form and the
// photo viewer. The full set runs in Chromium.

test("the intro hands over to the doors, and Work opens", async ({ page }) => {
  await page.goto("/");
  const work = page.getByRole("navigation", { name: "Choose a side" }).getByRole("link", { name: /^Work/ });
  await expect(work).toBeVisible();
  await expect(page.locator("[data-preloader]")).toHaveCount(0);
  await work.tap();
  await expect(page).toHaveURL(/\/work$/);
  await expect(page.locator("html")).not.toHaveAttribute("data-world-transition");
  await expect(page.locator("#hero-name")).toBeVisible();
});

test("an app opens in the phone and closes", async ({ page }) => {
  await page.goto("/work", { waitUntil: "networkidle" });
  const phone = page.locator("#apps .app-phone");
  await page.getByRole("button", { name: "Open Scuff in the phone" }).tap();
  await expect(phone).toHaveAttribute("data-open", "scuff");
  await expect(page.getByRole("button", { name: "Replay the Scuff recording" })).toBeVisible();
  await page.getByRole("button", { name: "Close Scuff" }).tap();
  await expect(phone).toHaveAttribute("data-open", "");
});

test("Join the beta fills the form in, and it sends", async ({ page }) => {
  const sent: string[] = [];
  await page.route("https://formspree.io/**", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ ok: true, next: "/thanks" }),
    });
  });
  await page.goto("/work/slather");
  await page.getByRole("link", { name: "Join the beta" }).tap();
  const form = page.locator("#testflight");
  await expect(form.getByLabel("Slather")).toBeChecked();
  await expect(form.getByLabel("Scuff")).not.toBeChecked();
  await form.getByLabel("First name").fill("Test");
  await form.getByLabel("Last name").fill("Person");
  await form.getByLabel("Apple account email").fill("test@example.com");
  await form.getByRole("button", { name: "Ask for an invite" }).tap();
  await expect(form.getByRole("status")).toContainText("Got it.");
  expect(sent).toHaveLength(1);
});

test("a photo opens, moves on and closes", async ({ page }) => {
  await page.goto("/photos", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^View larger/ }).first().tap();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  const first = page.url();
  await viewer.getByRole("button", { name: /next/i }).tap();
  await expect.poll(() => page.url()).not.toBe(first);
  await viewer.getByRole("button", { name: /close/i }).tap();
  await expect(viewer).toBeHidden();
});

test("pages fit the screen sideways", async ({ page }) => {
  for (const path of ["/", "/work", "/work/santal", "/life", "/photos"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});
