import { expect, test, type Page } from "@playwright/test";

/**
 * v2 filing-assistance journey (§ online case filing):
 * client applies → eJustice staff review → PayBay fees → filed at court.
 * Uses seeded demo accounts (password: demo1234). The demo store is
 * reset when the web server starts, so references are matched by
 * pattern rather than by a fixed number.
 */
const PASS = "demo1234";

async function signIn(page: Page, email: string) {
  await page.goto("/signin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/.*\/portal/);
}

test.describe("public v2 pages", () => {
  test("case-filing page introduces the service and lists case types", async ({ page }) => {
    await page.goto("/case-filing");
    await expect(page.getByRole("heading", { name: /file a case online/i })).toBeVisible();
    await expect(page.locator("body")).toContainText("Civil claim — debt recovery");
    await expect(page.locator("body")).toContainText("Probate / letters of administration");
  });
});

test.describe("application and staff processing", () => {
  test("party applies → pays via PayBay → staff files at court", async ({ page }) => {
    test.setTimeout(240_000);

    /* ---------------- Client: submit an application ---------------- */
    await signIn(page, "party.kwame@ejustice.demo");
    await page.goto("/portal/apply");

    // Step 1 — choose a case type
    await page.locator("main button").filter({ hasText: "Civil claim — debt recovery" }).first().click();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2 — applicant details
    await expect(page.getByRole("heading", { name: /your information/i })).toBeVisible();
    await page.getByLabel("Full name").fill("Kwame Asare");
    await page.getByLabel("Email").fill("party.kwame@ejustice.demo");
    await page.getByLabel("Phone").fill("024 400 1122");
    await page.getByLabel("Address").fill("12 Ring Road East, Osu, Accra");
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3 — case details with case-type-specific questions
    await expect(page.getByRole("heading", { name: /case details/i })).toBeVisible();
    await page.getByLabel("Title of the matter").fill("E2E application — unpaid invoice (demo)");
    await page
      .getByLabel("What happened?")
      .fill("E2E demonstration application describing an unpaid invoice for building materials supplied in October 2026 (demo data).");
    await page.getByLabel("Amount owed (GH₵)").fill("4200");
    await page
      .getByLabel("How did the debt arise?")
      .fill("E2E demo: invoices issued in October 2026 for materials delivered to the respondent at Tema.");
    await page.getByLabel("Date of last payment (if any)").fill("2026-10-31");
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 4 — documents are optional at submission time
    await expect(page.getByRole("heading", { name: /required documents/i })).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 5 — review shows the fee split, then submit
    await expect(page.getByRole("heading", { name: /review and submit/i })).toBeVisible();
    await expect(page.locator("body")).toContainText("Statutory filing fee");
    await expect(page.locator("body")).toContainText("Service charge");
    await page.getByRole("button", { name: "Submit application" }).click();

    await expect(page).toHaveURL(/.*\/portal\/applications\//);
    await expect(page.locator("body")).toContainText("not yet a court case");
    const ref = (await page.locator("body").textContent())?.match(/EGA-\d{4}-\d{6}/)?.[0];
    expect(ref, "an application reference should be assigned").toBeTruthy();

    /* ---------------- Client: pay filing fees via PayBay ---------------- */
    await page.getByRole("button", { name: /pay filing fees via paybay/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/payments\//);
    await expect(page.locator("body")).toContainText("Statutory court filing fee");
    // Sandbox checkout is clearly labelled — no real charge.
    await expect(page.locator("body")).toContainText("PayBay sandbox");
    await page.getByRole("button", { name: /simulate successful paybay payment/i }).click();
    await expect(page.locator("body")).toContainText("Payment complete");
    expect(await page.locator("body").textContent()).toMatch(/RCP-\d{4}-\d{6}/);
    expect(await page.locator("body").textContent()).toMatch(/PBY-SBX-/);

    /* ---------------- Staff: review and file at court ---------------- */
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/.*\/signin/);
    await signIn(page, "staff.amankwah@ejustice.demo");
    await expect(page).toHaveURL(/.*\/portal\/staff/);

    // Navigate via href — the fixed left sidebar can intercept clicks on
    // table rows that extend beneath it.
    const workspaceHref = await page
      .locator('a[href*="/portal/staff/applications/"]')
      .filter({ hasText: ref! })
      .first()
      .getAttribute("href");
    expect(workspaceHref, "the queue should list the new application").toBeTruthy();
    await page.goto(workspaceHref!);

    // Move the application into review.
    await page.locator("#stage-select").selectOption({ label: "Under review" });
    await page.locator("#stage-note").fill("E2E: commenced review of the application.");
    await page.getByRole("button", { name: "Update status" }).click();
    await expect(page.locator("body")).toContainText("Under review");

    // Record the court filing — register selection supplies the court name.
    await page.locator("#filing-court").selectOption({ label: "High Court, Accra (High Court)" });
    await page.locator("#filing-ref").fill("HC/ACC/E2E-0001");
    await page.locator("#filing-date").fill("2026-11-13");
    await page.getByRole("button", { name: "Record filing" }).click();

    await expect(page.locator("body")).toContainText("Officially filed at High Court, Accra");
    await expect(page.locator("body")).toContainText(/submitted to court/i);
    await expect(page.locator("body")).toContainText("HC/ACC/E2E-0001");

    /* ---------------- Client sees the updated timeline ---------------- */
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/.*\/signin/);
    await signIn(page, "party.kwame@ejustice.demo");
    await page.goto("/portal/applications");
    const detailHref = await page
      .locator('a[href*="/portal/applications/"]')
      .filter({ hasText: ref! })
      .first()
      .getAttribute("href");
    expect(detailHref, "the client should see the application in their list").toBeTruthy();
    await page.goto(detailHref!);

    await expect(page.locator("body")).toContainText("Officially filed at High Court, Accra");
    await expect(page.locator("body")).toContainText("Filed at court");
    await expect(page.locator("body")).toContainText("Filing fees paid via PayBay");
  });
});
