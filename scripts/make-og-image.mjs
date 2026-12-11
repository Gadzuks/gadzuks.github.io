// Renders scripts/og-image/template.html to public/og-image.png (1200x630).
// Drives an installed Google Chrome; set CHROME_PATH to use another binary.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { fileURLToPath, pathToFileURL } from "url";
import { statSync } from "fs";

const TEMPLATE = fileURLToPath(new URL("./og-image/template.html", import.meta.url));
const OUTPUT = fileURLToPath(new URL("../public/og-image.png", import.meta.url));
const WIDTH = 1200;
const HEIGHT = 630;

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }
);
const page = await browser.newPage({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 2,
});
await page.goto(pathToFileURL(TEMPLATE).href, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await window.ready;
  await Promise.all([...document.images].map((img) => img.decode()));
});
const shot = await page.screenshot({ type: "png" });
await browser.close();

// Supersample at 2x, then downscale so edges, type, and the dotted underline
// stay crisp at 1x. The palette keeps the file small enough for scrapers.
await sharp(shot)
  .resize(WIDTH, HEIGHT, { kernel: "lanczos3" })
  .png({ palette: true, quality: 95, effort: 10, dither: 0.6 })
  .toFile(OUTPUT);

console.log(`og-image.png: ${WIDTH}x${HEIGHT} (${(statSync(OUTPUT).size / 1024).toFixed(1)} KB)`);
