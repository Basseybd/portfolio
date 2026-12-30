import { expect, test, type Page } from "@playwright/test";

// Every request to Formspree is answered here, so a test never sends a real email.
async function stub(page: Page, status = 200) {
  const sent: string[] = [];
  await page.route("https://formspree.io/**", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.fulfill({
      status,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(status === 200 ? { ok: true, next: "/thanks" } : { errors: [{ message: "Form is off" }] }),
    });
  });
  return sent;
}

async function fill(page: Page) {
  const form = page.locator("#testflight");
  await form.getByLabel("First name").fill("Test");
  await form.getByLabel("Last name").fill("Person");
  await form.getByLabel("Apple account email").fill("test@example.com");
  return form;
}

test("the TestFlight form sends the name, email and picked apps", async ({ page }) => {
  const sent = await stub(page);
  await page.goto("/work#apps", { waitUntil: "networkidle" });
  const form = await fill(page);
  await form.getByLabel("Slather").uncheck();
  await form.getByRole("button", { name: "Ask for an invite" }).click();
  await expect(form.getByRole("status")).toContainText("Got it.");
  await expect(form.getByRole("status")).toBeFocused();
  expect(sent).toHaveLength(1);
  for (const part of ["Test", "Person", "test@example.com", "TestFlight invite request", 'name="Scuff"', 'name="Santal"']) {
    expect(sent[0]).toContain(part);
  }
  expect(sent[0]).not.toContain('name="Slather"');
});

test("a failed send says so and gives the email", async ({ page }) => {
  await stub(page, 422);
  await page.goto("/work#apps", { waitUntil: "networkidle" });
  const form = await fill(page);
  await form.getByRole("button", { name: "Ask for an invite" }).click();
  await expect(form).toContainText("That didn’t send.");
  await expect(form.getByText("That didn’t send.")).toBeFocused();
  await expect(form.getByLabel("First name")).toHaveValue("Test");
});

test("no app picked means nothing to send", async ({ page }) => {
  await page.goto("/work#apps", { waitUntil: "networkidle" });
  const form = page.locator("#testflight");
  for (const name of ["Scuff", "Slather", "Santal"]) await form.getByLabel(name).uncheck();
  await expect(form.getByRole("button", { name: "Ask for an invite" })).toBeDisabled();
});

for (const [path, hash, heading] of [
  ["/apps", "apps", "Apps I’m making"],
  ["/testflight", "testflight", "Not on the TestFlight yet?"],
]) {
  test(`${path} goes to #${hash} on /work`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/work#${hash}$`));
    await expect(page.getByRole("heading", { name: heading })).toBeInViewport();
  });
}

test("without scripts the form still posts, and never puts details in the address", async ({ browser }) => {
  // Reduced motion turns off the smooth glide to the hash. With scripts off, Playwright
  // can't wait out a moving page: it finds the button "not stable" once, then hangs.
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: "reduce" });
  const page = await context.newPage();
  const sent = await stub(page);
  await page.goto("/work#testflight");
  const form = await fill(page);
  await form.getByLabel("Slather").uncheck();
  await form.getByRole("button", { name: "Ask for an invite" }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toContain("Scuff=yes");
  expect(sent[0]).not.toContain("Slather");
  expect(page.url()).not.toContain("example.com");
  await context.close();
});

// The demos live on the apps' own sites. Tests answer for them, so they never depend on
// those sites.
async function demoSites(page: Page) {
  for (const [host, slug] of [["scuff-public", "scuff"], ["slather-app", "slather"], ["santal-app", "santal"]]) {
    await page.route(`https://${host}.vercel.app/**`, (route) =>
      route.fulfill({ path: `public/apps/${slug}-demo.mp4`, contentType: "video/mp4" }),
    );
  }
}

const names = ["Scuff", "Slather", "Santal"];

async function atPhone(page: Page) {
  await page.goto("/work", { waitUntil: "networkidle" });
  const phone = page.locator("#apps .app-phone");
  await phone.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const video = (name: string) => phone.locator(`[data-app="${name.toLowerCase()}"] video`);
  const state = (name: string) => video(name).evaluate((v: HTMLVideoElement) => ({ paused: v.paused, time: v.currentTime, muted: v.muted }));
  return { phone, video, state };
}

