import { chromium } from "@playwright/test";

const out = "C:/Users/ThinkPad/AppData/Local/Temp/opencode";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});

async function shot(name, path, viewport) {
  const context = await browser.newContext({ viewport, colorScheme: "light" });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:5173${path}`, {
    waitUntil: "networkidle",
  });
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  const box = await page.locator(".auth-card").boundingBox();
  console.log(name, "auth-card:", JSON.stringify(box));
  await context.close();
}

await shot("login-desktop", "/", { width: 1280, height: 900 });
await shot("login-mobile", "/", { width: 390, height: 844 });
await shot("register-desktop", "/register", { width: 1280, height: 900 });
await browser.close();
