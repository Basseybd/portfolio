import { expect, test } from "@playwright/test";

test("Experience ends on the current job sideways, and opens on it as a list", async ({ page, isMobile }) => {
  await page.goto("/work", { waitUntil: "networkidle" });
  const section = page.locator("#experience");
  const items = section.locator("li");
  await expect(section).toHaveAttribute("data-pinned", isMobile ? "false" : "true");
  const now = isMobile ? items.first() : items.last();
  const oldest = isMobile ? items.last() : items.first();
  await expect(now).toContainText("Now");
  await expect(now).toContainText("Capital One");
  await expect(oldest).toContainText("2017");
  await expect(now).toContainText("Current role.");
  const years = (await items.locator("p:first-of-type").allInnerTexts())
    .map((t) => t.trim())
    .filter((t) => /^\d{4}$/.test(t))
    .map(Number);
  expect(years.length).toBeGreaterThan(3);
  expect(years).toEqual([...years].sort((x, y) => (isMobile ? y - x : x - y)));
  if (isMobile) return;
  // Scrolled to the end, the current job is lit and fully on screen.
  await section.evaluate((s) => window.scrollTo({ top: s.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: "instant" }));
  await expect(now).toHaveAttribute("data-on", "true");
  await expect(now).toBeInViewport({ ratio: 0.95 });
});

test("Experience is newest first for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/work", { waitUntil: "networkidle" });
  await expect(page.locator("#experience li").first()).toContainText("Now");
});
