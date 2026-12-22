import { expect, test } from "@playwright/test";

test("/shop lands on the closet, with a link to each shop", async ({ page }) => {
  await page.goto("/shop");
  await expect(page).toHaveURL(/\/life#closet$/);
  const closet = page.locator("#closet");
  await expect(closet.getByRole("heading", { name: "Shop my closet" })).toBeInViewport();
  for (const [name, href] of [
    ["Depop", "https://www.depop.com/basseysarchive/"],
    ["Vinted", "https://www.vinted.com/member/3225414441"],
    ["Poshmark", "https://poshmark.com/closet/basseybd"],
  ]) {
    await expect(closet.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test("the bio on /life links down to the closet", async ({ page }) => {
  await page.goto("/life", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Shop my clothes" }).click();
  await expect(page.getByRole("heading", { name: "Shop my closet" })).toBeInViewport({ timeout: 15_000 });
});

test("the pinned bio never slides over the closet", async ({ page }) => {
  await page.goto("/shop", { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  const bio = await page.getByRole("link", { name: "Shop my clothes" }).boundingBox();
  const closet = await page.locator("#closet").boundingBox();
  expect(bio!.y + bio!.height).toBeLessThanOrEqual(closet!.y);
});
