import { expect, test } from "@playwright/test";
import { createWorld, drop, flick, pick, step, toss, type World } from "../components/prints/paper";
import { photos } from "../lib/content";

// The paper physics runs without a browser, so most of this checks it directly.

const run = (w: World, seconds: number) => {
  let moving = true;
  for (let i = 0; i < seconds * 60 && moving; i++) moving = step(w);
  return moving;
};
const faceUp = (w: World) => w.sheets.every((s) => s.n.filter((_, i) => i % 3 === 1).reduce((a, b) => a + b, 0) > 0);
const middle = (s: World["sheets"][number]) => s.p[17 * 3 + 1]; // how high its middle is
const table = (halfW: number, halfD: number, n: number) => {
  const t = { halfW, halfD };
  return createWorld(Array.from({ length: n }, (_, i) => (i % 4 === 1 ? 0.67 : 1.4)), t, toss(n, t));
};

for (const [name, halfW, halfD, n] of [
  ["wide table", 5.6, 3.9, 23],
  ["phone table", 2.9, 5, 23],
  ["small pile", 2.7, 2.4, 4],
] as const) {
  test(`${name}: every print flies, lands photo side up on the table and comes to rest`, () => {
    const w = table(halfW, halfD, n);
    let highest = 0;
    for (let i = 0; i < 120; i++) {
      step(w);
      for (const s of w.sheets) if (s.live) highest = Math.max(highest, s.p[1]);
    }
    expect(highest).toBeGreaterThan(1);
    expect(run(w, 10)).toBe(false);
    expect(faceUp(w)).toBe(true);
    for (const s of w.sheets) {
      expect(Math.abs(s.cx)).toBeLessThan(halfW + 0.6);
      expect(Math.abs(s.cz)).toBeLessThan(halfD + 0.6);
      expect(Math.min(...Array.from(s.p).filter((_, i) => i % 3 === 1))).toBeGreaterThan(-0.05);
    }
  });
}

test("a passing hand moves the prints, and a resting one doesn't", () => {
  const w = table(5.6, 3.9, 9);
  run(w, 12);
  const s = w.sheets[0];
  Object.assign(w.hand, { on: true, x: s.cx, z: s.cz, vx: 0, vz: 0 });
  expect(step(w)).toBe(false);

  const from = s.cx;
  for (let i = 0; i < 12; i++) {
    Object.assign(w.hand, { x: from - 1 + i * 0.2, vx: 12 });
    step(w);
  }
  w.hand.on = false;
  expect(run(w, 10)).toBe(false);
  expect(s.cx - from).toBeGreaterThan(0.1);
});

test("a held print hangs, a thrown one keeps going, and a tapped one hops", () => {
  const w = table(5.6, 3.9, 4);
  run(w, 12);
  const s = w.sheets[2];
  const x = s.cx;
  pick(w, 2, s.cx, s.cz, 0.2);
  for (let i = 0; i < 20; i++) {
    w.pinch!.y = Math.min(1.1, w.pinch!.y + 0.08);
    w.pinch!.x += 0.08;
    step(w);
  }
  expect(Math.max(...w.sheets.map((o) => o.layer))).toBe(s.layer);
  const let_go = s.cx;
  expect(let_go).toBeGreaterThan(x + 0.8);
  w.pinch = null;
  expect(run(w, 10)).toBe(false);
  expect(s.cx).toBeGreaterThan(let_go + 0.2);

  flick(w, 2, s.cx + 0.2, s.cz);
  let high = 0;
  for (let i = 0; i < 20; i++) {
    step(w);
    high = Math.max(high, s.p[17 * 3 + 1]);
  }
  expect(high).toBeGreaterThan(0.6);
  expect(run(w, 10)).toBe(false);
});

for (const [w, d] of [
  [3.05, 4.64],
  [3.05, 4.44],
  [3.05, 5.6],
  [5.73, 3.97],
  [7.66, 3.53],
]) {
  test(`all 23 photos land photo side up on a ${w} by ${d} table`, () => {
    const t = { halfW: w, halfD: d };
    const world = createWorld(photos.map((p) => p.height / p.width), t, toss(photos.length, t));
    expect(run(world, 20)).toBe(false);
    expect(faceUp(world)).toBe(true);
  });
}

test("the opening throw is one loose go: it tumbles, but stays low and is down in about two seconds", () => {
  for (const [halfW, halfD] of [[3.05, 4.64], [5.97, 3.53], [7.66, 3.53]]) {
    const w = table(halfW, halfD, 23);
    let high = 0;
    let level = 1;
    for (let i = 0; i < 140; i++) {
      step(w);
      for (const s of w.sheets) {
        if (!s.live || s.grounded) continue;
        high = Math.max(high, middle(s));
        level = Math.min(level, s.n.filter((_, k) => k % 3 === 1).reduce((a, b) => a + b, 0) / (s.n.length / 3));
      }
    }
    expect(high).toBeLessThan(5.5);
    expect(level).toBeLessThan(0.75);
    expect(level).toBeGreaterThan(0.1);
    expect(w.sheets.every((s) => s.live && middle(s) < 1)).toBe(true);
    expect(run(w, 8)).toBe(false);
    expect(faceUp(w)).toBe(true);
  }
});

