import { render } from "pele";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const wantPng = args.includes("--png");
const requested = args.filter((arg) => !arg.startsWith("--"));
const sources = requested.length
  ? requested.map((arg) => resolve(arg))
  : readdirSync(here)
      .filter((name) => name.endsWith(".mmd"))
      .sort()
      .map((name) => join(here, name));

const chromeCandidates = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const chrome = wantPng ? chromeCandidates.find((path) => existsSync(path)) : undefined;
if (wantPng && !chrome) {
  console.warn("Chrome/Chromium not found; skipped PNG previews. Set CHROME to the executable path.");
}

for (const source of sources) {
  const svgPath = source.replace(/\.mmd$/i, ".svg");
  const { svg, width, height } = render(readFileSync(source, "utf8"), { responsive: false });
  writeFileSync(svgPath, svg);
  console.log(`${basename(source)} -> ${basename(svgPath)} (${width}x${height})`);

  if (!chrome) continue;
  const pngPath = source.replace(/\.mmd$/i, ".png");
  try {
    execFileSync(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-sandbox",
        `--user-data-dir=${join(tmpdir(), `healthguard-diagrams-chrome-${process.pid}`)}`,
        "--force-device-scale-factor=2",
        `--window-size=${Math.ceil(width)},${Math.ceil(height)}`,
        `--screenshot=${pngPath}`,
        `file:///${svgPath.replaceAll("\\", "/")}`,
      ],
      { stdio: "ignore", timeout: 60000 },
    );
    console.log(`  -> ${basename(pngPath)} (2x)`);
  } catch {
    if (!existsSync(pngPath)) console.warn(`  PNG export failed for ${basename(source)}`);
  }
}
