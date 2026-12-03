import { chromium } from "@playwright/test";

const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: "light",
});
const page = await context.newPage();
await page.goto("http://127.0.0.1:5173/register", {
  waitUntil: "networkidle",
});

const rows = await page.evaluate(() => {
  const fields = [...document.querySelectorAll(".auth-field-row .field")];
  return fields.map((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      label: el.querySelector("span")?.textContent,
      marginBottom: cs.marginBottom,
      top: Math.round(r.top * 10) / 10,
      bottom: Math.round(r.bottom * 10) / 10,
      height: Math.round(r.height * 10) / 10,
    };
  });
});
console.log(JSON.stringify(rows, null, 2));

const sections = await page.evaluate(() => {
  return [...document.querySelectorAll(".auth-section")].map((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const legend = el.querySelector("legend").getBoundingClientRect();
    return {
      legend: el.querySelector("legend")?.textContent,
      top: Math.round(r.top * 10) / 10,
      legendTop: Math.round(legend.top * 10) / 10,
      legendBottom: Math.round(legend.bottom * 10) / 10,
      marginBottom: cs.marginBottom,
    };
  });
});
console.log(JSON.stringify(sections, null, 2));
await browser.close();
