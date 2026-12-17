import { expect, test } from "@playwright/test";

/**
 * Critical journey 1: public browsing without an account.
 * Public pages show official reference data (court directory, cause list).
 */
test.describe("public portal", () => {
  test("home page shows the brand and portal sections", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Justice");
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  });

  test("court directory shows all regions and filters by region", async ({ page }) => {
    await page.goto("/courts");
    // National dataset (official JSG publication) with source attribution.
    await expect(page.getByText("Compiled from the Judicial Service")).toBeVisible();

    await page.getByLabel("Region").selectOption("Ashanti");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByText("Showing", { exact: false })).toContainText("67");
    await expect(page.getByRole("heading", { name: "Ashanti" })).toBeVisible();
    await expect(page.getByText("General Jurisdiction Registry").first()).toBeVisible();
  });

  test("court directory search finds a registry by its official email", async ({ page }) => {
    await page.goto("/courts");
    await page.getByLabel("Search").fill("landregistrylcc");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByText("Land Court Registry").first()).toBeVisible();
    await expect(page.getByText("High Court - Land")).toBeVisible();
  });

  test("public hearings page shows the official cause list", async ({ page }) => {
    await page.goto("/hearings");
    await expect(page.locator("body")).toContainText("Public Hearings");
    await expect(page.getByRole("heading", { name: "High Court Three (3), Koforidua" })).toBeVisible();
    await expect(page.locator("body")).toContainText("14 December 2026 – 18 December 2026");
    await expect(page.locator("body")).toContainText("ANTHONY ATACHIE");
    await expect(page.locator("body")).not.toContainText("Demo");
  });
});

/**
 * Critical journey 2: filing and registrar review.
 * Uses seeded demo accounts (password: demo1234).
 */
test.describe("filing and registrar review", () => {
  const PASS = "demo1234";

  test("party files a claim → registrar accepts it", async ({ page }) => {
    test.setTimeout(60_000);
    // Sign in as a case party
    await page.goto("/signin");
    await page.getByLabel("Email").fill("party.efua@ejustice.demo");
    await page.getByLabel("Password").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/.*\/portal/);

    // Guided filing
    await page.goto("/portal/cases/new");
    await page.getByLabel("Your phone").fill("024 123 4567");
    await page.getByLabel("Your address").fill("8 Harper Road, Adum, Kumasi");
    await page.getByLabel("Defendant full name").fill("E2E Defendant (demo)");
    await page.getByLabel("Defendant address").last().fill("1 Test Lane, Accra");
    await page.getByRole("button", { name: "Continue" }).click();

    await page.getByLabel("Court").selectOption({ label: "High Court, Kumasi — High Court, Ashanti" });
    await page.getByLabel("Claim title").fill("E2E test claim — debt recovery (demo)");
    await page.getByLabel("Amount claimed").fill("1500");
    await page
      .getByLabel("What happened?")
      .fill("E2E demonstration claim describing an unpaid invoice for services delivered in June 2026 (demo data).");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click(); // documents (optional)
    await page.getByRole("button", { name: "Submit filing" }).click();

    // Receipt with reference
    await expect(page.getByText("Submission reference")).toBeVisible();
    await expect(page.getByText(/EJ-\d{4}-\d{6}/)).toBeVisible();

    // Sign out, sign in as the Kumasi registrar, review the queue
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.goto("/signin");
    await page.getByLabel("Email").fill("registrar.kumasi@ejustice.demo");
    await page.getByLabel("Password").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    // Wait for the session cookie to be written before navigating on.
    await expect(page).toHaveURL(/.*\/portal/);
    await page.goto("/portal/registrar");
    const row = page.locator('a', { hasText: /EJ-\d{4}-\d{6}/ }).first();
    await row.click();
    await page.locator("#decision").selectOption("accept");
    await page.getByRole("button", { name: "Record decision" }).click();
    await expect(page.getByText("Review recorded")).toBeVisible();
  });
});
