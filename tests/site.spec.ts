import { expect, test, type Page } from "@playwright/test";

const routes = ["/", "/work", "/life", "/photos"];

const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

for (const route of routes) {
  test(`${route} loads with no errors and no sideways scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const res = await page.goto(route, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    expect(await noOverflow(page)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test.describe("photo links", () => {
  const dialogOpen = (page: Page) => page.evaluate(() => document.querySelector("dialog")?.open ?? false);

  test("?p= opens that photo, and closing clears it", async ({ page }) => {
    await page.goto("/photos?p=2026-el-yunque-window", { waitUntil: "networkidle" });
    await expect(page.locator("dialog")).toContainText("Tower window");
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page)).toBe(false);
    // The dialog's close event, which clears ?p=, fires a task after it shuts.
    await expect.poll(() => new URL(page.url()).searchParams.has("p")).toBe(false);
  });

  test("opening a photo writes ?p=", async ({ page }) => {
    await page.goto("/photos", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^View larger:/ }).first().click();
    await expect.poll(() => new URL(page.url()).searchParams.get("p")).toBeTruthy();
  });

  test("arrow keys keep ?p= in step", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard only");
    await page.goto("/photos?p=2026-el-yunque-window", { waitUntil: "networkidle" });
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => new URL(page.url()).searchParams.get("p")).not.toBe("2026-el-yunque-window");
  });

  test("a photo outside the filter still opens", async ({ page }) => {
    await page.goto("/photos?c=city&p=2026-rainforest-lunch", { waitUntil: "networkidle" });
    await expect(page.locator("dialog")).toContainText("Lunch in the rainforest");
  });

  test("an unknown ?p= is ignored", async ({ page }) => {
    await page.goto("/photos?p=%3Cscript%3E", { waitUntil: "networkidle" });
    expect(await dialogOpen(page)).toBe(false);
  });
});

test("/life links to OTL and the booking email", async ({ page }) => {
  await page.goto("/life", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "See what’s next" })).toHaveAttribute("href", "https://otl-kappa.vercel.app");
  await expect(page.getByRole("link", { name: "Book a shoot" })).toHaveAttribute("href", /^mailto:/);
});

test("/life favorites end on a way into the full set", async ({ page }, info) => {
  await page.goto("/life", { waitUntil: "networkidle" });
  // Phones scroll a plain feed; wide screens get the pinned stack.
  const phone = info.project.name === "phone";
  const box = page.locator(phone ? ".life-feed" : ".life-stack");
  await expect(page.locator(phone ? ".life-stack" : ".life-feed")).toBeHidden();
  await expect(box.getByText("That’s me")).toBeVisible();
  if (!phone) {
    // Scroll to the stack's last stop.
    await page.evaluate(() => {
      const s = document.querySelector(".life-stack > div") as HTMLElement;
      window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY + s.offsetHeight - window.innerHeight);
    });
  }
  await expect(box.getByRole("link", { name: /^See all \d+ photos$/ })).toHaveAttribute("href", "/photos");
});

test("/life stack never rests halfway between two photos", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "phones get the feed");
  await page.goto("/life", { waitUntil: "networkidle" });
  // Stop the scroll halfway between the first and second photo.
  await page.evaluate(() => {
    const s = document.querySelector(".life-stack > div") as HTMLElement;
    window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 64 + window.innerHeight * 0.4 * 0.5);
  });
  await page.waitForTimeout(1600);
  const shown = await page.locator(".life-stack button[aria-label^='View larger']").evaluateAll(
    (cards) => cards.filter((c) => getComputedStyle(c).visibility === "visible").length,
  );
  expect(shown).toBe(1);
});

test("/life dissolves the portrait into the first photo, then rests on it", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "phones get the feed");
  await page.goto("/life", { waitUntil: "networkidle" });
  const cards = page.locator(".life-stack button[aria-label^='View larger']");
  await page.mouse.move(1000, 450);
  await page.mouse.wheel(0, Math.round((page.viewportSize()?.height ?? 800) * 0.4));
  const canvas = page.locator(".life-stack canvas");
  await expect(canvas).toBeVisible();
  await expect(cards.nth(1)).toBeVisible({ timeout: 5000 });
  await expect(cards.nth(0)).toBeHidden();
  await expect(canvas).toBeHidden();
});

test("/life feed: the portrait comes apart as it leaves, and every photo ends up whole", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "wide screens get the stack");
  await page.goto("/life", { waitUntil: "networkidle" });
  const frames = page.locator(".life-feed [data-frame]");
  const top = await frames.first().evaluate((f) => f.getBoundingClientRect().top + window.scrollY);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top + 120);
  await expect(frames.first().locator("canvas")).toHaveCount(1);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top - 200);
  await expect(frames.first().locator("canvas")).toHaveCount(0);
  await expect(frames.first().locator("img")).toHaveCSS("opacity", "1");
  for (let i = 1; i < (await frames.count()); i++) {
    await frames.nth(i).scrollIntoViewIfNeeded();
    await expect(frames.nth(i).locator("img")).toHaveCSS("opacity", "1");
    await expect(frames.nth(i).locator("canvas")).toHaveCount(0);
  }
});

test("pages fit the screen sideways", async ({ page }) => {
  for (const path of ["/work", "/life", "/photos"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("the intro builds the B once per session, and a key skips it", async ({ page }) => {
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(skip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-preloader]")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Bassey Duke" })).toBeVisible();
  await expect(skip).toBeHidden();
});

test("a page change covers the screen and opens the page", async ({ page }) => {
  await page.goto("/work", { waitUntil: "networkidle" });
  await page.locator("footer").getByRole("link", { name: "Life", exact: true }).click();
  await expect(page).toHaveURL(/\/life$/);
  await expect(page.locator("html")).not.toHaveAttribute("data-world-transition");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("on a big monitor the portrait stays beside the name", async ({ page, isMobile }) => {
  test.skip(isMobile, "wide screens only");
  await page.setViewportSize({ width: 2560, height: 1108 });
  await page.goto("/work", { waitUntil: "networkidle" });
  const name = (await page.locator("#hero-name").boundingBox())!;
  const photo = (await page.locator("#top canvas").first().boundingBox())!;
  const middle = (name.x + photo.x + photo.width) / 2;
  expect(Math.abs(middle - 1280)).toBeLessThan(20);
});

test("photos live inside Life in the nav", async ({ page, isMobile }) => {
  await page.goto("/photos", { waitUntil: "networkidle" });
  if (isMobile) await page.locator("header button").first().click();
  const header = page.locator("header");
  await expect(header.getByRole("link", { name: "Life", exact: true })).toBeVisible();
  await expect(header.getByRole("link", { name: "Photos", exact: true })).toHaveCount(0);
  if (!isMobile) await expect(header.getByRole("link", { name: "Life", exact: true })).toHaveAttribute("aria-current", "true");
  await page.goto("/life");
  await expect(page.getByRole("link", { name: /See all .*photos/ }).first()).toBeVisible();
});

test("the cat by the contact form follows the form", async ({ page }) => {
  await page.route("**/formspree.io/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true,"next":"/"}' }),
  );
  await page.goto("/work", { waitUntil: "networkidle" });
  const form = page.locator("#contact form");
  const cat = page.locator("[data-cat]");
  await expect(cat).toHaveAttribute("data-cat", "idle");
  await form.getByLabel("Name").fill("Test");
  await expect(cat).toHaveAttribute("data-cat", "typing");
  await form.getByLabel("Email").fill("test@example.com");
  await form.getByLabel("Message").fill("Hello");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(cat).toHaveAttribute("data-cat", "done");
});

for (const route of ["/work", "/life", "/photos"]) {
  test(`${route} has the B beside his name, and it settles after a hover`, async ({ page, isMobile }) => {
    await page.goto(route, { waitUntil: "networkidle" });
    const home = page.locator("header").getByRole("link", { name: "Bassey Duke", exact: true });
    const mark = home.locator("svg[data-mark]");
    await expect(home).toHaveAttribute("href", "/");
    if (!isMobile) {
      await home.hover({ position: { x: 90, y: 20 } });
      await expect.poll(() => mark.evaluate((el) => getComputedStyle(el).visibility)).toBe("hidden");
      await page.mouse.move(700, 500);
    }
    await page.waitForTimeout(1200);
    await expect(mark).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
  });
}

test("robots.txt welcomes search engines and turns AI bots and scrapers away", async ({ request }) => {
  const res = await request.get("/robots.txt");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/plain");
  const groups = (await res.text()).replace(/\r/g, "").split(/\n\s*\n/);
  expect(groups.find((g) => /^User-agent: \*$/m.test(g))).toMatch(/^Allow: \/$/m);
  for (const bot of ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "PerplexityBot", "Bytespider", "Diffbot"]) {
    expect(groups.find((g) => g.includes(`User-agent: ${bot}\n`)), bot).toMatch(/^Disallow: \/$/m);
  }
});

test("the doors can't be reached until they can be seen", async ({ page }) => {
  await page.goto("/", { waitUntil: "commit" });
  const work = page.getByRole("navigation", { name: "Choose a side" }).getByRole("link", { name: /^Work/ });
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeVisible();
  await expect(page.locator("[data-doors] a").first()).toHaveCSS("visibility", "hidden");
  await page.getByRole("button", { name: "Skip intro" }).focus();
  await page.keyboard.press("Enter");
  await expect(work).toBeVisible();
  await expect(work).toBeFocused();
});

test("the sitemap lists real public pages and no shared plans", async ({ page }) => {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => new URL(m[1]).pathname);
  expect(urls).toContain("/work");
  expect(urls).toContain("/work/scuff");
  expect(urls.filter((u) => u.startsWith("/scuff/s/"))).toEqual([]);
  expect(urls).toContain("/scuff/support");
  for (const path of urls) expect((await page.request.get(path)).status(), path).toBe(200);
  expect(await (await page.request.get("/robots.txt")).text()).toContain("Sitemap: https://basseyduke.io/sitemap.xml");
});

test("nothing runs off the side at 320px wide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/work", "/work/scuff", "/life", "/photos"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});

test("text at twice the size still fits the screen", async ({ page }) => {
  for (const path of ["/work", "/work/scuff", "/life"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});
