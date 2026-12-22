import { expect, test, type CDPSession, type Page } from "@playwright/test";

test.describe("selected work", () => {
  test("one project is open at a time, and tapping it again closes it", async ({ page }) => {
    await page.goto("/work", { waitUntil: "networkidle" });
    const work = page.locator("#work");
    const row = (name: string) => work.getByRole("button", { name });
    await expect(row("AI message assistant")).toHaveAttribute("aria-expanded", "true");
    await expect(work.locator("canvas")).toHaveAttribute("data-picture", "message");

    const top = () => row("Sign-in reliability").evaluate((e) => e.getBoundingClientRect().top);
    await row("Sign-in reliability").scrollIntoViewIfNeeded();
    const was = await top();
    await row("Sign-in reliability").click();
    await expect(work.locator("button[aria-expanded=true]")).toHaveCount(1);
    await expect(work.getByText("I tracked down why and fixed it.")).toBeVisible();
    await expect(work.locator("canvas")).toHaveAttribute("data-picture", "lock");
    // The row that was tapped never drops away while the one above it closes. It only
    // moves up when its text needs the room, and then all of it shows.
    await page.waitForTimeout(900);
    expect(await top()).toBeLessThan(was + 3);
    await expect(work.getByText("I tracked down why and fixed it.")).toBeInViewport({ ratio: 1 });

    await row("Sign-in reliability").click();
    await expect(work.locator("button[aria-expanded=true]")).toHaveCount(0);
  });

  test("the last row shows its text when it opens, below the panel", async ({ page }) => {
    await page.goto("/work", { waitUntil: "networkidle" });
    const row = page.locator("#work").getByRole("button", { name: "React upgrade" });
    await row.evaluate((e) => window.scrollBy({ top: e.getBoundingClientRect().bottom - window.innerHeight + 10, behavior: "instant" }));
    await row.click();
    await page.waitForTimeout(1200);
    await expect(page.getByText("Ran the big refactors")).toBeInViewport({ ratio: 1 });
    await expect(row).toBeInViewport({ ratio: 1 });
  });

  test("tabbing back up never leaves a row hidden", async ({ page }) => {
    await page.goto("/work", { waitUntil: "networkidle" });
    const rows = page.locator("#work li button");
    await rows.last().focus();
    for (let i = (await rows.count()) - 2; i >= 0; i--) {
      await page.keyboard.press("Shift+Tab");
      await page.waitForTimeout(500);
      const seen = await rows.nth(i).evaluate((b) => {
        const r = b.getBoundingClientRect();
        const hit = (y: number) => b.contains(document.elementFromPoint(r.left + 30, y));
        return document.activeElement === b && hit(r.top + 4) && hit(r.bottom - 4);
      });
      expect(seen, `row ${i}`).toBe(true);
    }
  });

  test("the pixel panel draws, and holds still under reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/work", { waitUntil: "networkidle" });
    const canvas = page.locator("#work canvas");
    await canvas.scrollIntoViewIfNeeded();
    const frame = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
    const one = await frame();
    await page.waitForTimeout(300);
    expect(await frame()).toBe(one);
    await page.locator("#work").getByRole("button", { name: "Build migration" }).click();
    expect(await frame()).not.toBe(one);
    await context.close();
  });

  test("everything is readable without scripts", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/work");
    await expect(page.getByText("I tracked down why and fixed it.")).toBeVisible();
    await context.close();
  });
});

test("Gallop sits with the apps and the old sections are gone", async ({ page }) => {
  await page.goto("/work", { waitUntil: "networkidle" });
  await expect(page.locator("#apps").getByRole("link", { name: "Try Gallop" })).toBeVisible();
  await expect(page.locator("#focus")).toHaveCount(0);
  await expect(page.locator('a[href*="#focus"]')).toHaveCount(0);
});

