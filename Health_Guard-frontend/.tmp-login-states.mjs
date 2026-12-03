import { chromium } from "@playwright/test";

const out = "C:/Users/ThinkPad/AppData/Local/Temp/opencode";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  colorScheme: "light",
});
await context.addInitScript(() => {
  const users = [
    { name: "Siti Rahma", email: "siti.rahma@example.test", role: "client" },
    { name: "Budi Santoso", email: "budi.santoso@example.test", role: "client" },
  ];
  document.cookie = `hg_quick_user=${encodeURIComponent(JSON.stringify(users))}; path=/; SameSite=Lax`;
});
const page = await context.newPage();
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/login-saved.png`, fullPage: true });

await page.getByLabel("Email", { exact: true }).fill("nobody@example.test");
await page.getByLabel("Password", { exact: true }).fill("wrong-password");
await page.getByRole("button", { name: "Masuk", exact: true }).click();
await page.locator(".error").waitFor({ state: "visible" });
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/login-error.png`, fullPage: true });
await browser.close();
