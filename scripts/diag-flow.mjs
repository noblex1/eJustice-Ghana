/**
 * Diagnostic script: verifies the demo loop outside the in-app browser.
 * Run: node scripts/diag-flow.mjs
 */
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const out = (label, value) => console.log(label, "->", value);

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push(String(e)));

// 1. Party sign-in
await page.goto(BASE + "/signin", { waitUntil: "load" });
out("signin inputs", await page.locator("input").count());
await page.fill("#email", "party.kwame@ejustice.demo");
await page.fill("#password", "demo1234");
await page.getByRole("button", { name: "sign in" }).click();
await page.waitForURL("**/portal", { timeout: 20000 });
out("party dashboard", await page.locator("main").innerText().then((t) => t.slice(0, 120).replace(/\n/g, " | ")));

// 2. File wizard — step 1
await page.goto(BASE + "/portal/cases/new", { waitUntil: "load" });
await page.fill('input[name="fullName"], #fullName', "Kwame Mensah").catch(() => {});
// generic fill by order if names differ
const inputs = page.locator("main input:not([type=hidden])");
out("step1 inputs", await inputs.count());
const step1values = [
  "Kwame Mensah",
  "party.kwame@ejustice.demo",
  "024 111 1111",
  "12 Independence Ave, Accra",
  "Brightline Supplies Ltd",
  "billing@brightline.demo",
  "45 Trade Street, Accra",
];
for (let i = 0; i < Math.min(await inputs.count(), step1values.length); i++) {
  await inputs.nth(i).fill(step1values[i]);
}
await page.getByRole("button", { name: "continue" }).click();

// 3. Step 2: claim
await page.waitForSelector("main select", { timeout: 15000 });
await page.selectOption("main select", { label: "District Court, Adjabeng — District Court, Greater Accra" }).catch(async () => {
  const sel = page.locator("main select");
  const val = await sel.locator("option").nth(1).getAttribute("value");
  await sel.selectOption(val);
});
await page.fill('input[name="title"], #title', "Playwright test claim").catch(async () => {
  const ins = page.locator("main input:not([type=hidden]):not([type=file])");
  await ins.nth(0).fill("Playwright test claim");
});
const num = page.locator('input[type="number"], input[inputmode="numeric"]').first();
await num.fill("750");
await page.locator("main textarea").first().fill("Playwright diagnostic filing with a short description.");
await page.getByRole("button", { name: "continue" }).click();

// 4. Step 3: documents optional — continue
await page.waitForTimeout(500);
if ((await page.getByRole("button", { name: "continue" }).count()) > 0) {
  await page.getByRole("button", { name: "continue" }).click();
}
out("review visible", await page.getByText("Review and submit").count());

// 5. Submit
await page.getByRole("button", { name: "submit filing" }).click();
await page.waitForSelector(":text('EJ-')", { timeout: 20000 });
const receipt = await page.locator("main").innerText();
const ref = receipt.match(/EJ-\d{4}-\d{6}/)?.[0];
out("receipt reference", ref);

// 6. Registrar review (scope: use registrar for the filed court)
const courtRow = receipt.includes("Kumasi");
const registrar = courtRow ? "registrar.kumasi@ejustice.demo" : "registrar.accra@ejustice.demo";
out("registrar chosen", registrar + " (court noted:" + courtRow + ")");

await page.getByRole("button", { name: "sign out" }).click();
await page.waitForURL(BASE + "/", { timeout: 15000 });
await page.goto(BASE + "/signin");
await page.fill("#email", registrar);
await page.fill("#password", "demo1234");
await page.getByRole("button", { name: "sign in" }).click();
await page.waitForURL("**/portal", { timeout: 20000 });
await page.goto(BASE + "/portal/registrar", { waitUntil: "load" });
out("queue", (await page.locator("main").innerText()).slice(0, 200).replace(/\n/g, " | "));

if (ref) {
  await page.goto(BASE + "/portal/cases", { waitUntil: "load" });
  const link = page.locator(`a:has-text("${ref}")`).first();
  if (await link.count()) {
    await link.click();
    await page.waitForURL("**/portal/cases/**", { timeout: 10000 });
    out("case page", (await page.locator("main").innerText()).slice(0, 150).replace(/\n/g, " | "));
    await page.selectOption("main select", "accept").catch(() => {});
    await page.getByRole("button", { name: /record decision/i }).click();
    await page.waitForTimeout(2500);
    out("after accept", (await page.locator("main").innerText()).slice(0, 250).replace(/\n/g, " | "));
  }
}

out("console errors", errors.length ? errors.join(" || ").slice(0, 500) : "none");
await browser.close();