test("picking an app opens it in the phone, and the next one takes its place", async ({ page, isMobile }) => {
  await demoSites(page);
  const { phone, video, state } = await atPhone(page);
  await expect(phone.locator("video")).toHaveCount(3);
  for (const name of names) {
    const slug = name.toLowerCase();
    const button = page.getByRole("button", { name: `Open ${name} in the phone` });
    if (isMobile) await button.tap();
    else await button.hover();
    await expect(phone).toHaveAttribute("data-open", slug);
    await expect.poll(async () => (await state(name)).time).toBeGreaterThan(0.2);
    expect((await state(name)).muted).toBe(true);
    await expect(video(name)).toHaveCSS("opacity", "1");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    // On a phone the list is under the phone, so picking there brings the phone back.
    await expect(phone).toBeInViewport({ ratio: 0.8 });
    // Only one plays, and the closed ones leave nothing behind their icons.
    for (const other of names.filter((n) => n !== name)) {
      await expect.poll(async () => (await state(other)).paused).toBe(true);
      await expect(phone.locator(`[data-app="${other.toLowerCase()}"] .app-live`)).toHaveCSS("visibility", "hidden");
    }
  }
  const close = page.getByRole("button", { name: "Close Santal" });
  expect((await close.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await close.click();
  await expect(phone).toHaveAttribute("data-open", "");
  await expect(close).toHaveCount(0);
});

test("the icons on the phone open too, a click on the app closes it, and it stays closed", async ({ page, isMobile }) => {
  await demoSites(page);
  const { phone, state } = await atPhone(page);
  const icon = phone.locator('[data-icon="slather"]');
  const box = (await icon.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(44);
  if (isMobile) await icon.tap();
  else await icon.hover();
  await expect(phone).toHaveAttribute("data-open", "slather");
  await expect.poll(async () => (await state("Slather")).paused).toBe(false);
  // Hovering opens it, and a click that lands right after meant open too.
  if (!isMobile) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(phone).toHaveAttribute("data-open", "slather");
  }
  await page.waitForTimeout(700);
  // Right where the icon is, so the cursor is still over it once the app has closed.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(phone).toHaveAttribute("data-open", "");
  await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2);
  await page.waitForTimeout(500);
  await expect(phone).toHaveAttribute("data-open", "");

  // The app's row opens it and closes it again.
  const row = page.getByRole("button", { name: "Open Santal in the phone" });
  await row.click();
  await expect(phone).toHaveAttribute("data-open", "santal");
  await page.waitForTimeout(700);
  await row.click();
  await expect(phone).toHaveAttribute("data-open", "");
});

test("a page scrolling under a still cursor opens nothing", async ({ page, isMobile }) => {
  test.skip(isMobile, "needs a mouse");
  const { phone } = await atPhone(page);
  const row = (await page.locator("#apps .app-item").first().boundingBox())!;
  // Park the cursor above the list, then bring the first row up under it.
  await page.mouse.move(row.x + 200, row.y - 60);
  await page.evaluate(() => window.scrollBy({ top: 100, behavior: "instant" }));
  await page.waitForTimeout(500);
  await expect(phone).toHaveAttribute("data-open", "");
  await page.mouse.move(row.x + 204, row.y - 60);
  await expect(phone).toHaveAttribute("data-open", "scuff");
});

test("the arrow points at the middle icon", async ({ page }) => {
  const { phone } = await atPhone(page);
  const mid = async (selector: string) => {
    const b = (await phone.locator(selector).boundingBox())!;
    return b.x + b.width / 2;
  };
  const hint = phone.locator(".app-hint > span:visible");
  await expect(hint).toHaveText(/^(Hover or click|Tap one) to open$/);
  // The arrow's point is the last row of the drawing.
  expect(Math.abs((await mid(".app-hint rect:last-child")) - (await mid('[data-app="slather"] .app-cover img')))).toBeLessThan(4);
});

test("left alone, the middle app opens by itself once, and stops when it's scrolled away", async ({ page }) => {
  await demoSites(page);
  const { phone, state } = await atPhone(page);
  await expect(phone).toHaveAttribute("data-open", "");
  expect(await state("Slather")).toMatchObject({ paused: true, time: 0 });
  await expect(phone).toHaveAttribute("data-open", "slather", { timeout: 6000 });
  await expect.poll(async () => (await state("Slather")).paused).toBe(false);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(async () => (await state("Slather")).paused).toBe(true);
});

test("app icons load", async ({ page }) => {
  for (const slug of ["scuff", "slather", "santal"]) {
    const icon = await page.request.get(`/app-icon/${slug}`);
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toMatch(/^image\//);
  }
  expect((await page.request.get("/app-icon/nope")).status()).toBe(404);
});

test("Santal shows its own still before its recording plays", async ({ page }) => {
  const still = await page.request.get("/app-still/santal");
  expect(still.ok()).toBe(true);
  expect(still.headers()["content-type"]).toMatch(/^image\//);
  expect((await page.request.get("/app-still/nope")).status()).toBe(404);
  await page.goto("/work");
  const img = page.locator('img[src="/app-still/santal"]').first();
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(780);
});

test("when Scuff's own site doesn't answer, the copy here plays", async ({ page }) => {
  await page.route("https://scuff-public.vercel.app/**", (route) => route.fulfill({ status: 404, body: "" }));
  const { video, state } = await atPhone(page);
  await page.getByRole("button", { name: "Open Scuff in the phone" }).click();
  await expect.poll(async () => (await state("Scuff")).time).toBeGreaterThan(0.2);
  expect(await video("Scuff").evaluate((v: HTMLVideoElement) => new URL(v.currentSrc).pathname)).toBe("/apps/scuff-demo.mp4");
});

test("a demo that can't load leaves its still up", async ({ page }) => {
  await page.route(/santal.*\.mp4$/, (route) => route.abort());
  const { phone, video } = await atPhone(page);
  await page.getByRole("button", { name: "Open Santal in the phone" }).click();
  await expect(phone).toHaveAttribute("data-open", "santal");
  await page.waitForTimeout(600);
  await expect(video("Santal")).toHaveCSS("opacity", "0");
  await expect(page.getByAltText(/^Your spray in Santal/)).toBeVisible();
});

test("with reduced motion nothing opens until it's picked", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await demoSites(page);
  const { phone, state } = await atPhone(page);
  const slather = page.getByRole("button", { name: "Open Slather in the phone" });
  await slather.hover();
  await page.waitForTimeout(3200);
  await expect(phone).toHaveAttribute("data-open", "");
  await slather.focus();
  await page.keyboard.press("Enter");
  await expect(phone).toHaveAttribute("data-open", "slather");
  await expect.poll(async () => (await state("Slather")).paused).toBe(false);
  expect((await state("Scuff")).paused).toBe(true);
  await context.close();
});

test("the recording pauses, plays on and starts over", async ({ page }) => {
  await demoSites(page);
  const { phone, state } = await atPhone(page);
  await page.getByRole("button", { name: "Open Slather in the phone" }).click();
  await expect.poll(async () => (await state("Slather")).time).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Pause the Slather recording" }).click();
  await expect.poll(async () => (await state("Slather")).paused).toBe(true);
  await page.getByRole("button", { name: "Play the Slather recording", exact: true }).click();
  await expect.poll(async () => (await state("Slather")).paused).toBe(false);
  const before = (await state("Slather")).time;
  expect(before).toBeGreaterThan(0.9);
  await page.getByRole("button", { name: "Replay the Slather recording" }).click();
  await expect.poll(async () => (await state("Slather")).time).toBeLessThan(before);
  await expect(phone).toHaveAttribute("data-open", "slather");
});

test("nothing opens by itself while someone tabs through the apps", async ({ page }) => {
  await demoSites(page);
  const { phone } = await atPhone(page);
  await page.getByRole("button", { name: "Open Scuff in the phone" }).focus();
  await page.waitForTimeout(3200);
  await expect(phone).toHaveAttribute("data-open", "");
});

test("Join the beta picks that app in the form", async ({ page }) => {
  const picked = async () => {
    const boxes = page.locator("#testflight").getByRole("checkbox");
    return boxes.evaluateAll((all) => all.filter((b) => (b as HTMLInputElement).checked).map((b) => (b as HTMLInputElement).name));
  };
  await page.goto("/work", { waitUntil: "networkidle" });
  expect(await picked()).toEqual(names);
  await page.getByRole("link", { name: "Join the beta of Slather" }).click();
  await expect(page.locator("#testflight")).toBeInViewport();
  expect(await picked()).toEqual(["Slather"]);
  await page.goto("/work/scuff");
  await page.getByRole("link", { name: "Join the beta" }).click();
  await expect(page).toHaveURL(/\/work\?app=scuff#testflight$/);
  await expect(page.locator("#testflight")).toBeInViewport();
  await expect.poll(picked).toEqual(["Scuff"]);
});

test("Santal's open beta goes straight to TestFlight", async ({ page }) => {
  const invite = /^https:\/\/testflight\.apple\.com\/join\/\w+$/;
  await page.goto("/work", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Join the beta of Santal on TestFlight" })).toHaveAttribute("href", invite);
  await expect(page.getByText("has an open beta, no invite needed")).toBeVisible();
  await page.goto("/work/santal");
  await expect(page.getByRole("link", { name: "Join the beta" })).toHaveAttribute("href", invite);
});

for (const name of names) {
  test(`${name}'s page has the recording, the same thing in words, and fits`, async ({ page }) => {
    await demoSites(page);
    await page.goto(`/work/${name.toLowerCase()}`);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.locator("main video[controls]")).toHaveCount(1);
    expect(await page.locator("#app-steps li").count()).toBeGreaterThan(3);
    await expect(page.getByRole("heading", { name: "Testing" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}
