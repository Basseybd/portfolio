import { expect, test, type Page } from "@playwright/test";

// Shared plans, read from a local stand-in for the Scuff server (tests/scuff-stub.mjs).
const STUB = "http://127.0.0.1:3201";
const WORKOUT = "2d4f6h8j0k";
const ROUTINE = "3e5g7j9k1m";
const MISSING = "4n6p8r0t2v";
const ODD = "5q7s9w1x3y";
const DOWN = "6z8b0d2f4h";
const HTML = "7a9c1e3g5j";

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const asked = async () => (await (await fetch(`${STUB}/__log`)).json()) as string[];

test.describe("shared plans", () => {
  test("a workout shows its name, who made it and its sets", async ({ page }, info) => {
    const res = await page.goto(`/scuff/s/${WORKOUT}`, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pull day");
    await expect(page.getByText("by Sam")).toBeVisible();
    await expect(page.getByText("3 x 8-12", { exact: true })).toBeVisible();
    await expect(page.getByText("4 x 5", { exact: true })).toBeVisible();
    await expect(page.getByText("3 x 20-40 s", { exact: true })).toBeVisible();
    await expect(page.getByText("Shoulders down")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open in Scuff", exact: true })).toHaveAttribute("href", `chalk://import/${WORKOUT}`);
    await expect(page.getByRole("link", { name: "Open in the web app" })).toHaveAttribute(
      "href",
      `https://chalk-beige.vercel.app/import/${WORKOUT}`,
    );
    await expect(page.getByText("Open in Scuff needs the app on this iPhone.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Report this page" })).toHaveAttribute(
      "href",
      new RegExp(`^mailto:.+\\?subject=.*${WORKOUT}`),
    );
    await expect(page).toHaveTitle("Pull day on Scuff");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex, nofollow/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    expect(await noOverflow(page)).toBe(true);
    await page.screenshot({ path: `test-results/shots/share-workout-${info.project.name}.png`, fullPage: true });
  });

  test("a routine shows its days, blocks and a rest day", async ({ page }, info) => {
    await page.goto(`/scuff/s/${ROUTINE}`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Four day split");
    await expect(page.getByText(/^by /)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "Day one" })).toBeVisible();
    await expect(page.getByText("3 x 5-8", { exact: true })).toBeVisible();
    await expect(page.getByText("Pull-up ladder")).toBeVisible();
    await expect(page.getByText("Nothing in this day.")).toBeVisible();
    // The app keeps muscles and equipment as keys. They read as words here.
    await expect(page.getByText("_")).toHaveCount(0);
    await expect(page.getByText("Upper back").or(page.getByText("Legs")).first()).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await page.screenshot({ path: `test-results/shots/share-routine-${info.project.name}.png`, fullPage: true });
  });

  test("a code in capitals with look-alike letters still opens, and is asked for in lower case", async ({ page }) => {
    const res = await page.goto("/scuff/s/2D4F6H8JOK", { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pull day");
    expect(await asked()).toContain(WORKOUT);
  });

  test("an unknown or ended link is a calm 404 and not indexed", async ({ page }, info) => {
    const res = await page.goto(`/scuff/s/${MISSING}`, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This link is not available");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
    await page.screenshot({ path: `test-results/shots/share-missing-${info.project.name}.png` });
  });

  test("a code that cannot be one is a 404 with no request", async ({ page }) => {
    const bads = ["short", "uuuuuuuuuu", "2d4f6h8j0k0", "%3Cscript%3E"];
    for (const bad of bads) {
      const res = await page.goto(`/scuff/s/${bad}`);
      expect(res?.status()).toBe(404);
    }
    const log = await asked();
    for (const bad of bads) expect(log).not.toContain(bad);
    expect(log.every((c) => /^[0-9a-hjkmnp-tv-z]{10}$/.test(c))).toBe(true);
  });

  test("a payload that is not the shape of a plan is not available", async ({ page }) => {
    const res = await page.goto(`/scuff/s/${ODD}`, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This link is not available");
  });

  test("a single exercise is not a page here", async ({ page }) => {
    const res = await page.goto("/scuff/s/8m2n4p6q8r");
    expect(res?.status()).toBe(404);
  });

  test("a server that fails gets its own message and a way to try again", async ({ page }, info) => {
    const res = await page.goto(`/scuff/s/${DOWN}`, { waitUntil: "networkidle" });
    expect(res?.status()).not.toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Can’t reach Scuff right now");
    await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute("href", `/scuff/s/${DOWN}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await page.screenshot({ path: `test-results/shots/share-down-${info.project.name}.png` });
  });

  test("text that looks like HTML shows as text", async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/scuff/s/${HTML}`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("<b>Bold</b> <script>alert(1)</script>");
    await expect(page.getByText('<img src=x onerror="window.__pwned=1">')).toBeVisible();
    await expect(page.getByText("by <i>me</i>")).toBeVisible();
    // The cue is text, not a link, and nothing from the payload became an element.
    await expect(page.locator("main a[href='https://example.com']")).toHaveCount(0);
    await expect(page.locator("main img, main b, main i, main script")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
    expect(errors).toEqual([]);
    expect(await noOverflow(page)).toBe(true);
  });

  test("the page is never cached", async ({ page }) => {
    const res = await page.goto(`/scuff/s/${WORKOUT}`);
    expect(res?.headers()["cache-control"]).toContain("no-store");
  });
});

test("the Scuff privacy page says what leaves the phone", async ({ page }, info) => {
  await page.goto("/scuff/privacy", { waitUntil: "networkidle" });
  await expect(page.getByText("Last updated January 2, 2027")).toBeVisible();
  await expect(page.getByText("up to 7 earlier backups in your account")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "If you add friends" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "If you share a link" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "If you send something to the Scuff bank" })).toBeVisible();
  await expect(page.getByText("nothing is sent anywhere")).toHaveCount(0);
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({ path: `test-results/shots/privacy-${info.project.name}.png`, fullPage: true });
});

for (const [path, title, says] of [
  ["/scuff/terms", "Terms", "It is not medical advice"],
  ["/scuff/support", "Help", "every email is read"],
] as const) {
  test(`the Scuff ${title} page reads well and has an address to write to`, async ({ page }, info) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(says)).toBeVisible();
    await expect(page.locator("main a[href^='mailto:'], section a[href^='mailto:']").first()).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await page.screenshot({ path: `test-results/shots/${title.toLowerCase()}-${info.project.name}.png`, fullPage: true });
  });
}
