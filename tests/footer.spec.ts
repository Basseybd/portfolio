import { expect, test } from "@playwright/test";

for (const path of ["/work", "/life", "/photos"]) {
  test(`the footer is the last thing on ${path}, once`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByText(/© \d{4} Bassey Duke/)).toHaveCount(1);
    const gap = await page.evaluate(() => {
      const f = document.querySelector("footer")!.getBoundingClientRect();
      return Math.abs(document.documentElement.scrollHeight - (f.bottom + window.scrollY));
    });
    expect(gap).toBeLessThanOrEqual(1);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "LinkedIn" })).toBeVisible();
    // The big name fills its column and never runs past it.
    const fits = await page.locator(".footer-name > p").evaluate((p) => {
      const r = document.createRange();
      r.selectNodeContents(p);
      return r.getBoundingClientRect().width / p.parentElement!.clientWidth;
    });
    expect(fits).toBeGreaterThan(0.95);
    expect(fits).toBeLessThanOrEqual(1);
  });
}

test("footer page links cross over, and the current page goes back to its top", async ({ page }) => {
  await page.goto("/life", { waitUntil: "networkidle" });
  const nav = page.getByRole("navigation", { name: "Footer" });
  await nav.getByRole("link", { name: "Life" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 10_000 }).toBeLessThan(5);
  await nav.getByRole("link", { name: "Work" }).click();
  await expect(page).toHaveURL(/\/work$/);
});
