import { expect, test } from "@playwright/test";

test("the Slather privacy policy loads, names the app and fits the screen", async ({ page }) => {
  await page.goto("/slather/privacy");
  await expect(page).toHaveTitle(/Slather privacy policy/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  await expect(page.getByText("Slather: Rank your skincare")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Deleting your data" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Anonymous usage counts" })).toBeVisible();
  await expect(page.getByText("Share anonymous usage counts")).toBeVisible();
  // One answer to what happens to a report about someone who deletes their account.
  await expect(page.getByText("Reports about you are deleted")).toHaveCount(0);
  await expect(page.getByText("Reports about you stay with the team too")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
