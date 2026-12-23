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
  for (const part of ["Test", "Person", "test@example.com", "Scuff, Spritzy", "TestFlight invite request"]) {
    expect(sent[0]).toContain(part);
  }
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
  for (const name of ["Scuff", "Slather", "Spritzy"]) await form.getByLabel(name).uncheck();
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
  await form.getByRole("button", { name: "Ask for an invite" }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(page.url()).not.toContain("example.com");
  await context.close();
});

// Spritzy's demo lives on its own site. Tests answer for it, so they never depend on that site.
async function spritzy(page: Page) {
  await page.route("https://top-notes-woad.vercel.app/**", (route) =>
    route.fulfill({ path: "public/apps/slather-demo.mp4", contentType: "video/mp4" }),
  );
}

const demos = ["Scuff", "Slather", "Spritzy"];
for (const name of demos) {
  test(`${name} opens from its icon and plays, then closes`, async ({ page, isMobile }) => {
    await spritzy(page);
    await page.goto("/work", { waitUntil: "networkidle" });
    await expect(page.locator("#apps video")).toHaveCount(3);
    const phone = page.locator("#apps .app-phone").nth(demos.indexOf(name));
    const video = phone.locator("video");
    const state = () => video.evaluate((v: HTMLVideoElement) => ({ paused: v.paused, time: v.currentTime, muted: v.muted }));
    // Nothing plays or downloads before the visitor gets there.
    await expect(phone).toHaveAttribute("data-open", "false");
    expect(await state()).toMatchObject({ paused: true, time: 0 });

    // A mouse opens it by hovering; on touch it opens once it's in view.
    await phone.scrollIntoViewIfNeeded();
    if (!isMobile) await phone.hover();
    await expect(phone).toHaveAttribute("data-open", "true");
    await expect.poll(async () => (await state()).time).toBeGreaterThan(0.2);
    expect((await state()).muted).toBe(true);
    await expect(video).toHaveCSS("opacity", "1");
    if (!isMobile) {
      await page.mouse.move(2, 300);
      await expect(phone).toHaveAttribute("data-open", "false");
      await expect.poll(async () => (await state()).paused).toBe(true);
      await page.getByRole("button", { name: `Play the ${name} demo` }).click();
      await expect(phone).toHaveAttribute("data-open", "true");
    }

    // The button clears a thumb, sits inside the page, and does not cover the app's name.
    const close = page.getByRole("button", { name: `Close the ${name} demo` });
    const button = (await close.boundingBox())!;
    const icon = (await page.getByRole("heading", { name }).locator("img").boundingBox())!;
    expect(button.width).toBeGreaterThanOrEqual(44);
    expect(button.height).toBeGreaterThanOrEqual(44);
    expect(button.x).toBeGreaterThan(icon.x + icon.width + 80);
    await close.click();
    await expect(phone).toHaveAttribute("data-open", "false");
    await page.getByRole("button", { name: `Play the ${name} demo` }).click();
    await expect.poll(async () => (await state()).paused).toBe(false);

    // Scrolled away, it stops.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(async () => (await state()).paused).toBe(true);
  });
}

test("app icons load, and a closed app leaves nothing behind its icon", async ({ page, isMobile }) => {
  for (const slug of ["scuff", "slather", "spritzy"]) {
    const icon = await page.request.get(`/app-icon/${slug}`);
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toMatch(/^image\//);
  }
  expect((await page.request.get("/app-icon/nope")).status()).toBe(404);
  if (isMobile) return;
  await spritzy(page);
  await page.goto("/work", { waitUntil: "networkidle" });
  const phone = page.locator("#apps .app-phone").first();
  await phone.hover();
  await expect(phone.locator(".app-live")).toHaveCSS("visibility", "visible");
  await page.mouse.move(2, 300);
  await expect(phone.locator(".app-live")).toHaveCSS("visibility", "hidden");
});

test("a demo that can't load leaves its still up", async ({ page }) => {
  await page.route("https://top-notes-woad.vercel.app/**", (route) => route.abort());
  await page.goto("/work", { waitUntil: "networkidle" });
  const video = page.locator("#apps video").nth(2);
  await video.scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Play the Spritzy demo" }).or(page.getByRole("button", { name: "Close the Spritzy demo" })).waitFor();
  const phone = page.locator("#apps .app-phone").nth(2);
  await phone.hover();
  await expect(phone).toHaveAttribute("data-open", "true");
  await page.waitForTimeout(600);
  await expect(video).toHaveCSS("opacity", "0");
  await expect(page.getByAltText(/^Spritzy asking/)).toBeVisible();
});

test("with reduced motion the demos wait for the play button", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await spritzy(page);
  await page.goto("/work", { waitUntil: "networkidle" });
  const video = page.locator("#apps video").nth(1);
  await video.scrollIntoViewIfNeeded();
  await expect(page.locator("#apps .app-phone").nth(1)).toHaveAttribute("data-open", "true");
  const play = page.getByRole("button", { name: "Play the Slather demo" });
  await expect(play).toBeVisible();
  await page.waitForTimeout(600);
  const paused = () => page.locator("#apps video").evaluateAll((all) => all.map((v) => (v as HTMLVideoElement).paused));
  expect(await paused()).toEqual([true, true, true]);
  await play.click();
  await expect.poll(paused).toEqual([true, false, true]);
  await context.close();
});
