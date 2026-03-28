#!/usr/bin/env node
/**
 * Renders pages of a PDF as PNG screenshots for visual inspection.
 * Uses Puppeteer to re-render the source HTML with simulated print
 * margins matching the converter output, then captures A4-sized
 * viewport snapshots.
 *
 * Usage: node pdf-preview.mjs <input.html> [output-dir]
 *
 * Outputs: <output-dir>/page-1.png, page-2.png, page-3.png, page-<last>.png
 * Default output-dir: /tmp/pdf-preview
 *
 * NOTE: This renders the HTML (not the PDF file) because Chrome's
 * built-in PDF viewer doesn't support reliable page navigation.
 * The converter's Puppeteer margins (25mm top, 28mm bottom, 22mm L/R)
 * are simulated via CSS padding.
 */

import { mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import puppeteer from "puppeteer";

const [, , inputArg, outDirArg] = process.argv;

if (!inputArg) {
	console.error("Usage: node pdf-preview.mjs <input.html> [output-dir]");
	process.exit(1);
}

const inputPath = resolve(inputArg);
const outDir = outDirArg ? resolve(outDirArg) : "/tmp/pdf-preview";
await mkdir(outDir, { recursive: true });

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();

// A4 at 96 dpi: 794 × 1123 px
const pageW = 794;
const pageH = 1123;

await page.setViewport({ width: pageW, height: pageH, deviceScaleFactor: 2 });
await page.goto(`file://${inputPath}`, { waitUntil: "networkidle0" });

// Simulate the converter's margins:
// top 25mm ≈ 95px, bottom 28mm ≈ 106px, left/right 22mm ≈ 83px at 96 dpi
await page.addStyleTag({
	content: "body { padding: 95px 83px 106px 83px; }",
});
await new Promise((r) => setTimeout(r, 300));

const bodyH = await page.evaluate(() => document.body.scrollHeight);
const numPages = Math.ceil(bodyH / pageH);

// Capture first 3 + last page (deduplicated)
const targets = [...new Set([0, 1, 2, numPages - 1].filter((i) => i >= 0 && i < numPages))];

for (const i of targets) {
	const clipH = Math.min(pageH, bodyH - i * pageH);
	const outPath = join(outDir, `page-${i + 1}.png`);
	await page.screenshot({
		path: outPath,
		clip: { x: 0, y: i * pageH, width: pageW, height: clipH },
	});
	console.log(`  page ${i + 1}/${numPages} -> ${outPath}`);
}

await browser.close();
console.log(`\nPreview: ${targets.length} of ${numPages} pages rendered to ${outDir}/`);
