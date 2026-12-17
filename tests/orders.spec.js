import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page, request }) => {
  const response = await request.post("/api", { data: { action: "reset" } });
  expect(response.ok()).toBeTruthy();
  await page.goto("/");
});
test("local server guards writes and private paths", async ({ request }) => {
  expect(
    (
      await request.post("/api", {
        headers: { origin: "https://example.org" },
        data: { action: "reset" },
      })
    ).status(),
  ).toBe(403);
  expect((await request.get("/.data/local.sqlite")).status()).toBe(404);
  expect((await request.get("/.env")).status()).toBe(404);
  expect(
    (await request.post("/api", { data: { action: "invalid" } })).status(),
  ).toBe(400);
  expect(
    (await request.post("/api", { data: { action: "state" } })).ok(),
  ).toBeTruthy();
});
const phone = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForSelector("main");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
};
test("revise, approve, reorder and simulate fulfillment", async ({ page }) => {
  await page.getByLabel("Open Field Notes").click();
  await page.getByLabel("Proof caption").fill("Summer journal");
  await expect(page.getByText("Approve proof")).toBeDisabled();
  await page.getByText("Create revision").click();
  await expect(page.getByLabel("Proof version")).toHaveValue("2");
  await page.getByText("Approve proof").click();
  await page.getByText("Reorder", { exact: true }).click();
  await page.getByLabel("Copies").fill("42");
  await page.getByText("Place demo order").click();
  await expect(page.locator(".order").first()).toContainText(
    "42 × Pocket journal · Version 2 · Summer journal",
  );
  await page.getByText("Simulate dispatch").first().click();
  await page.getByText("Simulate delivery").click();
  await expect(page.locator(".order").first().locator(".reached")).toHaveCount(
    3,
  );
  await page.reload();
  await page.getByLabel("Open Field Notes").click();
  await page.getByLabel("Proof version").selectOption("1");
  await expect(page.getByText(/Archived proof/)).toBeVisible();
});
test("phone library and account switch", async ({ page }) => {
  await phone(page);
  await page.getByLabel("Pin High Tide").click();
  await page.getByText("Pinned", { exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.locator(".account").click();
  await page.getByText("Pine Studio", { exact: true }).click();
  await expect(page.getByLabel("Open Field Notes")).toHaveCount(0);
  await expect(page.getByLabel("Open Solstice")).toBeVisible();
});
