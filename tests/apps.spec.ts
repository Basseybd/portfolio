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
