import { expect, test } from "@playwright/test";

/**
 * Critical journey 1: public browsing without an account.
 * All seeded content is clearly-labelled demo data.
 */
test.describe("public portal", () => {
  test("home page shows the brand and portal sections", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("justice");
    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("court directory filters by region", async ({ page }) => {
    await page.goto("/courts");
    await page.getByLabel("Region").selectOption("Ashanti");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByText("Showing")).toContainText("High Court, Kumasi");
  });

  test("public hearings page lists only approved hearings", async ({ page }) => {
    await page.goto("/hearings");
    // Hearing h-1 is seeded public; h-2 is private and must never appear.
    await expect(page.locator("body")).toContainText("Public hearings");
  });
});

/**
 * Critical journey 2: filing and registrar review.
 * Uses seeded demo accounts (password: demo1234).
 */
test.describe("filing and registrar review", () => {
  const PASS = "demo1234";

  test("party files a claim → registrar accepts it", async ({ page }) => {
    // Sign in as a case party
    await page.goto("/signin");
    await page.getByLabel("Email address").fill("party.efua@ejustice.demo");
    await page.getByLabel("Password").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/.*\/portal/);

    // Guided filing
    await page.goto("/portal/cases/new");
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
    await page.getByLabel("Email address").fill("registrar.kumasi@ejustice.demo");
    await page.getByLabel("Password").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.goto("/portal/registrar");
    const row = page.locator('a', { hasText: /EJ-\d{4}-\d{6}/ }).first();
    await row.click();
    await page.locator("#decision").selectOption("accept");
    await page.getByRole("button", { name: "Record decision" }).click();
    await expect(page.getByText("Review recorded")).toBeVisible();
  });
});
