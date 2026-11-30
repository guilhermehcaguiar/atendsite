/* Renders tools/og.html to assets/og-atend-car.png (1200x630).
 * Opens the file directly (no server needed). BROWSER_PATH picks the browser, as in verify.cjs. */
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright-core");
const candidates = [process.env.BROWSER_PATH, "/usr/bin/brave", "/usr/bin/google-chrome", "/usr/bin/chromium",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
const exe = candidates.find((p) => fs.existsSync(p));
if (!exe) { console.error("Nenhum navegador encontrado; defina BROWSER_PATH."); process.exit(1); }
(async () => {
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(__dirname, "og.html"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, "..", "assets", "og-atend-car.png");
  await page.locator(".og").screenshot({ path: out });
  await browser.close();
  console.log("ok:", out);
})().catch((e) => { console.error(e); process.exit(1); });