test("a photo let go from the viewer rocks on the way down and lands photo side up, near the middle", () => {
  const w = table(5.6, 3.9, 6);
  run(w, 12);
  const s = w.sheets[3];
  drop(w, 3, { x: 0, y: 10, z: 5 }, { x: 0.8, y: 0, z: 0 }, { x: 0, y: -0.5, z: 1 }, { x: 0.6, z: 0.3 }, 1.8, { across: 4, down: 1.5 });
  let seconds = 0;
  while (!s.grounded && seconds < 3) {
    step(w);
    seconds += 1 / 60;
    expect(faceUp(w)).toBe(true);
  }
  expect(seconds).toBeLessThan(1.4);
  expect(run(w, 8)).toBe(false);
  expect(faceUp(w)).toBe(true);
  expect(Math.max(...w.sheets.map((o) => o.layer))).toBe(s.layer);
  expect(Math.hypot(s.cx - 0.6, s.cz - 0.3)).toBeLessThan(0.8);
});

test.describe("the photo table", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/photos", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 60));
    await page.getByRole("button", { name: /^Toss them/ }).click();
    await expect(page.getByRole("dialog", { name: "Photos on a table" }).locator("canvas")).toHaveCount(1);
  });

  test("fills the screen, holds the page still, and goes back to the same spot", async ({ page, isMobile }) => {
    const table = page.getByRole("dialog", { name: "Photos on a table" });
    const back = page.getByRole("button", { name: "Go back to grid view" });
    const y = await page.evaluate(() => window.scrollY);
    const box = (await table.boundingBox())!;
    const view = page.viewportSize()!;
    expect(box.width).toBeGreaterThanOrEqual(view.width - 20);
    expect(box.height).toBeGreaterThanOrEqual(view.height - 1);
    const b = (await back.boundingBox())!;
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.y).toBeLessThan(40);
    expect(b.x).toBeLessThan(40);
    await expect(back.locator("span")).toHaveCSS("text-decoration-line", "underline");

    if (!isMobile) await page.mouse.wheel(0, 900);
    await page.waitForTimeout(500);
    await expect(table).toBeVisible(); // it didn't give up and go back
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

    await back.click();
    await expect(table).toHaveCount(0);
    expect(await page.evaluate(() => [window.scrollY, document.documentElement.style.overflow])).toEqual([y, ""]);
    await expect(page).toHaveURL(/\/photos$/);
  });

  test("Escape and Back leave it too", async ({ page }) => {
    const table = page.getByRole("dialog", { name: "Photos on a table" });
    await page.keyboard.press("Escape");
    await expect(table).toHaveCount(0);
    await page.getByRole("button", { name: /^Toss them/ }).click();
    await expect(table).toBeVisible();
    await page.goBack();
    await expect(table).toHaveCount(0);
    await expect(page).toHaveURL(/\/photos$/);
  });

  test("a click opens a photo, and Back puts it down on the table again", async ({ page, isMobile }) => {
    const table = page.getByRole("dialog", { name: "Photos on a table" });
    const viewer = page.locator("dialog[open]").filter({ has: page.getByRole("button", { name: "Close" }) });
    const canvas = (await table.locator("canvas").boundingBox())!;
    // The prints are still landing, so try a few spots until one is under the pointer.
    await expect(async () => {
      for (const [x, y] of [[0.5, 0.5], [0.4, 0.4], [0.6, 0.45], [0.35, 0.55]]) {
        const at = { x: canvas.x + canvas.width * x, y: canvas.y + canvas.height * y };
        if (isMobile) await page.touchscreen.tap(at.x, at.y);
        else await page.mouse.click(at.x, at.y);
        if (await viewer.count()) break;
      }
      await expect(viewer).toHaveCount(1, { timeout: 500 });
    }).toPass({ timeout: 25_000 });
    await expect(page).toHaveURL(/\?p=/);
    await expect(viewer.locator("[data-lb-ghost]")).toHaveCount(0, { timeout: 10_000 });

    await page.goBack();
    await expect(viewer).toHaveCount(0, { timeout: 10_000 });
    await expect(table).toBeVisible();
    await expect(page).toHaveURL(/\/photos$/);
  });

  test("says nothing but the way back", async ({ page }) => {
    await expect(page.getByRole("dialog", { name: "Photos on a table" })).toHaveText("Go back to grid view");
  });
});
