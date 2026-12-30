import { expect, test } from "@playwright/test";

// Small bugs an outside review found on Dec 27, 2026: the phone menu, the intro, photo
// links and the print deck.

for (const [name, viewport] of [
  ["a short phone", { width: 375, height: 420 }],
  ["a phone on its side", { width: 740, height: 340 }],
] as const) {
  test(`every menu link can be reached on ${name}`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "the menu is phone only");
    await page.setViewportSize(viewport);
    await page.goto("/work", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Menu" }).tap();
    const menu = page.locator("#mobile-menu");
    const box = (await menu.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    // The menu scrolls, not the page behind it.
    await menu.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(menu.getByRole("link").last()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

test("the intro never plays for someone who landed on another page first", async ({ page }) => {
  await page.goto("/life", { waitUntil: "networkidle" });
  await expect(page.locator("html")).not.toHaveAttribute("data-intro");
  await page.locator("header, main").first().getByRole("link", { name: /Bassey/ }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("[data-preloader]")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Choose a side" }).getByRole("link", { name: /^Work/ })).toBeVisible();
  // Nor on a full load of the home page later in the session.
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-intro");
});

test("the intro still marks a session that starts at home, once", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-intro");
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-intro");
});

test("a photo link with the wrong category drops the category", async ({ page }) => {
  await page.goto("/photos?c=city&p=2026-el-yunque-window", { waitUntil: "networkidle" });
  await expect(page.locator("dialog")).toContainText("Tower window");
  await expect.poll(() => new URL(page.url()).searchParams.has("c")).toBe(false);
  expect(new URL(page.url()).searchParams.get("p")).toBe("2026-el-yunque-window");
});

test("a photo link with the right category keeps it", async ({ page }) => {
  await page.goto("/photos?c=travel&p=2026-el-yunque-window", { waitUntil: "networkidle" });
  await expect(page.locator("dialog")).toContainText("Tower window");
  expect(new URL(page.url()).searchParams.get("c")).toBe("travel");
});

test("scrolling over the print deck opens nothing, and a tap still does", async ({ browser, isMobile }) => {
  test.skip(isMobile, "the deck is for wide screens with reduced motion");
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/life", { waitUntil: "networkidle" });
  const deck = page.getByRole("group", { name: "Favorite photos" });
  await deck.scrollIntoViewIfNeeded();
  const box = (await deck.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = Math.min(box.y + box.height / 2, 600);
  const before = await page.evaluate(() => window.scrollY);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  // At a finger's pace, resting before it lifts. A swipe with no time in it is a flick, and
  // Chromium spends the next tap on stopping that.
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 20 }] });
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(250);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  await page.waitForTimeout(300);
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  await deck.scrollIntoViewIfNeeded();
  await deck.locator("figure[aria-hidden=false]").tap();
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  // With a mouse: a short drag opens nothing, a click opens it.
  const print = (await deck.locator("figure[aria-hidden=false]").boundingBox())!;
  const [mx, my] = [print.x + print.width / 2, print.y + 150];
  await page.mouse.move(mx, my);
  await page.mouse.down();
  await page.mouse.move(mx + 40, my, { steps: 20 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.mouse.click(mx, my);
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  await context.close();
});
