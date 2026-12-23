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

for (const app of ["Scuff", "Slather"]) test(`the ${app} demo plays in its phone while it is on screen, and pauses on request`, async ({ page }) => {
  await page.goto("/work", { waitUntil: "networkidle" });
  const video = page.locator(`#apps video[src="/apps/${app.toLowerCase()}-demo.mp4"]`);
  await expect(video).toHaveCount(1);
  const state = () => video.evaluate((v: HTMLVideoElement) => ({ paused: v.paused, time: v.currentTime, muted: v.muted }));
  // Nothing plays or downloads before the visitor gets there.
  expect(await state()).toMatchObject({ paused: true, time: 0 });

  await video.scrollIntoViewIfNeeded();
  const pause = page.getByRole("button", { name: `Pause the ${app} demo` });
  await expect(pause).toBeVisible();
  await expect.poll(async () => (await state()).time).toBeGreaterThan(0.2);
  expect((await state()).muted).toBe(true);
  await expect(video).toHaveCSS("opacity", "1");

  // The button clears a thumb, sits inside the page, and does not cover the app's name.
  const button = (await pause.boundingBox())!;
  const name = (await page.getByRole("heading", { name: app }).locator("img").boundingBox())!;
  expect(button.width).toBeGreaterThanOrEqual(44);
  expect(button.height).toBeGreaterThanOrEqual(44);
  expect(button.x).toBeGreaterThan(name.x + name.width + 80);

  await pause.click();
  await expect.poll(async () => (await state()).paused).toBe(true);
  await page.getByRole("button", { name: `Play the ${app} demo` }).click();
  await expect.poll(async () => (await state()).paused).toBe(false);

  // Scrolled away, it stops.
  await page.locator("#testflight").getByRole("button", { name: "Ask for an invite" }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(async () => (await state()).paused).toBe(true);
});

test("with reduced motion the demo waits for the play button", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/work", { waitUntil: "networkidle" });
  const video = page.locator('#apps video[src="/apps/slather-demo.mp4"]');
  await video.scrollIntoViewIfNeeded();
  const play = page.getByRole("button", { name: "Play the Slather demo" });
  await expect(play).toBeVisible();
  await page.waitForTimeout(600);
  const paused = () => video.evaluate((v: HTMLVideoElement) => v.paused);
  expect(await paused()).toBe(true);
  await play.click();
  await expect.poll(paused).toBe(false);
  await context.close();
});
