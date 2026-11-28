import { chromium } from "@playwright/test";

const base = "http://127.0.0.1:5173/register";
const out = "C:/Users/ThinkPad/AppData/Local/Temp/opencode";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});

async function shot(name, viewport, dark = false) {
  const context = await browser.newContext({ viewport, colorScheme: "light" });
  await context.addInitScript(() => {
    try {
      localStorage.removeItem("healthguard-theme");
    } catch {
      /* ignore */
    }
  });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  if (dark) {
    await page.locator(".theme-toggle").click();
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  const labels = await page.locator("form .field > span").allTextContents();
  console.log(name, JSON.stringify(labels));
  await context.close();
}

await shot("register-desktop-light", { width: 1280, height: 1000 });
await shot("register-desktop-dark", { width: 1280, height: 1000 }, true);
await shot("register-mobile-light", { width: 390, height: 844 });
await browser.close();