for (const width of [390, 768, 1440]) {
  test(`the photo grid has no holes at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const c of ["", "?c=travel", "?c=nights-out", "?c=portraits", "?c=city"]) {
      await page.goto(`/photos${c}`, { waitUntil: "networkidle" });
      const gaps = await page.locator(".photo-grid").evaluate((grid) => {
        const g = grid.getBoundingClientRect();
        const cells = Array.from(grid.children).map((li) => li.getBoundingClientRect());
        const holes: string[] = [];
        // Look down the middle of every sixtieth at the middle of every row.
        for (const row of cells) {
          for (let i = 0; i < 60; i++) {
            const x = g.left + ((i + 0.5) * g.width) / 60;
            const y = row.top + Math.min(row.height, 60) / 2;
            if (!cells.some((r) => x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 1 && y <= r.bottom + 1)) holes.push(`${i}@${Math.round(y)}`);
          }
        }
        return holes;
      });
      expect(gaps, c || "all").toEqual([]);
    }
  });
}

test("a 3x phone never downloads the 2400 files for the grid", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/photos", { waitUntil: "networkidle" });
  const files = await page.locator(".photo-grid img").evaluateAll(async (imgs) => {
    for (const i of imgs as HTMLImageElement[]) i.loading = "eager";
    await Promise.all((imgs as HTMLImageElement[]).map((i) => i.decode().catch(() => undefined)));
    return (imgs as HTMLImageElement[]).map((i) => i.currentSrc);
  });
  expect(files.filter((f) => f.includes("-2400"))).toEqual([]);
});

test.describe("zoom in the photo viewer", () => {
  const scale = (page: Page) =>
    page.locator("dialog img[draggable=false]").evaluate((i) => new DOMMatrixReadOnly(getComputedStyle(i).transform).a);
  const slug = (page: Page) => new URL(page.url()).searchParams.get("p");
  const send = (s: CDPSession, type: "touchStart" | "touchMove" | "touchEnd", pts: [number, number][]) =>
    s.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const open = async (page: Page) => {
    await page.goto("/photos?p=2026-el-yunque-window", { waitUntil: "networkidle" });
    await expect(page.locator("dialog")).toContainText("Tower window");
    await page.waitForTimeout(900);
  };

  test("pinch, pan, double tap and swipe", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    await open(page);
    const s = await page.context().newCDPSession(page);
    const first = slug(page);

    await send(s, "touchStart", [[180, 400], [210, 400]]);
    for (let i = 1; i <= 10; i++) await send(s, "touchMove", [[180 - i * 4, 400], [210 + i * 4, 400]]);
    expect(await scale(page)).toBeGreaterThan(2.5);
    await send(s, "touchEnd", []);
    await page.waitForTimeout(500);
    expect(await scale(page)).toBeGreaterThan(2.5);
    expect(await scale(page)).toBeLessThanOrEqual(4);
    expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1);

    // A drag now pans: same photo, still zoomed, never past its edge.
    await send(s, "touchStart", [[100, 400]]);
    for (let i = 1; i <= 10; i++) await send(s, "touchMove", [[100 + i * 25, 400]]);
    await send(s, "touchEnd", []);
    await page.waitForTimeout(500);
    expect(slug(page)).toBe(first);
    const left = await page.locator("dialog img[draggable=false]").evaluate((i) => i.getBoundingClientRect().left);
    expect(left).toBeLessThanOrEqual(1);

    // Double tap goes back to full size, then in again.
    const tap = async () => {
      await send(s, "touchStart", [[195, 380]]);
      await send(s, "touchEnd", []);
    };
    await tap();
    await tap();
    await page.waitForTimeout(500);
    expect(await scale(page)).toBe(1);
    await tap();
    await tap();
    await page.waitForTimeout(500);
    expect(await scale(page)).toBeCloseTo(2.5, 1);
    await expect(page.locator("dialog")).toHaveAttribute("open", "");
    await tap();
    await tap();
    await page.waitForTimeout(500);

    // At full size a swipe still changes photos, and the next one starts at full size.
    await send(s, "touchStart", [[300, 400]]);
    for (let i = 1; i <= 8; i++) await send(s, "touchMove", [[300 - i * 20, 400]]);
    await send(s, "touchEnd", []);
    await expect.poll(() => slug(page)).not.toBe(first);
    await page.waitForTimeout(700);
    expect(await scale(page)).toBe(1);

    // And a swipe down still closes.
    await send(s, "touchStart", [[195, 300]]);
    for (let i = 1; i <= 8; i++) await send(s, "touchMove", [[195, 300 + i * 25]]);
    await send(s, "touchEnd", []);
    await expect.poll(() => slug(page)).toBe(null);
  });

  test("a finger that lands mid-slide picks the photo up where it is", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    await open(page);
    const s = await page.context().newCDPSession(page);
    const x = () => page.locator("dialog img[draggable=false]").evaluate((i) => new DOMMatrixReadOnly(getComputedStyle(i).transform).e);
    await page.locator("dialog").getByRole("button", { name: "Next" }).last().click();
    await page.waitForTimeout(60);
    await send(s, "touchStart", [[250, 400]]);
    const at = await x();
    await send(s, "touchMove", [[230, 400]]);
    await send(s, "touchMove", [[210, 400]]);
    await page.waitForTimeout(60); // moves arrive on the next frame
    expect(Math.abs((await x()) - (at - 40))).toBeLessThan(4);
    await send(s, "touchEnd", []);
    await page.waitForTimeout(700);
    expect(await scale(page)).toBe(1);
  });

  test("fast swipes each count, and a pinch mid-slide never jumps", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    await open(page);
    const s = await page.context().newCDPSession(page);
    const count = () => page.locator("dialog .label .cut-word").first().innerText().then(Number);
    const swipe = async (dx: number, dy: number) => {
      await send(s, "touchStart", [[250, 350]]);
      for (let i = 1; i <= 5; i++) await send(s, "touchMove", [[250 + (dx * i) / 5, 350 + (dy * i) / 5]]);
      await send(s, "touchEnd", []);
    };
    const start = await count();
    await swipe(-100, 0);
    await page.waitForTimeout(40);
    await swipe(-100, 0);
    await page.waitForTimeout(40);
    await swipe(-2, 0); // a stray touch changes nothing
    await page.waitForTimeout(700);
    expect(await count()).toBe(start + 2);

    const x = () => page.locator("dialog img[draggable=false]").evaluate((i) => new DOMMatrixReadOnly(getComputedStyle(i).transform).e);
    await page.locator("dialog").getByRole("button", { name: "Next" }).last().click();
    await page.waitForTimeout(60);
    await send(s, "touchStart", [[180, 400]]);
    await send(s, "touchStart", [[180, 400], [210, 400]]);
    const at = await x();
    await send(s, "touchMove", [[179, 400], [211, 400]]);
    await page.waitForTimeout(60);
    expect(Math.abs((await x()) - at)).toBeLessThan(12);
    await send(s, "touchEnd", []);
    await page.waitForTimeout(700);

    await page.locator("dialog").getByRole("button", { name: "Next" }).last().click();
    await page.waitForTimeout(40);
    await swipe(0, 200); // down still means close
    await expect.poll(() => slug(page)).toBe(null);
  });

  test("zooming from the Next button keeps the keys working", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard only");
    await open(page);
    await page.locator("dialog").getByRole("button", { name: "Next" }).first().focus();
    await page.keyboard.press("+");
    await page.waitForTimeout(450);
    await page.keyboard.press("-");
    await page.waitForTimeout(450);
    expect(await scale(page)).toBe(1);
  });

  test("turning the phone keeps a zoomed photo on screen", async ({ page, isMobile }) => {
    test.skip(isMobile, "resizes the window");
    await open(page);
    await page.mouse.dblclick(560, 300);
    await page.waitForTimeout(450);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(300);
    const r = await page.locator("dialog img[draggable=false]").evaluate((i) => {
      const b = i.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, h: window.innerHeight };
    });
    expect(r.top).toBeLessThan(120);
    expect(r.bottom).toBeGreaterThan(200);
  });

  test("plus, minus, a double click and closing", async ({ page, isMobile }) => {
    test.skip(isMobile, "mouse and keyboard");
    await open(page);
    await page.keyboard.press("+");
    await page.waitForTimeout(450);
    expect(await scale(page)).toBeCloseTo(1.6, 1);
    await page.keyboard.press("-");
    await page.waitForTimeout(450);
    expect(await scale(page)).toBe(1);
    await page.mouse.dblclick(720, 400);
    await page.waitForTimeout(450);
    expect(await scale(page)).toBeCloseTo(2.5, 1);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(700);
    expect(await scale(page)).toBe(1);
    await page.mouse.click(720, 400);
    await page.waitForTimeout(400);
    await expect(page.locator("dialog")).toHaveAttribute("open", "");
    await page.mouse.click(300, 400);
    await expect.poll(() => slug(page)).toBe(null);
  });
});
