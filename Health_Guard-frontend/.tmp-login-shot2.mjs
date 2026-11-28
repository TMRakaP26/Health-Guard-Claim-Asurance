import { chromium } from "@playwright/test";

const out = "C:/Users/ThinkPad/AppData/Local/Temp/opencode";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});

async function shot(name, path, viewport, dark = false) {
  const context = await browser.newContext({ viewport, colorScheme: "light" });
  await context.addInitScript(() => {
    try {
      localStorage.removeItem("healthguard-theme");
    } catch {
      /* ignore */
    }
  });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:5173${path}`, {
    waitUntil: "networkidle",
  });
  if (dark) {
    await page.locator(".theme-toggle").click();
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await context.close();
}

await shot("login-dark", "/", { width: 1280, height: 900 }, true);
await shot("login-tablet", "/", { width: 768, height: 1024 });
await shot("register-mobile", "/register", { width: 390, height: 844 });
await shot("register-dark", "/register", { width: 1280, height: 900 }, true);
await browser.close();
