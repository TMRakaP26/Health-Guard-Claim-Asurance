import { chromium } from "@playwright/test";

const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  colorScheme: "light",
});
const page = await context.newPage();
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });

const selectors = [
  ".auth-layout",
  ".auth-art",
  ".auth-card",
  ".auth-toolbar",
  ".auth-card h1",
  ".auth-card form",
  ".auth-card .field",
  ".auth-card .field > span",
  ".auth-card .field input",
  ".auth-card .primary",
  ".auth-card > .actions",
  ".auth-toolbar .language",
];

const data = await page.evaluate((selectors) => {
  return selectors.map((selector) => {
    const el = document.querySelector(selector);
    if (!el) return { selector, missing: true };
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      selector,
      margin: [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft],
      padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft],
      gap: cs.gap,
      height: Math.round(rect.height * 10) / 10,
      top: Math.round(rect.top * 10) / 10,
      bottom: Math.round(rect.bottom * 10) / 10,
    };
  });
}, selectors);

console.log(JSON.stringify(data, null, 2));
await browser.close();
