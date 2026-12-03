import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Visual QA evidence for the administrator portal and both user portals.
 * Writes screenshots to docs/qa and asserts no horizontal overflow at each
 * viewport. Run with:
 *
 *   npx playwright test tests/e2e/qa-evidence.spec.ts
 */
const output = resolve(process.cwd(), "..", "docs", "qa");
const widths = [1440, 768, 390];
const violations: string[] = [];

async function signIn(page: Page, role: "client" | "analyst" | "admin") {
  if (role === "admin") {
    await page.goto("/admin/login");
    await page.getByLabel("Email", { exact: true }).fill("admin@e2e.example.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("E2E-only-password-2026");
    await page
      .getByRole("button", { name: "Masuk sebagai administrator" })
      .click();
    await expect(page).toHaveURL(/\/admin$/);
    return;
  }
  await page.goto("/");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`${role}@e2e.example.test`);
  await page
    .getByLabel("Password", { exact: true })
    .fill("E2E-only-password-2026");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/claims$/);
}

async function capture(page: Page, name: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page
    .getByText(/Memuat \/ Loading/)
    .first()
    .waitFor({ state: "hidden", timeout: 5000 })
    .catch(() => {});
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, `${name}@${width}px horizontal overflow`).toBeLessThanOrEqual(1);
  const axe = await new AxeBuilder({ page }).analyze();
  for (const violation of axe.violations)
    violations.push(`${name}@${width}: ${violation.id}`);
  await page.screenshot({
    path: resolve(output, `${name}-${width}.png`),
    fullPage: true,
  });
}

test.describe.configure({ mode: "serial" });

test("capture administrator portal screens at three viewports", async ({
  page,
}) => {
  mkdirSync(output, { recursive: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/login");
  await capture(page, "admin-login", 1440);
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin/login");
    await capture(page, "admin-login", width);
  }

  await signIn(page, "admin");

  const clientLogin = await page.request.post("/api/login", {
    data: {
      email: "client@e2e.example.test",
      password: "E2E-only-password-2026",
    },
  });
  const clientToken = (await clientLogin.json()).token as string;
  const created = await page.request.post("/api/claims", {
    headers: { Authorization: `Bearer ${clientToken}` },
    data: {
      client_name: "QA Patient",
      provider_name: "QA Hospital",
      type: "Outpatient",
      amount: "1250000.00",
      disease_name: "QA observation",
    },
  });
  const claimId = (await created.json()).claim_id as string;

  const screens: [string, string][] = [
    ["admin-overview", "/admin"],
    ["admin-users", "/admin/users"],
    ["admin-claims", "/admin/claims"],
    ["admin-claim-detail", "/admin/claims/" + claimId],
    ["admin-catalogs", "/admin/catalogs"],
    ["admin-operations", "/admin/audit-logs"],
  ];

  for (const width of widths) {
    for (const [name, path] of screens) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      await capture(page, name, width);
    }
  }

  expect(violations).toEqual([]);
});

test("capture client and analyst portals at three viewports", async ({
  page,
}) => {
  mkdirSync(output, { recursive: true });
  await signIn(page, "client");
  const clientScreens: [string, string][] = [
    ["client-claims", "/claims"],
    ["client-new-claim", "/claims/new"],
  ];
  for (const width of widths) {
    for (const [name, path] of clientScreens) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      await capture(page, name, width);
    }
  }

  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await signIn(page, "analyst");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/analytics");
  await expect(page.locator("main h1")).toBeVisible();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/analytics");
    await expect(
      page.getByRole("heading", { name: /Analitik klaim|Claims analytics/ }),
    ).toBeVisible();
    await capture(page, "analyst-analytics", width);
  }

  expect(violations).toEqual([]);
});
