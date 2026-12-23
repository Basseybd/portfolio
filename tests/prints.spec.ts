import { expect, test } from "@playwright/test";
import { createWorld, flick, pick, step, toss, type World } from "../components/prints/paper";

// The paper physics runs without a browser, so most of this checks it directly.

const run = (w: World, seconds: number) => {
  let moving = true;
  for (let i = 0; i < seconds * 60 && moving; i++) moving = step(w);
  return moving;
};
const faceUp = (w: World) => w.sheets.every((s) => s.n.filter((_, i) => i % 3 === 1).reduce((a, b) => a + b, 0) > 0);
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

test("/photos tosses the prints on the table and takes you back to the grid", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/photos", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Toss them/ }).click();
  const canvas = page.locator(".prints-far canvas");
  await expect(canvas).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(canvas).toHaveCount(1); // it didn't give up and go back
  // Drawing out to the edges never makes the page scroll sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Back to the grid" }).click();
  await expect(canvas).toHaveCount(0);
  expect(errors).toEqual([]);
});
