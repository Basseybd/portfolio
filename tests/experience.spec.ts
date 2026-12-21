import { expect, test } from "@playwright/test";

test("Experience opens on the current job and runs back in time", async ({ page }) => {
  await page.goto("/work", { waitUntil: "networkidle" });
  const items = page.locator("#experience li");
  await expect(items.first()).toContainText("Capital One");
  await expect(items.first()).toContainText("Now");
  await expect(items.first()).toContainText("Current role.");
  const years = (await items.locator("p:first-of-type").allInnerTexts())
    .map((t) => t.trim())
    .filter((t) => /^\d{4}$/.test(t))
    .map(Number);
  expect(years.length).toBeGreaterThan(3);
  expect(years).toEqual([...years].sort((a, b) => b - a));
});
