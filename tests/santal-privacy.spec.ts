import { expect, test } from "@playwright/test";

test("the Santal privacy policy loads, names the app and fits the screen", async ({ page }) => {
  await page.goto("/santal/privacy");
  await expect(page).toHaveTitle(/Santal privacy policy/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  await expect(page.getByText("Santal: Rank your scents")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Deleting your data" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "While Santal is in beta" })).toBeVisible();
  await expect(page.getByText("There are no accounts yet")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
